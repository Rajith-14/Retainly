package com.Retainly.repository;

import com.Retainly.entity.Alert;
import com.Retainly.entity.Subscription;
import com.Retainly.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AlertRepository
        extends JpaRepository<Alert, Long> {

    List<Alert> findByUserOrderByCreatedAtDesc(User user);

    Optional<Alert> findByUserAndSubscription(
            User user,
            Subscription subscription
    );

    Optional<Alert> findByIdAndUser(
            Long id,
            User user
    );

    /*
     * Used by the daily email scheduler - every alert that is
     * switched on and wants email, across all users.
     */
    List<Alert> findByActiveTrueAndEmailEnabledTrue();


    /*
     * Used during account deletion (ProfileController).
     * Alerts reference both users AND subscriptions, so they
     * must be deleted BEFORE the user's subscriptions.
     * Runs inside the controller's @Transactional method.
     */
    void deleteByUser(User user);
}