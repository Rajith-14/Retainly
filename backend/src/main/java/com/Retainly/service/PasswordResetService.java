package com.Retainly.service;


import com.Retainly.entity.PasswordResetToken;
import com.Retainly.entity.User;

import com.Retainly.repository.PasswordResetTokenRepository;
import com.Retainly.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;

import java.security.MessageDigest;
import java.security.SecureRandom;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Optional;


@Service
public class PasswordResetService {


    private final UserRepository
            userRepository;

    private final PasswordResetTokenRepository
            resetTokenRepository;

    private final PasswordEncoder
            passwordEncoder;

    private final EmailService
            emailService;


    private final SecureRandom
            secureRandom =
            new SecureRandom();


    /*
     * application.properties
     *
     * frontend.url=http://localhost:5173
     */

    @Value(
            "${frontend.url:http://localhost:5173}"
    )
    private String frontendUrl;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public PasswordResetService(

            UserRepository userRepository,

            PasswordResetTokenRepository
                    resetTokenRepository,

            PasswordEncoder passwordEncoder,

            EmailService emailService) {


        this.userRepository =
                userRepository;

        this.resetTokenRepository =
                resetTokenRepository;

        this.passwordEncoder =
                passwordEncoder;

        this.emailService =
                emailService;
    }


    // =====================================================
    // REQUEST PASSWORD RESET / PASSWORD SETUP
    // =====================================================
    //
    // Works for BOTH:
    //
    // 1. LOCAL account
    //    password != null
    //
    // 2. GOOGLE account
    //    password == null
    //
    // For a Google-only account, the reset link allows
    // the user to create their first local password.
    //
    // The Google provider/providerId are NOT modified.
    //
    // =====================================================

