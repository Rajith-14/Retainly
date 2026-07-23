package com.Retainly.service;


import com.Retainly.dto.LoginRequest;
import com.Retainly.dto.SignupRequest;

import com.Retainly.entity.AuthProvider;
import com.Retainly.entity.User;

import com.Retainly.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.stereotype.Service;

import java.util.Locale;


@Service
public class AuthService {


    private final UserRepository
            userRepository;

    private final PasswordEncoder
            passwordEncoder;


    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    public AuthService(

            UserRepository userRepository,

            PasswordEncoder passwordEncoder) {


        this.userRepository =
                userRepository;

        this.passwordEncoder =
                passwordEncoder;
    }


    // =====================================================
    // NORMAL SIGNUP
    //
    // Creates a LOCAL account.
    //
    // password    = BCrypt hash
    // provider    = LOCAL
    // providerId  = null
    // =====================================================

    public User signup(
            SignupRequest request) {


        // -------------------------------------------------
        // VALIDATE REQUEST
        // -------------------------------------------------

        if (request == null) {

            throw new RuntimeException(
                    "Signup data is required"
            );
        }


        // -------------------------------------------------
        // VALIDATE NAME
        // -------------------------------------------------

        if (request.getName() == null ||
                request.getName().isBlank()) {

            throw new RuntimeException(
                    "Name is required"
            );
        }


        // -------------------------------------------------
        // VALIDATE EMAIL
        // -------------------------------------------------

        if (request.getEmail() == null ||
                request.getEmail().isBlank()) {

            throw new RuntimeException(
                    "Email is required"
            );
        }


        // -------------------------------------------------
        // VALIDATE PASSWORD
        // -------------------------------------------------

        if (request.getPassword() == null ||
                request.getPassword().isBlank()) {

            throw new RuntimeException(
                    "Password is required"
            );
        }


        if (request
                .getPassword()
                .length() < 8) {

            throw new RuntimeException(

                    "Password must contain at least 8 characters"

            );
        }


        // -------------------------------------------------
        // NORMALIZE EMAIL
        // -------------------------------------------------

        String email =

                normalizeEmail(

                        request.getEmail()

                );


        // -------------------------------------------------
        // CHECK EXISTING ACCOUNT
        // -------------------------------------------------

        if (userRepository
                .existsByEmail(email)) {


            /*
             * Important:
             *
             * Do NOT create another User row when
             * the same email already exists.
             *
             * This prevents duplicate accounts:
             *
             * user@gmail.com -> GOOGLE
             * user@gmail.com -> LOCAL
             *
             * One email should map to one Retainly user.
             */

            throw new RuntimeException(

                    "An account already exists with this email. Please sign in instead."

            );
        }


        // -------------------------------------------------
        // CREATE USER
        // -------------------------------------------------

        User user =
                new User();


        user.setName(

                request
                        .getName()
                        .trim()

        );


        user.setEmail(
                email
        );


        // -------------------------------------------------
        // HASH PASSWORD
        // -------------------------------------------------
        //
        // Never store plain-text passwords.
        //

        String encodedPassword =

                passwordEncoder
                        .encode(

                                request.getPassword()

                        );


        user.setPassword(
                encodedPassword
        );


        // -------------------------------------------------
        // LOCAL AUTH PROVIDER
        // -------------------------------------------------

        user.setProvider(
                AuthProvider.LOCAL
        );


        user.setProviderId(
                null
        );


        // -------------------------------------------------
        // SAVE USER
        // -------------------------------------------------

        return userRepository
                .save(
                        user
                );
    }


    // =====================================================
    // NORMAL EMAIL + PASSWORD LOGIN
    //
    // IMPORTANT:
    //
    // We intentionally DO NOT use:
    //
    // user.getProvider() == GOOGLE
    //
    // to block password authentication.
    //
    // A Google-linked account may also have a valid
    // local BCrypt password.
    //
    // Password existence determines whether password
    // authentication is available.
    // =====================================================

