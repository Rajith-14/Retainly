package com.Retainly.repository;

import com.Retainly.entity.GmailConnection;
import com.Retainly.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;


public interface GmailConnectionRepository

        extends JpaRepository<
        GmailConnection,
        Long
        > {


    Optional<GmailConnection>
    findByUser(
            User user
    );


    Optional<GmailConnection>
    findByUserId(
            Long userId
    );


    // =====================================================
    // DELETE CONNECTION DURING ACCOUNT DELETION
    //
    // Used by:
    // DELETE /api/profile (ProfileController)
    //
    // Derived delete - Spring Data generates the query.
    // Must run inside a transaction (the controller
    // method is @Transactional).
    // =====================================================

    void deleteByUser(
            User user
    );
}