package com.Retainly.repository;


import com.Retainly.entity.Subscription;
import com.Retainly.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;


public interface SubscriptionRepository
        extends JpaRepository<Subscription, Long> {


    // Used by SubscriptionController#getSubscriptions

    List<Subscription>
    findByUserOrderByAmountDesc(

            User user

    );


    // Used by SubscriptionController#getSubscription
    // Scopes the lookup to the owning user so one account
    // can never fetch another account's subscription by id.

    Optional<Subscription>
    findByIdAndUser(

            Long id,

            User user

    );


    // Used by ProfileController#deleteAccount to wipe a
    // user's subscriptions as part of account deletion.

    void deleteByUser(

            User user

    );


    // Used by SubscriptionController#getPriceHikes
    // previousAmount is only ever populated once a hike has
    // been detected, so this is effectively "give me every
    // subscription that currently has an active price hike".

    List<Subscription>
    findByUserAndPreviousAmountIsNotNullOrderByPriceHikeDetectedAtDesc(

            User user

    );


    // Used by SubscriptionDetectionService#detectSubscriptions
    // to find an existing subscription for this user/merchant/source
    // combination so repeated detection runs update it in place
    // instead of creating duplicates.

    Optional<Subscription>
    findByUserAndNormalizedMerchantAndSource(

            User user,

            String normalizedMerchant,

            String source

    );

}