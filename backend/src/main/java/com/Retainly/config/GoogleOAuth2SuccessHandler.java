package com.Retainly.config;

import com.Retainly.entity.AuthProvider;
import com.Retainly.entity.User;
import com.Retainly.repository.UserRepository;
import com.Retainly.security.JwtCookieService;
import com.Retainly.security.JwtService;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;

import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Optional;


@Component
public class GoogleOAuth2SuccessHandler
        implements AuthenticationSuccessHandler {


    private static final String FRONTEND_URL =
            "http://localhost:5173";


    private final UserRepository userRepository;

    private final JwtService jwtService;

    private final JwtCookieService jwtCookieService;


    // =========================================================
    // CONSTRUCTOR
    // =========================================================

    public GoogleOAuth2SuccessHandler(

            UserRepository userRepository,

            JwtService jwtService,

            JwtCookieService jwtCookieService) {

        this.userRepository =
                userRepository;

        this.jwtService =
                jwtService;

        this.jwtCookieService =
                jwtCookieService;
    }


    // =========================================================
    // GOOGLE LOGIN / SIGNUP SUCCESS
    // =========================================================

    @Override
    public void onAuthenticationSuccess(

            HttpServletRequest request,

            HttpServletResponse response,

            Authentication authentication)

            throws IOException,
            ServletException {


        OAuth2User googleUser =

                (OAuth2User)
                        authentication
                                .getPrincipal();


        String email =
                googleUser.getAttribute(
                        "email"
                );


        String name =
                googleUser.getAttribute(
                        "name"
                );


        String googleId =
                googleUser.getAttribute(
                        "sub"
                );


        // =====================================================
        // VALIDATE GOOGLE EMAIL
        // =====================================================

        if (email == null ||
                email.isBlank()) {

            redirectError(

                    response,

                    "/login",

                    "Google did not provide an email address"

            );

            return;
        }


        email =
                email
                        .trim()
                        .toLowerCase();


        // =====================================================
        // GET LOGIN OR SIGNUP MODE
        // =====================================================

        HttpSession session =
                request.getSession(false);


        String mode =
                "LOGIN";


        if (session != null) {

            Object modeObject =
                    session.getAttribute(
                            "GOOGLE_AUTH_MODE"
                    );


            if (modeObject != null) {

                mode =
                        modeObject
                                .toString();
            }


            session.removeAttribute(
                    "GOOGLE_AUTH_MODE"
            );
        }


        Optional<User> existing =

                userRepository
                        .findByEmail(
                                email
                        );


        // =====================================================
        // GOOGLE SIGNUP
        // =====================================================

        if ("SIGNUP"
                .equalsIgnoreCase(mode)) {


            if (existing.isPresent()) {

                redirectError(

                        response,

                        "/login",

                        "Account already exists. Please sign in."

                );

                return;
            }


            User user =
                    new User();


            user.setName(

                    name != null &&
                            !name.isBlank()

                            ? name.trim()

                            : "Google User"

            );


            user.setEmail(
                    email
            );


            // Google account does not use
            // Retainly local password.

            user.setPassword(
                    null
            );


            user.setProvider(
                    AuthProvider.GOOGLE
            );


            user.setProviderId(
                    googleId
            );


            user =
                    userRepository.save(
                            user
                    );


            createJwtAndRedirect(

                    response,

                    user

            );


            return;
        }


        // =====================================================
        // GOOGLE LOGIN
        // =====================================================

        if (existing.isEmpty()) {

            redirectError(

                    response,

                    "/login",

                    "No account found. Please sign up first."

            );

            return;
        }


        User user = existing.get();

        if (user.getProviderId() == null) {

            user.setProviderId(
                    googleId
            );

            userRepository.save(
                    user
            );
        }


        // =====================================================
        // PREVENT GOOGLE LOGIN FOR LOCAL ACCOUNT
        // =====================================================

        if (user.getProvider()
                != AuthProvider.GOOGLE) {

            redirectError(

                    response,

                    "/login",

                    "This email uses password login. Please sign in with your password."

            );

            return;
        }


        // =====================================================
        // VERIFY GOOGLE ACCOUNT ID
        // =====================================================

        if (user.getProviderId() != null &&
                googleId != null &&

                !user
                        .getProviderId()
                        .equals(
                                googleId
                        )) {

            redirectError(

                    response,

                    "/login",

                    "Google account does not match the registered account."

            );

            return;
        }


        // If an old Google user exists without providerId,
        // save it now.

        if (user.getProviderId() == null &&
                googleId != null) {

            user.setProviderId(
                    googleId
            );

            user =
                    userRepository.save(
                            user
                    );
        }


        createJwtAndRedirect(

                response,

                user

        );
    }


    // =========================================================
    // CREATE JWT COOKIE
    // =========================================================

    private void createJwtAndRedirect(

            HttpServletResponse response,

            User user)

            throws IOException {


        String jwt =
                jwtService
                        .generateToken(

                                user.getEmail()

                        );


        jwtCookieService
                .addJwtCookie(

                        response,

                        jwt

                );


        response.sendRedirect(

                FRONTEND_URL
                        + "/dashboard"

        );
    }


    // =========================================================
    // REDIRECT ERROR
    // =========================================================

    private void redirectError(

            HttpServletResponse response,

            String page,

            String message)

            throws IOException {


        String encodedMessage =

                URLEncoder.encode(

                        message,

                        StandardCharsets.UTF_8

                );


        response.sendRedirect(

                FRONTEND_URL

                        + page

                        + "?error="

                        + encodedMessage

        );
    }
}