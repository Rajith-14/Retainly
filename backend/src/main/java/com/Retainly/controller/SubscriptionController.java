package com.Retainly.controller;

import com.Retainly.dto.UpdateAmountRequest;
import com.Retainly.dto.UpdateSubscriptionStatusRequest;

import com.Retainly.entity.Subscription;
import com.Retainly.entity.User;

import com.Retainly.repository.SubscriptionRepository;
import com.Retainly.repository.UserRepository;

import com.Retainly.service.SubscriptionPriceService;

import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;

import java.security.Principal;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;


@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {


    private final SubscriptionRepository
            subscriptionRepository;

    private final UserRepository
            userRepository;

    private final SubscriptionPriceService
            subscriptionPriceService;


    public SubscriptionController(

            SubscriptionRepository subscriptionRepository,

            UserRepository userRepository,

            SubscriptionPriceService subscriptionPriceService

    ) {

        this.subscriptionRepository =
                subscriptionRepository;

        this.userRepository =
                userRepository;

        this.subscriptionPriceService =
                subscriptionPriceService;

    }


    // =====================================================
    // GET ALL SUBSCRIPTIONS
    // =====================================================

    @GetMapping
    public ResponseEntity<?>
    getSubscriptions(

            Principal principal

    ) {

        User user =
                getAuthenticatedUser(
                        principal
                );


        List<Subscription> subscriptions =

                subscriptionRepository
                        .findByUserOrderByAmountDesc(
                                user
                        );


        List<Map<String, Object>> result =

                subscriptions
                        .stream()

                        .map(
                                this::toSubscriptionDto
                        )

                        .toList();


        BigDecimal totalSpend =

                subscriptions
                        .stream()

                        .filter(
                                this::isBillable
                        )

                        .map(
                                this::monthlyEquivalent
                        )

                        .reduce(

                                BigDecimal.ZERO,

                                BigDecimal::add

                        );


        Map<String, Object> response =
                new LinkedHashMap<>();


        response.put(
                "subscriptions",
                result
        );

        response.put(
                "totalSpend",
                totalSpend
        );

        response.put(
                "count",
                subscriptions.size()
        );

        response.put(
                "userId",
                user.getId()
        );


        return ResponseEntity.ok(
                response
        );

    }


    // =====================================================
    // GET SINGLE SUBSCRIPTION
    // =====================================================

    @GetMapping("/{id}")
    public ResponseEntity<?>
    getSubscription(

            @PathVariable
            Long id,

            Principal principal

    ) {

        User user =
                getAuthenticatedUser(
                        principal
                );


        Subscription subscription =

                getOwnedSubscription(

                        id,

                        user

                );


        return ResponseEntity.ok(

                toDetailedSubscriptionDto(
                        subscription
                )

        );

    }


    // =====================================================
    // UPDATE STATUS
    //
    // ACTIVE
    // UNUSED
    // CANCELED
    // =====================================================

    @PatchMapping("/{id}/status")
    public ResponseEntity<?>
    updateSubscriptionStatus(

            @PathVariable
            Long id,

            @RequestBody
            UpdateSubscriptionStatusRequest request,

            Principal principal

    ) {

        User user =
                getAuthenticatedUser(
                        principal
                );


        if (

                request == null

                        ||

                        request.getStatus() == null

                        ||

                        request.getStatus().isBlank()

        ) {

            return ResponseEntity
                    .badRequest()

                    .body(

                            Map.of(

                                    "success",
                                    false,

                                    "message",
                                    "Subscription status is required"

                            )

                    );

        }


        String status =
                normalizeStatus(
                        request.getStatus()
                );


        if (

                !status.equals("ACTIVE")

                        &&

                        !status.equals("UNUSED")

                        &&

                        !status.equals("CANCELED")

        ) {

            return ResponseEntity
                    .badRequest()

                    .body(

                            Map.of(

                                    "success",
                                    false,

                                    "message",
                                    "Status must be ACTIVE, UNUSED, or CANCELED"

                            )

                    );

        }


        Subscription subscription =

                getOwnedSubscription(

                        id,

                        user

                );


        subscription.setStatus(
                status
        );


        Subscription saved =

                subscriptionRepository.save(
                        subscription
                );


        Map<String, Object> response =
                new LinkedHashMap<>();


        response.put(
                "success",
                true
        );

        response.put(
                "message",
                "Subscription status updated"
        );

        response.put(
                "subscription",
                toDetailedSubscriptionDto(
                        saved
                )
        );


        return ResponseEntity.ok(
                response
        );

    }


    // =====================================================
    // PRICE HIKES
    // =====================================================

    @GetMapping("/price-hikes")
    public ResponseEntity<?>
    getPriceHikes(

            Principal principal

    ) {

        User user =
                getAuthenticatedUser(
                        principal
                );


        List<Subscription> subscriptions =

                subscriptionRepository
                        .findByUserAndPreviousAmountIsNotNullOrderByPriceHikeDetectedAtDesc(
                                user
                        );


        List<Map<String, Object>> result =

                subscriptions
                        .stream()

                        .map(
                                this::toPriceHikeDto
                        )

                        .toList();


        return ResponseEntity.ok(

                Map.of(

                        "priceHikes",
                        result,

                        "count",
                        result.size()

                )

        );

    }


    // =====================================================
    // UPDATE AMOUNT
    // =====================================================

    @PutMapping("/{id}/amount")
    public ResponseEntity<?>
    updateAmount(

            @PathVariable
            Long id,

            @RequestBody
            UpdateAmountRequest request,

            Principal principal

    ) {

        User user =
                getAuthenticatedUser(
                        principal
                );


        if (

                request == null

                        ||

                        request.getAmount() == null

                        ||

                        request
                                .getAmount()

                                .compareTo(
                                        BigDecimal.ZERO
                                ) <= 0

        ) {

            return ResponseEntity
                    .badRequest()

                    .body(

                            Map.of(

                                    "success",
                                    false,

                                    "message",
                                    "Amount must be a positive number"

                            )

                    );

        }


        Subscription subscription =

                getOwnedSubscription(

                        id,

                        user

                );


        subscriptionPriceService
                .applyAmountUpdate(

                        subscription,

                        request.getAmount()

                );


        Subscription saved =

                subscriptionRepository.save(
                        subscription
                );


        return ResponseEntity.ok(

                toDetailedSubscriptionDto(
                        saved
                )

        );

    }


    // =====================================================
    // DISMISS PRICE HIKE
    // =====================================================

    @PostMapping("/{id}/price-hikes/dismiss")
    public ResponseEntity<?>
    dismissPriceHike(

            @PathVariable
            Long id,

            Principal principal

    ) {

        User user =
                getAuthenticatedUser(
                        principal
                );


        Subscription subscription =

                getOwnedSubscription(

                        id,

                        user

                );


        subscription.setPreviousAmount(
                null
        );


        subscription.setPriceHikeDetectedAt(
                null
        );


        if (

                "PRICE-HIKE"
                        .equalsIgnoreCase(
                                subscription.getStatus()
                        )

        ) {

            subscription.setStatus(
                    "ACTIVE"
            );

        }


        Subscription saved =

                subscriptionRepository.save(
                        subscription
                );


        return ResponseEntity.ok(

                toDetailedSubscriptionDto(
                        saved
                )

        );

    }


    // =====================================================
    // OWNERSHIP-SAFE LOOKUP
    // =====================================================

    private Subscription
    getOwnedSubscription(

            Long id,

            User user

    ) {

        return subscriptionRepository
                .findByIdAndUser(

                        id,

                        user

                )

                .orElseThrow(

                        () ->

                                new RuntimeException(
                                        "Subscription not found"
                                )

                );

    }


    // =====================================================
    // DTO
    // =====================================================

    private Map<String, Object>
    toSubscriptionDto(

            Subscription subscription

    ) {

        Map<String, Object> item =
                new LinkedHashMap<>();


        item.put(
                "id",
                subscription.getId()
        );

        item.put(
                "name",
                subscription.getName()
        );

        item.put(
                "plan",
                subscription.getPlan()
        );

        item.put(
                "amount",
                subscription.getAmount()
        );

        item.put(
                "previousAmount",
                subscription.getPreviousAmount()
        );

        item.put(
                "priceHikeDetectedAt",
                subscription.getPriceHikeDetectedAt()
        );

        item.put(
                "billingCycle",
                subscription.getBillingCycle()
        );

        item.put(
                "renewsOn",
                subscription.getRenewsOn()
        );

        item.put(
                "category",
                subscription.getCategory()
        );

        item.put(
                "status",
                displayStatus(
                        subscription.getStatus()
                )
        );

        item.put(
                "source",
                subscription.getSource()
        );

        item.put(
                "description",
                subscription.getDescription()
        );

        item.put(
                "firstDetected",
                subscription.getFirstDetected()
        );

        item.put(
                "lastCharged",
                subscription.getLastCharged()
        );

        item.put(
                "occurrenceCount",
                subscription.getOccurrenceCount()
        );

        item.put(
                "confidenceScore",
                subscription.getConfidenceScore()
        );


        return item;

    }


    private Map<String, Object>
    toDetailedSubscriptionDto(

            Subscription subscription

    ) {

        Map<String, Object> response =

                toSubscriptionDto(
                        subscription
                );


        response.put(
                "normalizedMerchant",
                subscription.getNormalizedMerchant()
        );

        response.put(
                "createdAt",
                subscription.getCreatedAt()
        );

        response.put(
                "updatedAt",
                subscription.getUpdatedAt()
        );


        return response;

    }


    private Map<String, Object>
    toPriceHikeDto(

            Subscription subscription

    ) {

        Map<String, Object> item =
                new LinkedHashMap<>();


        BigDecimal previous =
                subscription.getPreviousAmount();


        BigDecimal current =
                subscription.getAmount();


        BigDecimal delta =
                null;


        Integer percent =
                null;


        if (

                previous != null

                        &&

                        current != null

        ) {

            delta =
                    current.subtract(
                            previous
                    );

        }


        if (

                previous != null

                        &&

                        previous.compareTo(
                                BigDecimal.ZERO
                        ) > 0

                        &&

                        delta != null

        ) {

            percent =
                    delta

                            .multiply(

                                    BigDecimal.valueOf(
                                            100
                                    )

                            )

                            .divide(

                                    previous,

                                    0,

                                    RoundingMode.HALF_UP

                            )

                            .intValue();

        }


        item.put(
                "id",
                subscription.getId()
        );

        item.put(
                "name",
                subscription.getName()
        );

        item.put(
                "category",
                subscription.getCategory()
        );

        item.put(
                "billingCycle",
                subscription.getBillingCycle()
        );

        item.put(
                "status",
                displayStatus(
                        subscription.getStatus()
                )
        );

        item.put(
                "previousAmount",
                previous
        );

        item.put(
                "newAmount",
                current
        );

        item.put(
                "delta",
                delta
        );

        item.put(
                "percent",
                percent
        );

        item.put(
                "detectedAt",
                subscription.getPriceHikeDetectedAt()
        );


        return item;

    }


    // =====================================================
    // AUTHENTICATED USER
    // =====================================================

    private User getAuthenticatedUser(

            Principal principal

    ) {

        if (
                principal == null

                        ||

                        principal.getName() == null

                        ||

                        principal.getName().isBlank()
        ) {

            throw new RuntimeException(
                    "Not authenticated"
            );

        }


        String email =

                principal
                        .getName()

                        .trim()

                        .toLowerCase();


        return userRepository
                .findByEmail(
                        email
                )

                .orElseThrow(

                        () ->

                                new RuntimeException(
                                        "Authenticated user not found"
                                )

                );

    }


    // =====================================================
    // STATUS NORMALIZATION
    // =====================================================

    /*
     * OUTPUT-FACING STATUS.
     *
     * normalizeStatus() below uppercases everything and, critically,
     * maps "price-hike" -> "ACTIVE" - it exists to canonicalize the
     * small set of USER-SETTABLE statuses (ACTIVE/UNUSED/CANCELED) on
     * the PUT status-update endpoint, and for isBillable()'s check.
     *
     * The React pages (Dashboard/Insights) key their "Price increased"
     * badge and "By status" chart off a lowercase "price-hike" status
     * exactly as SubscriptionDetectionService/SubscriptionPersister/
     * SubscriptionPriceService write it. Running a detected
     * "price-hike" status through normalizeStatus() before sending it
     * to the frontend silently downgraded it to "ACTIVE", so a real,
     * correctly-detected price hike would never show up as one
     * anywhere that reads the status field (only the amount-based
     * "previousAmount" comparison in Subscriptions.jsx still worked,
     * since that doesn't depend on status).
     *
     * Passing the stored value straight through (just defaulting a
     * missing one to "active") keeps detected statuses intact for
     * display while leaving normalizeStatus()'s stricter behavior
     * untouched for the input-validation and isBillable call sites.
     */
    private String displayStatus(

            String status

    ) {

        if (
                status == null ||
                        status.isBlank()
        ) {

            return "active";
        }

        return status.trim();
    }


    private String normalizeStatus(

            String status

    ) {

        if (

                status == null

                        ||

                        status.isBlank()

        ) {

            return "ACTIVE";

        }


        String normalized =

                status
                        .trim()

                        .toUpperCase();


        if (
                normalized.equals(
                        "CANCELLED"
                )
        ) {

            return "CANCELED";

        }


        if (
                normalized.equals(
                        "INACTIVE"
                )
        ) {

            return "UNUSED";

        }


        if (
                normalized.equals(
                        "PRICE-HIKE"
                )
        ) {

            return "ACTIVE";

        }


        return normalized;

    }


    // =====================================================
    // BILLABLE
    //
    // ACTIVE  -> YES
    // UNUSED  -> YES
    // CANCELED -> NO
    // =====================================================

    private boolean isBillable(

            Subscription subscription

    ) {

        return !normalizeStatus(

                subscription.getStatus()

        ).equals(
                "CANCELED"
        );

    }


    // =====================================================
    // MONTHLY EQUIVALENT
    // =====================================================

    private BigDecimal monthlyEquivalent(

            Subscription subscription

    ) {

        BigDecimal amount =
                subscription.getAmount();


        if (
                amount == null
        ) {

            return BigDecimal.ZERO;

        }


        String cycle =
                subscription.getBillingCycle();


        if (

                cycle == null

                        ||

                        cycle.isBlank()

        ) {

            return amount;

        }


        String normalized =

                cycle
                        .trim()

                        .toLowerCase();


        if (

                normalized.contains(
                        "year"
                )

                        ||

                        normalized.contains(
                                "annual"
                        )

        ) {

            return amount.divide(

                    BigDecimal.valueOf(
                            12
                    ),

                    2,

                    RoundingMode.HALF_UP

            );

        }


        if (
                normalized.contains(
                        "quarter"
                )
        ) {

            return amount.divide(

                    BigDecimal.valueOf(
                            3
                    ),

                    2,

                    RoundingMode.HALF_UP

            );

        }


        if (
                normalized.contains(
                        "week"
                )
        ) {

            return amount

                    .multiply(

                            BigDecimal.valueOf(
                                    52
                            )

                    )

                    .divide(

                            BigDecimal.valueOf(
                                    12
                            ),

                            2,

                            RoundingMode.HALF_UP

                    );

        }


        return amount;

    }

}