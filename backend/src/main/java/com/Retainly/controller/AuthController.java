package com.Retainly.controller;


import com.Retainly.dto.LoginRequest;
import com.Retainly.dto.SignupRequest;
import com.Retainly.dto.ForgotPasswordRequest;
import com.Retainly.dto.ResetPasswordRequest;

import com.Retainly.entity.User;

import com.Retainly.repository.UserRepository;

import com.Retainly.security.JwtCookieService;
import com.Retainly.security.JwtService;

import com.Retainly.service.AuthService;
import com.Retainly.service.PasswordResetService;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;


@RestController
@RequestMapping("/api/auth")
public class AuthController {


    private final AuthService
            authService;

    private final JwtService
            jwtService;

    private final JwtCookieService
            jwtCookieService;

    private final UserRepository
            userRepository;

    private final PasswordResetService
            passwordResetService;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public AuthController(

            AuthService authService,

            JwtService jwtService,

            JwtCookieService jwtCookieService,

            UserRepository userRepository,

            PasswordResetService
                    passwordResetService) {


        this.authService =
                authService;

        this.jwtService =
                jwtService;

        this.jwtCookieService =
                jwtCookieService;

        this.userRepository =
                userRepository;

        this.passwordResetService =
                passwordResetService;
    }


    // =====================================================
    // SIGNUP
    //
    // POST /api/auth/signup
    // =====================================================

    @PostMapping("/signup")
    public ResponseEntity<?> signup(

            @RequestBody
            SignupRequest request) {


        try {


            User user =

                    authService
                            .signup(
                                    request
                            );


            Map<String, Object> result =
                    new LinkedHashMap<>();


            result.put(
                    "message",
                    "Account created successfully"
            );


            result.put(
                    "id",
                    user.getId()
            );


            result.put(
                    "name",
                    user.getName()
            );


            result.put(
                    "email",
                    user.getEmail()
            );


            return ResponseEntity

                    .status(
                            HttpStatus.CREATED
                    )

                    .body(
                            result
                    );


        } catch (RuntimeException exception) {


            return ResponseEntity

                    .badRequest()

                    .body(

                            Map.of(

                                    "message",

                                    getSafeMessage(
                                            exception,
                                            "Unable to create account"
                                    )

                            )

                    );
        }
    }


    // =====================================================
    // LOGIN
    //
    // POST /api/auth/login
    // =====================================================

    @PostMapping("/login")
    public ResponseEntity<?> login(

            @RequestBody
            LoginRequest request,

            HttpServletResponse response) {


        try {


            // Validate email + password

            User user =

                    authService
                            .authenticate(
                                    request
                            );


            // Generate JWT

            String token =

                    jwtService
                            .generateToken(

                                    user.getEmail()

                            );


            // Store JWT in HttpOnly cookie

            jwtCookieService
                    .addJwtCookie(

                            response,

                            token

                    );


            Map<String, Object> result =
                    new LinkedHashMap<>();


            result.put(
                    "message",
                    "Login successful"
            );


            result.put(
                    "id",
                    user.getId()
            );


            result.put(
                    "name",
                    user.getName()
            );


            result.put(
                    "email",
                    user.getEmail()
            );


            result.put(
                    "provider",
                    user.getProvider()
            );


            return ResponseEntity.ok(
                    result
            );


        } catch (RuntimeException exception) {


            return ResponseEntity

                    .status(
                            HttpStatus.UNAUTHORIZED
                    )

                    .body(

                            Map.of(

                                    "message",

                                    getSafeMessage(
                                            exception,
                                            "Invalid email or password"
                                    )

                            )

                    );
        }
    }


    // =====================================================
    // CURRENT LOGGED-IN USER
    //
    // GET /api/auth/me
    //
    // JwtAuthenticationFilter reads retainly_token
    // and creates Authentication before this runs.
    // =====================================================

