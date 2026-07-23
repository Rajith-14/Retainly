package com.Retainly.service;


import com.Retainly.entity.Subscription;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;


/*
 * PRICE-HIKE DETECTION
 *
 * Single place responsible for deciding whether a new amount
 * for a subscription counts as a price hike, and for stamping
 * the subscription with previousAmount / priceHikeDetectedAt
 * when it does.
 *
 * Call applyAmountUpdate(...) instead of subscription.setAmount(...)
 * directly, anywhere a fresh amount is being written — e.g.:
 *
 *   - SubscriptionController's manual "edit amount" endpoint
 *   - an existing Gmail/statement re-scan job (SubscriptionPersister,
 *     if you have one) whenever it upserts a subscription that
 *     already exists and sees a different amount this time
 *
 * The caller is still responsible for saving the entity
 * (subscriptionRepository.save(...)) — this method only
 * mutates the in-memory object.
 */
@Service
public class SubscriptionPriceService {


    public Subscription applyAmountUpdate(

            Subscription subscription,

            BigDecimal newAmount) {


        if (newAmount == null) {

            return subscription;
        }


        BigDecimal currentAmount =
                subscription.getAmount();


        boolean isHike =

                currentAmount != null &&

                        newAmount.compareTo(
                                currentAmount
                        ) > 0;


        if (isHike) {

            subscription.setPreviousAmount(
                    currentAmount
            );

            subscription.setPriceHikeDetectedAt(
                    LocalDateTime.now()
            );


            // Surface it in the status field too, so it
            // shows up in the "By status" chart alongside
            // active / renewing / unused, unless the sub
            // is already cancelled — don't resurrect a
            // cancelled subscription just because a stale
            // price came back from a re-scan.

            if (subscription.getStatus() == null ||

                    !subscription.getStatus()
                            .equalsIgnoreCase("cancelled")) {

                subscription.setStatus("price-hike");
            }
        }


        subscription.setAmount(newAmount);


        return subscription;
    }

}