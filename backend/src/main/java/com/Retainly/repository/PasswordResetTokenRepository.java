package com.Retainly.repository;

import com.Retainly.entity.PasswordResetToken;
import com.Retainly.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;


@Repository
public interface PasswordResetTokenRepository
        extends JpaRepository<PasswordResetToken, Long> {


    // =====================================================
    // FIND RESET TOKEN BY HASH
    // =====================================================
    //
    // The raw reset token is sent in the email.
    //
    // Only its SHA-256 hash is stored in the database.
    //
    // When the user clicks the reset link:
    //
    // rawToken
    //      ↓
    // SHA-256
    //      ↓
    // tokenHash
    //      ↓
    // findByTokenHash(...)
    //
    // =====================================================

    Optional<PasswordResetToken> findByTokenHash(
            String tokenHash
    );


    // =====================================================
    // FIND RESET TOKEN FOR USER
    // =====================================================
    //
    // Used before creating a new reset token.
    //
    // This allows us to remove an existing token so that
    // only one active reset token exists per user.
    //
    // =====================================================

    Optional<PasswordResetToken> findByUser(
            User user
    );


    // =====================================================
    // DELETE ALL RESET TOKENS FOR USER
    // =====================================================
    //
    // Useful when:
    //
    // 1. User requests another reset link
    // 2. Password is successfully changed
    // 3. Account is deleted
    //
    // Spring Data automatically generates the query.
    //
    // =====================================================

    void deleteByUser(
            User user
    );


    // =====================================================
    // CHECK WHETHER USER HAS RESET TOKEN
    // =====================================================
    //
    // Optional helper useful for debugging or future
    // password-reset functionality.
    //
    // =====================================================

    boolean existsByUser(
            User user
    );
}