    @GetMapping("/me")
    public ResponseEntity<?> me(

            Authentication authentication) {


        if (authentication == null ||

                !authentication
                        .isAuthenticated()) {


            return ResponseEntity

                    .status(
                            HttpStatus.UNAUTHORIZED
                    )

                    .body(

                            Map.of(

                                    "message",
                                    "Not authenticated"

                            )

                    );
        }


        String email =

                authentication
                        .getName();


        if (email == null ||
                email.isBlank()) {


            return ResponseEntity

                    .status(
                            HttpStatus.UNAUTHORIZED
                    )

                    .body(

                            Map.of(

                                    "message",
                                    "Not authenticated"

                            )

                    );
        }


        User user =

                userRepository

                        .findByEmail(

                                email
                                        .trim()
                                        .toLowerCase()

                        )

                        .orElse(null);


        if (user == null) {


            return ResponseEntity

                    .status(
                            HttpStatus.UNAUTHORIZED
                    )

                    .body(

                            Map.of(

                                    "message",
                                    "User not found"

                            )

                    );
        }


        Map<String, Object> result =
                new LinkedHashMap<>();


        result.put(
                "id",
                user.getId()
        );


        result.put(
                "name",
                user.getName()
        );


        result.put(
                "email",
                user.getEmail()
        );


        result.put(
                "provider",
                user.getProvider()
        );


        return ResponseEntity.ok(
                result
        );
    }


    // =====================================================
    // FORGOT PASSWORD
    //
    // POST /api/auth/forgot-password
    //
    // Request:
    //
    // {
    //     "email": "user@example.com"
    // }
    //
    // Important:
    // Always return the same success response.
    // Never tell the frontend whether an email exists.
    // =====================================================

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(

            @RequestBody
            ForgotPasswordRequest request) {


        System.out.println(
                "\n========== FORGOT PASSWORD =========="
        );

        System.out.println(
                "Email received: "
                        + request.getEmail()
        );


        try {


            passwordResetService
                    .requestPasswordReset(

                            request.getEmail()

                    );


            System.out.println(
                    "Password reset service completed"
            );


        } catch (Exception exception) {


            System.err.println(
                    "PASSWORD RESET FAILED"
            );


            System.err.println(
                    "TYPE: "
                            + exception
                            .getClass()
                            .getName()
            );


            System.err.println(
                    "MESSAGE: "
                            + exception
                            .getMessage()
            );


            exception.printStackTrace();

        }


        System.out.println(
                "=====================================\n"
        );


        return ResponseEntity.ok(

                Map.of(

                        "success",
                        true,

                        "message",

                        "If an account exists for that email, a reset link is on its way."

                )

        );
    }


    // =====================================================
    // RESET PASSWORD
    //
    // POST /api/auth/reset-password
    //
    // Request:
    //
    // {
    //     "token": "...",
    //     "password": "newPassword"
    // }
    // =====================================================

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(

            @RequestBody
            ResetPasswordRequest request) {


        try {


            if (request == null) {

                throw new RuntimeException(

                        "Invalid password reset request."

                );
            }


            passwordResetService
                    .resetPassword(

                            request.getToken(),

                            request.getPassword()

                    );


            return ResponseEntity.ok(

                    Map.of(

                            "success",
                            true,

                            "message",

                            "Password reset successfully. You can now sign in."

                    )

            );


        } catch (RuntimeException exception) {


            return ResponseEntity

                    .badRequest()

                    .body(

                            Map.of(

                                    "success",
                                    false,

                                    "message",

                                    getSafeMessage(

                                            exception,

                                            "Unable to reset password."

                                    )

                            )

                    );
        }
    }


    // =====================================================
    // LOGOUT
    //
    // POST /api/auth/logout
    // =====================================================

    @PostMapping("/logout")
    public ResponseEntity<?> logout(

            HttpServletResponse response) {


        jwtCookieService
                .clearJwtCookie(
                        response
                );


        return ResponseEntity.ok(

                Map.of(

                        "message",

                        "Logged out successfully"

                )

        );
    }


    // =====================================================
    // SAFE EXCEPTION MESSAGE
    // =====================================================

    private String getSafeMessage(

            RuntimeException exception,

            String fallback) {


        if (exception == null ||

                exception.getMessage() == null ||

                exception
                        .getMessage()
                        .isBlank()) {


            return fallback;
        }


        return exception.getMessage();
    }
}