    @Transactional
    public void requestPasswordReset(
            String email) {


        System.out.println(

                "\n========== PASSWORD RESET SERVICE =========="

        );


        // -------------------------------------------------
        // STEP 1: VALIDATE EMAIL
        // -------------------------------------------------

        System.out.println(

                "1. Password reset/setup requested"

        );


        if (email == null ||
                email.isBlank()) {


            System.out.println(

                    "STOP: Email is empty"

            );


            return;
        }


        // -------------------------------------------------
        // STEP 2: NORMALIZE EMAIL
        // -------------------------------------------------

        String normalizedEmail =

                email

                        .trim()

                        .toLowerCase(
                                Locale.ROOT
                        );


        System.out.println(

                "2. Normalized email = "
                        + normalizedEmail

        );


        // -------------------------------------------------
        // STEP 3: FIND USER
        // -------------------------------------------------

        Optional<User> optionalUser =

                userRepository

                        .findByEmail(
                                normalizedEmail
                        );


        System.out.println(

                "3. User exists = "
                        + optionalUser.isPresent()

        );


        /*
         * Important security behavior:
         *
         * If the user does not exist, simply return.
         *
         * The controller should still return the same
         * generic message:
         *
         * "If an account exists for that email..."
         *
         * This prevents account enumeration.
         */

        if (optionalUser.isEmpty()) {


            System.out.println(

                    "STOP: No user found"

            );


            return;
        }


        User user =
                optionalUser.get();


        // -------------------------------------------------
        // STEP 4: ACCOUNT INFORMATION
        // -------------------------------------------------

        System.out.println(

                "4. Provider = "
                        + user.getProvider()

        );


        boolean hasExistingPassword =

                user.getPassword() != null

                        &&

                        !user
                                .getPassword()
                                .isBlank();


        System.out.println(

                "5. Has local password = "
                        + hasExistingPassword

        );


        /*
         * IMPORTANT CHANGE
         *
         * DO NOT STOP Google users when password == null.
         *
         * Previously you had:
         *
         * if (user.getPassword() == null) {
         *     return;
         * }
         *
         * That prevented Google-only users from ever
         * receiving the email.
         *
         * We intentionally continue here.
         *
         * If password == null:
         *     email link creates first password.
         *
         * If password != null:
         *     email link resets existing password.
         */


        if (hasExistingPassword) {


            System.out.println(

                    "   Mode = RESET EXISTING PASSWORD"

            );


        } else {


            System.out.println(

                    "   Mode = CREATE FIRST PASSWORD"

            );
        }


        // -------------------------------------------------
        // STEP 6: DELETE PREVIOUS RESET TOKEN
        // -------------------------------------------------

        System.out.println(

                "6. Checking previous reset token..."

        );


        resetTokenRepository

                .findByUser(
                        user
                )

                .ifPresent(

                        oldToken -> {


                            System.out.println(

                                    "   Removing previous reset token"

                            );


                            resetTokenRepository

                                    .delete(
                                            oldToken
                                    );


                            /*
                             * Important when user_id has
                             * a UNIQUE constraint.
                             *
                             * Force DELETE before INSERT.
                             */

                            resetTokenRepository
                                    .flush();

                        }

                );


        // -------------------------------------------------
        // STEP 7: GENERATE SECURE RAW TOKEN
        // -------------------------------------------------

        String rawToken =
                generateSecureToken();


        /*
         * Never print rawToken in production.
         *
         * The raw token is effectively a temporary
         * password-reset credential.
         */

        System.out.println(

                "7. Secure reset token generated"

        );


        // -------------------------------------------------
        // STEP 8: HASH TOKEN
        // -------------------------------------------------

        String tokenHash =

                hashToken(
                        rawToken
                );


        System.out.println(

                "8. Reset token hashed"

        );


        // -------------------------------------------------
        // STEP 9: CREATE EXPIRATION
        // -------------------------------------------------

        Instant now =
                Instant.now();


        Instant expiresAt =

                now.plus(

                        30,

                        ChronoUnit.MINUTES

                );


        // -------------------------------------------------
        // STEP 10: CREATE RESET TOKEN ENTITY
        // -------------------------------------------------

        PasswordResetToken resetToken =

                new PasswordResetToken();


        resetToken.setUser(
                user
        );


        /*
         * SECURITY:
         *
         * Store ONLY tokenHash.
         *
         * Never store rawToken in the database.
         */

        resetToken.setTokenHash(
                tokenHash
        );


        resetToken.setCreatedAt(
                now
        );


        resetToken.setExpiresAt(
                expiresAt
        );


        // -------------------------------------------------
        // STEP 11: SAVE RESET TOKEN
        // -------------------------------------------------

        resetTokenRepository

                .saveAndFlush(
                        resetToken
                );


        System.out.println(

                "9. Reset token stored in database"

        );


        System.out.println(

                "   Expires at = "
                        + expiresAt

        );


        // -------------------------------------------------
        // STEP 12: CREATE RESET URL
        // -------------------------------------------------

        String cleanFrontendUrl =

                frontendUrl
                        .endsWith("/")

                        ?

                        frontendUrl.substring(

                                0,

                                frontendUrl.length() - 1

                        )

                        :

                        frontendUrl;


        String resetLink =

                cleanFrontendUrl

                        +

                        "/reset-password?token="

                        +

                        rawToken;


        System.out.println(

                "10. Reset link created"

        );


        /*
         * DEVELOPMENT ONLY
         *
         * Uncomment temporarily if SMTP fails and you
         * want to test the React reset page manually.
         *
         * NEVER log reset links in production.
         */

        // System.out.println(
        //
        //         "DEV RESET LINK = "
        //                 + resetLink
        //
        // );


        // -------------------------------------------------
        // STEP 13: SEND EMAIL
        // -------------------------------------------------

        System.out.println(

                "11. Calling EmailService..."

        );


        try {


            emailService

                    .sendPasswordResetEmail(

                            user.getEmail(),

                            user.getName(),

                            resetLink

                    );


            System.out.println(

                    "12. Password reset/setup email sent successfully"

            );


        } catch (Exception exception) {


            System.err.println(

                    "EMAIL SENDING FAILED"

            );


            System.err.println(

                    "Error type = "
                            +
                            exception
                                    .getClass()
                                    .getName()

            );


            System.err.println(

                    "Error message = "
                            +
                            exception
                                    .getMessage()

            );


            /*
             * Remove the token because the user never
             * successfully received the reset link.
             */

            resetTokenRepository

                    .delete(
                            resetToken
                    );


            resetTokenRepository
                    .flush();


            throw new RuntimeException(

                    "Unable to send password reset email.",

                    exception

            );
        }


        System.out.println(

                "============================================\n"

        );
    }


    // =====================================================
    // RESET PASSWORD / CREATE FIRST PASSWORD
    // =====================================================

