package com.Retainly.security;

import com.Retainly.entity.User;
import com.Retainly.repository.UserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication
        .UsernamePasswordAuthenticationToken;

import org.springframework.security.core.authority
        .SimpleGrantedAuthority;

import org.springframework.security.core.context
        .SecurityContextHolder;

import org.springframework.security.web.authentication
        .WebAuthenticationDetailsSource;

import org.springframework.stereotype.Component;

import org.springframework.web.filter
        .OncePerRequestFilter;

import java.io.IOException;

import java.util.List;
import java.util.Optional;


@Component
public class JwtAuthenticationFilter
        extends OncePerRequestFilter {


    private final JwtService jwtService;

    private final UserRepository userRepository;


    public JwtAuthenticationFilter(

            JwtService jwtService,

            UserRepository userRepository) {

        this.jwtService =
                jwtService;

        this.userRepository =
                userRepository;
    }


    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        System.out.println(
                "\n========== JWT FILTER =========="
        );

        System.out.println(
                "Request: "
                        + request.getMethod()
                        + " "
                        + request.getRequestURI()
        );

        try {

            // -----------------------------------------
            // STEP 1: READ COOKIE
            // -----------------------------------------

            String token =
                    extractTokenFromCookie(request);

            System.out.println(
                    "1. Token found: "
                            + (token != null)
            );


            if (token == null ||
                    token.isBlank()) {

                System.out.println(
                        "STOP: retainly_token not found"
                );

                filterChain.doFilter(
                        request,
                        response
                );

                return;
            }


            // Do not print the full JWT.
            System.out.println(
                    "   Token prefix: "
                            + token.substring(
                            0,
                            Math.min(
                                    token.length(),
                                    15
                            )
                    )
                            + "..."
            );


            // -----------------------------------------
            // STEP 2: VALIDATE TOKEN
            // -----------------------------------------

            boolean valid =
                    jwtService
                            .isTokenValid(token);

            System.out.println(
                    "2. JWT valid: "
                            + valid
            );


            if (!valid) {

                System.out.println(
                        "STOP: JWT validation failed"
                );

                filterChain.doFilter(
                        request,
                        response
                );

                return;
            }


            // -----------------------------------------
            // STEP 3: EXTRACT EMAIL
            // -----------------------------------------

            String email =
                    jwtService
                            .extractEmail(token);

            System.out.println(
                    "3. Email extracted: "
                            + email
            );


            if (email == null ||
                    email.isBlank()) {

                System.out.println(
                        "STOP: Email is empty"
                );

                filterChain.doFilter(
                        request,
                        response
                );

                return;
            }


            email =
                    email
                            .trim()
                            .toLowerCase();


            // -----------------------------------------
            // STEP 4: DATABASE LOOKUP
            // -----------------------------------------

            Optional<User> userOptional =
                    userRepository
                            .findByEmail(email);

            System.out.println(
                    "4. User found in DB: "
                            + userOptional.isPresent()
            );


            if (userOptional.isEmpty()) {

                System.out.println(
                        "STOP: No database user for "
                                + email
                );

                filterChain.doFilter(
                        request,
                        response
                );

                return;
            }


            User user =
                    userOptional.get();


            System.out.println(
                    "   DB user email: "
                            + user.getEmail()
            );


            // -----------------------------------------
            // STEP 5: CREATE AUTHENTICATION
            // -----------------------------------------

            UsernamePasswordAuthenticationToken
                    authentication =

                    new UsernamePasswordAuthenticationToken(

                            user.getEmail(),

                            null,

                            List.of(

                                    new SimpleGrantedAuthority(
                                            "ROLE_USER"
                                    )

                            )

                    );


            // -----------------------------------------
            // STEP 6: SECURITY CONTEXT
            // -----------------------------------------

            SecurityContextHolder
                    .getContext()
                    .setAuthentication(
                            authentication
                    );


            System.out.println(
                    "5. Authentication set: "
                            +
                            SecurityContextHolder
                                    .getContext()
                                    .getAuthentication()
                                    .isAuthenticated()
            );


            System.out.println(
                    "6. Principal: "
                            +
                            SecurityContextHolder
                                    .getContext()
                                    .getAuthentication()
                                    .getName()
            );


            System.out.println(
                    "JWT AUTHENTICATION SUCCESS"
            );


        } catch (Exception e) {

            System.out.println(
                    "JWT EXCEPTION TYPE: "
                            +
                            e.getClass()
                                    .getName()
            );

            System.out.println(
                    "JWT EXCEPTION MESSAGE: "
                            +
                            e.getMessage()
            );

            e.printStackTrace();
        }


        System.out.println(
                "================================\n"
        );


        filterChain.doFilter(
                request,
                response
        );
    }


    // ==========================================
    // EXTRACT JWT COOKIE
    // ==========================================

    private String extractTokenFromCookie(
            HttpServletRequest request) {

        Cookie[] cookies =
                request.getCookies();


        if (cookies == null) {

            return null;
        }


        for (Cookie cookie : cookies) {

            System.out.println(
                    "Cookie received: "
                            + cookie.getName()
            );


            if ("retainly_token"
                    .equals(
                            cookie.getName()
                    )) {

                return cookie.getValue();
            }
        }


        return null;
    }
}