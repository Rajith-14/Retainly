package com.Retainly.service;

import com.Retainly.entity.Subscription;
import com.Retainly.entity.User;

import com.Retainly.repository.SubscriptionRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Persists a single detected {@link Subscription} in its OWN transaction.
 *
 * WHY THIS EXISTS:
 *
 * GmailService.scanSubscriptions() used to call a private
 * saveOrUpdateSubscription() method directly, inside the SAME
 * @Transactional method (and therefore the same Hibernate
 * session) that processes up to 200 emails.
 *
 * When a single save failed (e.g. a DB constraint violation),
 * two bad things happened:
 *
 * 1) The surrounding @Transactional scanSubscriptions() method
 *    got marked rollback-only by Spring the moment the exception
 *    propagated out of the repository call - even though the
 *    calling code caught the exception and kept looping.
 *
 * 2) The underlying Hibernate Session became unusable after the
 *    failed flush. The very next repository call in the loop
 *    (a simple SELECT) triggered an auto-flush of the still-dirty,
 *    already-failed session and blew up with:
 *
 *        AssertionFailure: Entry for instance of
 *        'com.Retainly.entity.Subscription' has a null identifier
 *        (this can happen if the session is flushed after an
 *        exception occurs)
 *
 * End result: every subscription detected AFTER the first failure
 * in a scan appeared to save successfully in the logs, but the
 * whole scan silently rolled back at the end
 * (UnexpectedRollbackException), so NOTHING was actually persisted.
 *
 * FIX:
 *
 * Give each subscription save its own transaction and its own
 * Hibernate session via REQUIRES_NEW. If one save fails, only that
 * mini-transaction rolls back; the outer scan transaction and every
 * other save are unaffected.
 *
 * IMPORTANT: REQUIRES_NEW only takes effect through the Spring AOP
 * proxy. Because this logic used to live as a private method inside
 * GmailService, self-invocation would have silently ignored the
 * annotation - that is why this logic now lives in its own
 * Spring-managed bean and is called as gmailService.subscriptionPersister.save(...).
 */
@Service
public class SubscriptionPersister {

    private final SubscriptionRepository subscriptionRepository;

    private final SubscriptionPriceService subscriptionPriceService;

    public SubscriptionPersister(
            SubscriptionRepository subscriptionRepository,
            SubscriptionPriceService subscriptionPriceService) {

        this.subscriptionRepository =
                subscriptionRepository;

        this.subscriptionPriceService =
                subscriptionPriceService;
    }


    // =========================================================
    // SAVE / UPDATE SUBSCRIPTION (own transaction)
    // =========================================================

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveOrUpdateSubscription(

            User user,

            GmailService.DetectedSubscription data) {

        System.out.println(
                "\n========== DATABASE SAVE =========="
        );

        System.out.println(
                "User = "
                        + user.getEmail()
        );

        System.out.println(
                "Merchant = "
                        + data.normalizedMerchant()
        );

        System.out.println(
                "Name = "
                        + data.displayName()
        );

        System.out.println(
                "Plan = "
                        + data.plan()
        );

        System.out.println(
                "Amount = "
                        + data.amount()
        );

        System.out.println(
                "Billing cycle = "
                        + data.billingCycle()
        );

        System.out.println(
                "Source = GMAIL"
        );


        Subscription subscription =
                subscriptionRepository

                        .findByUserAndNormalizedMerchantAndSource(

                                user,

                                data.normalizedMerchant(),

                                "GMAIL"
                        )

                        .orElseGet(
                                Subscription::new
                        );


        boolean existing =
                subscription.getId() != null;


        System.out.println(
                "Existing subscription = "
                        + existing
        );


        subscription.setUser(
                user
        );

        subscription.setNormalizedMerchant(
                data.normalizedMerchant()
        );

        subscription.setName(
                data.displayName()
        );


        if (
                data.plan() != null
                        &&
                        !data.plan().isBlank()
        ) {

            subscription.setPlan(
                    data.plan()
            );
        }


        /*
         * Amount is nullable on the entity now.
         *
         * If this detection did not find a price, we
         * simply leave the existing stored amount (on
         * update) or leave it null (on first insert)
         * rather than forcing a value that was never
         * actually observed.
         *
         * When a price WAS found, route it through
         * SubscriptionPriceService instead of setting it
         * directly, so a Gmail re-scan that turns up a
         * higher amount than what's stored gets recorded
         * as a price hike (previousAmount / priceHikeDetectedAt)
         * rather than silently overwriting the old amount.
         */
        if (data.amount() != null) {

            subscriptionPriceService.applyAmountUpdate(

                    subscription,

                    data.amount()

            );
        }


        if (
                data.billingCycle() != null
                        &&
                        !data.billingCycle().isBlank()
        ) {

            subscription.setBillingCycle(
                    data.billingCycle()
            );
        }


        if (data.nextRenewal() != null) {

            subscription.setRenewsOn(
                    data.nextRenewal()
            );
        }


        if (
                data.category() != null
                        &&
                        !data.category().isBlank()
        ) {

            subscription.setCategory(
                    data.category()
            );

        } else if (!existing) {

            subscription.setCategory(
                    "Other"
            );
        }


        /*
         * Don't clobber a status applyAmountUpdate() just set
         * (e.g. "price-hike") or an existing "cancelled" state -
         * only fall back to "active" when nothing more specific
         * is already in place.
         */
        if (
                subscription.getStatus() == null
                        ||
                        subscription.getStatus().isBlank()
        ) {

            subscription.setStatus(
                    "active"
            );
        }

        subscription.setSource(
                "GMAIL"
        );


        if (
                !existing
                        ||
                        subscription
                                .getFirstDetected()
                                == null
                        ||
                        data.detectedDate()
                                .isBefore(
                                        subscription
                                                .getFirstDetected()
                                )
        ) {

            subscription.setFirstDetected(
                    data.detectedDate()
            );
        }


        if (
                subscription
                        .getLastCharged()
                        == null
                        ||
                        data.detectedDate()
                                .isAfter(
                                        subscription
                                                .getLastCharged()
                                )
        ) {

            subscription.setLastCharged(
                    data.detectedDate()
            );
        }


        int occurrenceCount =
                subscription
                        .getOccurrenceCount()
                        == null
                        ? 0
                        : subscription
                        .getOccurrenceCount();


        /*
         * NOTE:
         * Every scan can encounter the same email again.
         * This count therefore represents detection encounters,
         * not necessarily unique billing events.
         */
        subscription.setOccurrenceCount(
                occurrenceCount + 1
        );


        subscription.setConfidenceScore(
                data.confidence()
        );


        subscription.setDescription(
                data.description()
        );


        Subscription saved =
                subscriptionRepository.save(
                        subscription
                );


        System.out.println(
                "DATABASE SAVE SUCCESS"
        );

        System.out.println(
                "Subscription ID = "
                        + saved.getId()
        );

        System.out.println(
                "Saved name = "
                        + saved.getName()
        );

        System.out.println(
                "Saved plan = "
                        + saved.getPlan()
        );

        System.out.println(
                "Saved amount = "
                        + saved.getAmount()
        );

        System.out.println(
                "Saved billing cycle = "
                        + saved.getBillingCycle()
        );

        System.out.println(
                "Saved category = "
                        + saved.getCategory()
        );

        System.out.println(
                "Saved source = "
                        + saved.getSource()
        );

        System.out.println(
                "==================================="
        );
    }
}