    @Transactional
    public void resetPassword(

            String rawToken,

            String newPassword) {


        System.out.println(

                "\n========== RESET PASSWORD =========="

        );


        // -------------------------------------------------
        // STEP 1: VALIDATE TOKEN
        // -------------------------------------------------

        if (rawToken == null ||
                rawToken.isBlank()) {


            throw new RuntimeException(

                    "Invalid password reset link."

            );
        }


        // -------------------------------------------------
        // STEP 2: VALIDATE NEW PASSWORD
        // -------------------------------------------------

        validatePassword(
                newPassword
        );


        // -------------------------------------------------
        // STEP 3: HASH RECEIVED TOKEN
        // -------------------------------------------------
        //
        // Email contains:
        //
        // rawToken
        //
        // Database contains:
        //
        // SHA-256(rawToken)
        //
        // Therefore hash the received raw token before
        // querying the database.
        //

        String tokenHash =

                hashToken(
                        rawToken
                );


        // -------------------------------------------------
        // STEP 4: FIND RESET TOKEN
        // -------------------------------------------------

        PasswordResetToken resetToken =

                resetTokenRepository

                        .findByTokenHash(
                                tokenHash
                        )

                        .orElseThrow(

                                () ->

                                        new RuntimeException(

                                                "Invalid or expired password reset link."

                                        )

                        );


        // -------------------------------------------------
        // STEP 5: CHECK EXPIRATION
        // -------------------------------------------------

        Instant expiresAt =
                resetToken.getExpiresAt();


        if (expiresAt == null ||

                expiresAt.isBefore(
                        Instant.now()
                )) {


            resetTokenRepository

                    .delete(
                            resetToken
                    );


            resetTokenRepository
                    .flush();


            throw new RuntimeException(

                    "This password reset link has expired. Please request a new one."

            );
        }


        // -------------------------------------------------
        // STEP 6: GET USER
        // -------------------------------------------------

        User user =
                resetToken.getUser();


        if (user == null) {


            resetTokenRepository

                    .delete(
                            resetToken
                    );


            resetTokenRepository
                    .flush();


            throw new RuntimeException(

                    "Invalid password reset request."

            );
        }


        System.out.println(

                "User ID = "
                        + user.getId()

        );


        System.out.println(

                "Provider = "
                        + user.getProvider()

        );


        boolean creatingFirstPassword =

                user.getPassword() == null

                        ||

                        user
                                .getPassword()
                                .isBlank();


        if (creatingFirstPassword) {


            System.out.println(

                    "Mode = CREATE FIRST LOCAL PASSWORD"

            );


        } else {


            System.out.println(

                    "Mode = RESET EXISTING PASSWORD"

            );
        }


        /*
         * =================================================
         * IMPORTANT CHANGE
         * =================================================
         *
         * DO NOT reject:
         *
         * password == null
         *
         * A Google-only account is allowed to create its
         * first local password after proving ownership of
         * the registered email through this reset link.
         *
         *
         * DO NOT do:
         *
         * user.setProvider(AuthProvider.LOCAL);
         *
         * DO NOT do:
         *
         * user.setProviderId(null);
         *
         *
         * Preserve Google identity so Google Sign-In
         * continues working.
         */


        // -------------------------------------------------
        // STEP 7: ENCODE NEW PASSWORD
        // -------------------------------------------------

        String encodedPassword =

                passwordEncoder

                        .encode(
                                newPassword
                        );


        // -------------------------------------------------
        // STEP 8: SET PASSWORD
        // -------------------------------------------------

        user.setPassword(
                encodedPassword
        );


        // -------------------------------------------------
        // STEP 9: SAVE USER
        // -------------------------------------------------

        userRepository

                .saveAndFlush(
                        user
                );


        /*
         * At this point:
         *
         * GOOGLE account:
         *
         * provider    = GOOGLE
         * providerId  = existing Google ID
         * password    = BCrypt hash
         *
         *
         * Therefore:
         *
         * Google Sign-In       -> works
         * Email/password login -> works
         */


        // -------------------------------------------------
        // STEP 10: DELETE USED TOKEN
        // -------------------------------------------------
        //
        // Makes the reset URL single-use.
        //

        resetTokenRepository

                .delete(
                        resetToken
                );


        resetTokenRepository
                .flush();


        System.out.println(

                creatingFirstPassword

                        ?

                        "First local password created successfully"

                        :

                        "Password reset successfully"

        );


        System.out.println(

                "User ID = "
                        + user.getId()

        );


        System.out.println(

                "Provider preserved = "
                        + user.getProvider()

        );


        System.out.println(

                "====================================\n"

        );
    }


    // =====================================================
    // GENERATE SECURE RANDOM TOKEN
    // =====================================================

    private String generateSecureToken() {


        byte[] bytes =
                new byte[32];


        secureRandom

                .nextBytes(
                        bytes
                );


        return Base64

                .getUrlEncoder()

                .withoutPadding()

                .encodeToString(
                        bytes
                );
    }


    // =====================================================
    // HASH TOKEN USING SHA-256
    // =====================================================

    private String hashToken(
            String token) {


        if (token == null ||
                token.isBlank()) {


            throw new RuntimeException(

                    "Reset token is required."

            );
        }


        try {


            MessageDigest digest =

                    MessageDigest

                            .getInstance(
                                    "SHA-256"
                            );


            byte[] hash =

                    digest.digest(

                            token.getBytes(

                                    StandardCharsets.UTF_8

                            )

                    );


            return HexFormat

                    .of()

                    .formatHex(
                            hash
                    );


        } catch (Exception exception) {


            throw new RuntimeException(

                    "Unable to process password reset token.",

                    exception

            );
        }
    }


    // =====================================================
    // PASSWORD VALIDATION
    // =====================================================

    private void validatePassword(
            String password) {


        if (password == null ||
                password.isBlank()) {


            throw new RuntimeException(

                    "Password is required."

            );
        }


        if (password.length() < 8) {


            throw new RuntimeException(

                    "Password must contain at least 8 characters."

            );
        }
    }
}