    public User authenticate(
            LoginRequest request) {


        // -------------------------------------------------
        // VALIDATE REQUEST
        // -------------------------------------------------

        if (request == null) {

            throw new RuntimeException(

                    "Email and password are required"

            );
        }


        // -------------------------------------------------
        // VALIDATE EMAIL
        // -------------------------------------------------

        if (request.getEmail() == null ||
                request.getEmail().isBlank()) {

            throw new RuntimeException(

                    "Email and password are required"

            );
        }


        // -------------------------------------------------
        // VALIDATE PASSWORD
        // -------------------------------------------------

        if (request.getPassword() == null ||
                request.getPassword().isBlank()) {

            throw new RuntimeException(

                    "Email and password are required"

            );
        }


        // -------------------------------------------------
        // NORMALIZE EMAIL
        // -------------------------------------------------

        String email =

                normalizeEmail(

                        request.getEmail()

                );


        // -------------------------------------------------
        // FIND USER
        // -------------------------------------------------

        User user =

                userRepository
                        .findByEmail(
                                email
                        )

                        .orElseThrow(

                                () ->

                                        new RuntimeException(

                                                "Invalid email or password"

                                        )

                        );


        // -------------------------------------------------
        // CHECK LOCAL PASSWORD
        // -------------------------------------------------
        //
        // GOOGLE-only account:
        //
        // provider = GOOGLE
        // password = null
        //
        // Cannot use password login yet.
        //
        //
        // GOOGLE + PASSWORD account:
        //
        // provider = GOOGLE
        // password = BCrypt hash
        //
        // Password login IS allowed.
        //
        // -------------------------------------------------

        if (user.getPassword() == null ||
                user.getPassword().isBlank()) {


            throw new RuntimeException(

                    "This account does not have a password. Please sign in with Google."

            );
        }


        // -------------------------------------------------
        // VERIFY PASSWORD
        // -------------------------------------------------

        boolean passwordCorrect;


        try {


            passwordCorrect =

                    passwordEncoder
                            .matches(

                                    request.getPassword(),

                                    user.getPassword()

                            );


        } catch (Exception exception) {


            /*
             * If an invalid/non-BCrypt password somehow
             * exists in the database, don't expose
             * implementation details to the client.
             */

            throw new RuntimeException(

                    "Invalid email or password"

            );
        }


        if (!passwordCorrect) {


            throw new RuntimeException(

                    "Invalid email or password"

            );
        }


        // -------------------------------------------------
        // LOGIN SUCCESS
        // -------------------------------------------------

        return user;
    }


    // =====================================================
    // CHECK WHETHER USER HAS LOCAL PASSWORD
    //
    // Useful from:
    //
    // PasswordResetService
    // Profile settings
    // Account settings
    // =====================================================

    public boolean hasLocalPassword(
            User user) {


        return user != null

                &&

                user.getPassword() != null

                &&

                !user
                        .getPassword()
                        .isBlank();
    }


    // =====================================================
    // SET / UPDATE PASSWORD
    //
    // This can be used when:
    //
    // 1. LOCAL user resets password
    //
    // 2. GOOGLE-only user verifies email through
    //    reset/setup link and creates a password
    //
    // IMPORTANT:
    //
    // Do NOT change provider from GOOGLE to LOCAL.
    //
    // Do NOT remove providerId.
    //
    // This allows both authentication methods.
    // =====================================================

    public User setPassword(

            User user,

            String newPassword) {


        if (user == null) {

            throw new RuntimeException(

                    "User is required"

            );
        }


        validateNewPassword(
                newPassword
        );


        String encodedPassword =

                passwordEncoder
                        .encode(
                                newPassword
                        );


        user.setPassword(
                encodedPassword
        );


        /*
         * Intentionally preserve:
         *
         * user.getProvider()
         * user.getProviderId()
         *
         * Example Google-linked account:
         *
         * provider = GOOGLE
         * providerId = Google subject ID
         * password = BCrypt hash
         *
         * Both login methods can then work.
         */


        return userRepository
                .save(
                        user
                );
    }


    // =====================================================
    // VALIDATE NEW PASSWORD
    // =====================================================

    private void validateNewPassword(
            String password) {


        if (password == null ||
                password.isBlank()) {

            throw new RuntimeException(

                    "Password is required"

            );
        }


        if (password.length() < 8) {

            throw new RuntimeException(

                    "Password must contain at least 8 characters"

            );
        }
    }


    // =====================================================
    // NORMALIZE EMAIL
    // =====================================================

    private String normalizeEmail(
            String email) {


        return email

                .trim()

                .toLowerCase(
                        Locale.ROOT
                );
    }
}