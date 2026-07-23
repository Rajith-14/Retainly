package com.Retainly.service;

import com.Retainly.entity.Subscription;
import com.Retainly.entity.Transaction;
import com.Retainly.entity.User;

import com.Retainly.repository.SubscriptionRepository;
import com.Retainly.repository.TransactionRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class SubscriptionDetectionService {

    private final TransactionRepository transactionRepository;

    private final SubscriptionRepository subscriptionRepository;

    private final MerchantNormalizer merchantNormalizer;

    private final SubscriptionPriceService subscriptionPriceService;


    public SubscriptionDetectionService(

            TransactionRepository transactionRepository,

            SubscriptionRepository subscriptionRepository,

            MerchantNormalizer merchantNormalizer,

            SubscriptionPriceService subscriptionPriceService) {

        this.transactionRepository =
                transactionRepository;

        this.subscriptionRepository =
                subscriptionRepository;

        this.merchantNormalizer =
                merchantNormalizer;

        this.subscriptionPriceService =
                subscriptionPriceService;
    }


// =========================================================
// MAIN DETECTION
// =========================================================

    @Transactional
    public void detectSubscriptions(
            User user) {

        if (user == null) {

            throw new IllegalArgumentException(
                    "User is required"
            );
        }


        List<Transaction> allTransactions =

                transactionRepository
                        .findByUserOrderByTransactionDateAsc(
                                user
                        );


        if (allTransactions == null ||
                allTransactions.isEmpty()) {

            System.out.println(
                    "SUBSCRIPTION DETECTION: No transactions found"
            );

            return;
        }


        Map<String, List<Transaction>>
                groupedTransactions =

                new HashMap<>();


        // =====================================================
        // CLEAN AND GROUP TRANSACTIONS
        // =====================================================

        for (Transaction transaction
                : allTransactions) {

            if (!isValidTransaction(
                    transaction
            )) {

                continue;
            }


            String merchant =

                    transaction
                            .getNormalizedMerchant();


            /*
             * Older transactions may have been
             * stored before normalizedMerchant
             * was introduced.
             *
             * Try to normalize description again.
             */

            if (merchant == null ||
                    merchant.isBlank() ||
                    "unknown".equalsIgnoreCase(
                            merchant
                    )) {

                String description =

                        transaction
                                .getDescription();


                if (description != null &&
                        !description.isBlank()) {

                    merchant =

                            merchantNormalizer
                                    .normalize(
                                            description
                                    );
                }
            }


            if (merchant == null ||
                    merchant.isBlank() ||
                    "unknown".equalsIgnoreCase(
                            merchant
                    )) {

                continue;
            }


            merchant =

                    merchant
                            .trim()
                            .toLowerCase(
                                    Locale.ROOT
                            );


            groupedTransactions

                    .computeIfAbsent(

                            merchant,

                            key ->
                                    new ArrayList<>()

                    )

                    .add(transaction);
        }


        System.out.println(

                "SUBSCRIPTION DETECTION: "
                        +
                        groupedTransactions.size()
                        +
                        " merchant groups found"

        );


        // =====================================================
        // ANALYZE EACH MERCHANT
        // =====================================================

        for (

                Map.Entry<
                        String,
                        List<Transaction>
                        > entry

                : groupedTransactions.entrySet()

        ) {

            String merchant =
                    entry.getKey();


            List<Transaction> transactions =

                    removeSameDayDuplicates(

                            entry.getValue()

                    );


            transactions.sort(

                    Comparator.comparing(

                            Transaction
                                    ::getTransactionDate

                    )

            );


            if (transactions.size() < 2) {

                continue;
            }


            boolean riskyMerchant =

                    isHighFalsePositiveMerchant(
                            merchant
                    );


            /*
             * Common subscription merchants:
             *
             * 2 recurring payments are enough.
             *
             * High false-positive merchants:
             *
             * Require at least 3 occurrences.
             */

            int minimumOccurrences =

                    riskyMerchant
                            ? 3
                            : 2;


            if (transactions.size()
                    < minimumOccurrences) {

                continue;
            }


            // =================================================
            // AMOUNT CONSISTENCY
            // =================================================

            double amountConsistency =

                    calculateAmountConsistency(

                            transactions,

                            riskyMerchant

                    );


            if (amountConsistency <

                    (
                            riskyMerchant
                                    ? 0.80
                                    : 0.60
                    )) {

                continue;
            }


            // =================================================
            // INTERVALS
            // =================================================

            List<Long> intervals =

                    calculateIntervals(
                            transactions
                    );


            if (intervals.isEmpty()) {

                continue;
            }


            /*
             * Median is more reliable than average.
             *
             * Example:
             *
             * 31, 29, 31, 61
             *
             * One missing month should not destroy
             * monthly subscription detection.
             */

            long representativeInterval =

                    calculateMedianInterval(
                            intervals
                    );


            String billingCycle =

                    detectBillingCycle(
                            representativeInterval
                    );


            /*
             * If median fails, try average.
             */

            if (billingCycle == null) {

                long averageInterval =

                        calculateAverageInterval(
                                intervals
                        );


                billingCycle =

                        detectBillingCycle(
                                averageInterval
                        );
            }


            if (billingCycle == null) {

                continue;
            }


            // =================================================
            // REGULARITY
            // =================================================

            double regularityScore =

                    calculateIntervalRegularityScore(

                            intervals,

                            billingCycle

                    );


            /*
             * Two transactions create only one
             * interval.
             *
             * If that interval matches a billing
             * cycle, it is valid initial evidence.
             */

            if (transactions.size() == 2) {

                if (regularityScore < 1.0) {

                    continue;
                }

            } else {

                double minimumRegularity =

                        riskyMerchant
                                ? 0.75
                                : 0.55;


                if (regularityScore
                        < minimumRegularity) {

                    continue;
                }
            }


            // =================================================
            // TRANSACTION DETAILS
            // =================================================

            Transaction first =

                    transactions.get(0);


            Transaction latest =

                    transactions.get(

                            transactions.size()
                                    - 1

                    );


            /*
             * Prefer latest amount.
             *
             * Subscription prices can change.
             *
             * Example:
             *
             * Google One promotional:
             *
             * ₹15/month initially,
             * then ₹59/month later.
             */

            BigDecimal subscriptionAmount =

                    latest
                            .getAmount()
                            .abs()
                            .setScale(

                                    2,

                                    RoundingMode.HALF_UP

                            );


            BigDecimal averageAmount =

                    calculateAverageAmount(
                            transactions
                    );


            LocalDate renewalDate =

                    calculateNextRenewal(

                            latest
                                    .getTransactionDate(),

                            billingCycle

                    );


            String category =

                    safeCategory(
                            merchant
                    );


            double confidenceScore =

                    calculateConfidence(

                            transactions,

                            intervals,

                            billingCycle,

                            merchant,

                            category,

                            amountConsistency

                    );


            /*
             * Lower threshold for known recurring
             * merchant categories.
             */

            double minimumConfidence =

                    isKnownSubscriptionCategory(
                            category
                    )

                            ? 0.60

                            : 0.68;


            if (confidenceScore
                    < minimumConfidence) {

                continue;
            }


            // =================================================
            // CREATE OR UPDATE
            // =================================================

            Subscription subscription =

                    subscriptionRepository

                            .findByUserAndNormalizedMerchantAndSource(

                                    user,

                                    merchant,

                                    "CSV"

                            )

                            .orElseGet(

                                    Subscription::new

                            );


            subscription.setUser(
                    user
            );


            subscription.setNormalizedMerchant(
                    merchant
            );


            subscription.setName(

                    safeDisplayName(
                            merchant
                    )

            );


            /*
             * Bank statements usually do not
             * contain the exact subscription plan.
             *
             * Do not falsely label "Monthly"
             * as an actual product plan.
             */

            if (subscription.getPlan() == null ||
                    subscription
                            .getPlan()
                            .isBlank() ||
                    isBillingCycleText(
                            subscription.getPlan()
                    )) {

                subscription.setPlan(
                        "Subscription"
                );
            }


            /*
             * Route every amount write through
             * SubscriptionPriceService so a re-scan that
             * finds a higher price than what's stored gets
             * recorded as a price hike (previousAmount /
             * priceHikeDetectedAt), instead of silently
             * overwriting the old amount.
             */

            subscriptionPriceService.applyAmountUpdate(

                    subscription,

                    subscriptionAmount

            );


            subscription.setBillingCycle(
                    billingCycle
            );


            subscription.setRenewsOn(
                    renewalDate
            );


            subscription.setCategory(
                    category
            );


            /*
             * Don't clobber a status applyAmountUpdate() just
             * set (e.g. "price-hike") or an existing "cancelled"
             * state - only fall back to "active" when nothing
             * more specific is already in place.
             */
            if (
                    subscription.getStatus() == null ||
                            subscription.getStatus().isBlank()
            ) {

                subscription.setStatus(
                        "active"
                );
            }


            subscription.setSource(
                    "CSV"
            );


            subscription.setFirstDetected(

                    first
                            .getTransactionDate()

            );


            subscription.setLastCharged(

                    latest
                            .getTransactionDate()

            );


            subscription.setOccurrenceCount(

                    transactions.size()

            );


            subscription.setConfidenceScore(

                    roundConfidence(
                            confidenceScore
                    )

            );


            subscription.setDescription(

                    buildDescription(

                            merchant,

                            category,

                            transactions.size(),

                            subscriptionAmount,

                            averageAmount,

                            representativeInterval,

                            billingCycle,

                            confidenceScore

                    )

            );


            subscriptionRepository.save(
                    subscription
            );


            System.out.println(

                    "SUBSCRIPTION DETECTED: "
                            +
                            safeDisplayName(
                                    merchant
                            )
                            +
                            " | "
                            +
                            billingCycle
                            +
                            " | ₹"
                            +
                            subscriptionAmount
                            +
                            " | confidence="
                            +
                            Math.round(
                                    confidenceScore * 100
                            )
                            +
                            "%"

            );
        }
    }


// =========================================================
// VALIDATE TRANSACTION
// =========================================================

    private boolean isValidTransaction(
            Transaction transaction) {

        if (transaction == null) {

            return false;
        }


        if (transaction.getTransactionDate()
                == null) {

            return false;
        }


        if (transaction.getAmount()
                == null) {

            return false;
        }


        if (transaction
                .getAmount()
                .abs()
                .compareTo(
                        BigDecimal.ZERO
                )
                <= 0) {

            return false;
        }


        /*
         * StatementService normally stores only
         * debit transactions.
         *
         * If transaction type is available,
         * reject explicit credits.
         */

        String type =

                transaction
                        .getTransactionType();


        if (type != null &&
                !type.isBlank()) {

            String normalizedType =

                    type
                            .trim()
                            .toUpperCase(
                                    Locale.ROOT
                            );


            if (

                    normalizedType.equals(
                            "CREDIT"
                    )

                            ||

                            normalizedType.equals(
                                    "CR"
                            )

                            ||

                            normalizedType.equals(
                                    "INCOME"
                            )

            ) {

                return false;
            }
        }


        return true;
    }


// =========================================================
// REMOVE SAME-DAY DUPLICATES
// =========================================================

    private List<Transaction>
    removeSameDayDuplicates(

            List<Transaction> transactions) {

        if (transactions == null ||
                transactions.isEmpty()) {

            return new ArrayList<>();
        }


        /*
         * Key:
         *
         * date + rounded amount
         *
         * Prevents duplicate CSV rows from
         * creating false recurrence.
         */

        Map<String, Transaction> unique =

                new LinkedHashMap<>();


        List<Transaction> sorted =

                new ArrayList<>(
                        transactions
                );


        sorted.sort(

                Comparator.comparing(

                        Transaction
                                ::getTransactionDate

                )

        );


        for (Transaction transaction
                : sorted) {

            if (transaction == null ||
                    transaction
                            .getTransactionDate()
                            == null ||
                    transaction
                            .getAmount()
                            == null) {

                continue;
            }


            String key =

                    transaction
                            .getTransactionDate()

                            +

                            "|"

                            +

                            transaction
                                    .getAmount()
                                    .abs()
                                    .setScale(

                                            2,

                                            RoundingMode.HALF_UP

                                    );


            unique.putIfAbsent(

                    key,

                    transaction

            );
        }


        return new ArrayList<>(

                unique.values()

        );
    }


// =========================================================
// AMOUNT CONSISTENCY
// =========================================================

    private double calculateAmountConsistency(

            List<Transaction> transactions,

            boolean strictMode) {

        if (transactions == null ||
                transactions.size() < 2) {

            return 0.0;
        }


        List<BigDecimal> amounts =

                transactions.stream()

                        .map(
                                Transaction::getAmount
                        )

                        .filter(
                                amount ->
                                        amount != null
                        )

                        .map(
                                BigDecimal::abs
                        )

                        .sorted()

                        .toList();


        if (amounts.size() < 2) {

            return 0.0;
        }


        BigDecimal medianAmount =

                calculateMedianAmount(
                        amounts
                );


        if (medianAmount.compareTo(
                BigDecimal.ZERO
        ) <= 0) {

            return 0.0;
        }


        /*
         * Normal:
         *
         * 20% difference allowed.
         *
         * Risky merchant:
         *
         * 8% difference allowed.
         */

        double allowedVariation =

                strictMode
                        ? 0.08
                        : 0.20;


        int matching = 0;


        for (BigDecimal amount
                : amounts) {

            BigDecimal difference =

                    amount
                            .subtract(
                                    medianAmount
                            )
                            .abs();


            BigDecimal ratio =

                    difference.divide(

                            medianAmount,

                            6,

                            RoundingMode.HALF_UP

                    );


            if (ratio.doubleValue()
                    <= allowedVariation) {

                matching++;
            }
        }


        /*
         * Allow price-change scenario.
         *
         * Example:
         *
         * ₹499
         * ₹499
         * ₹649
         *
         * First two establish recurrence,
         * latest one may represent a new price.
         */

        if (matching <
                Math.max(
                        2,
                        amounts.size() - 1
                )) {

            return (double) matching
                    /
                    amounts.size();
        }


        return Math.min(

                1.0,

                (double) matching
                        /
                        amounts.size()
                        +
                        0.10

        );
    }


    private BigDecimal calculateMedianAmount(

            List<BigDecimal> sortedAmounts) {

        if (sortedAmounts == null ||
                sortedAmounts.isEmpty()) {

            return BigDecimal.ZERO;
        }


        int size =
                sortedAmounts.size();


        if (size % 2 == 1) {

            return sortedAmounts.get(

                    size / 2

            );
        }


        return sortedAmounts

                .get(
                        size / 2 - 1
                )

                .add(

                        sortedAmounts.get(
                                size / 2
                        )

                )

                .divide(

                        BigDecimal.valueOf(
                                2
                        ),

                        2,

                        RoundingMode.HALF_UP

                );
    }


// =========================================================
// INTERVAL CALCULATION
// =========================================================

    private List<Long> calculateIntervals(

            List<Transaction> transactions) {

        List<Long> intervals =
                new ArrayList<>();


        if (transactions == null ||
                transactions.size() < 2) {

            return intervals;
        }


        for (

                int i = 1;

                i < transactions.size();

                i++

        ) {

            LocalDate previousDate =

                    transactions
                            .get(i - 1)
                            .getTransactionDate();


            LocalDate currentDate =

                    transactions
                            .get(i)
                            .getTransactionDate();


            if (previousDate == null ||
                    currentDate == null) {

                continue;
            }


            long days =

                    ChronoUnit.DAYS.between(

                            previousDate,

                            currentDate

                    );


            if (days > 0) {

                intervals.add(
                        days
                );
            }
        }


        return intervals;
    }


    private long calculateAverageInterval(

            List<Long> intervals) {

        if (intervals == null ||
                intervals.isEmpty()) {

            return 0;
        }


        long total = 0;

        int count = 0;


        for (Long interval
                : intervals) {

            if (interval == null ||
                    interval <= 0) {

                continue;
            }


            total += interval;

            count++;
        }


        if (count == 0) {

            return 0;
        }


        return Math.round(

                (double) total
                        /
                        count

        );
    }


    private long calculateMedianInterval(

            List<Long> intervals) {

        if (intervals == null ||
                intervals.isEmpty()) {

            return 0;
        }


        List<Long> sorted =

                intervals.stream()

                        .filter(
                                value ->
                                        value != null &&
                                                value > 0
                        )

                        .sorted()

                        .toList();


        if (sorted.isEmpty()) {

            return 0;
        }


        int size =
                sorted.size();


        if (size % 2 == 1) {

            return sorted.get(
                    size / 2
            );
        }


        return Math.round(

                (
                        sorted.get(
                                size / 2 - 1
                        )

                                +

                                sorted.get(
                                        size / 2
                                )

                )

                        /

                        2.0

        );
    }


// =========================================================
// BILLING CYCLE
// =========================================================

    private String detectBillingCycle(
            long days) {

        if (days >= 5 &&
                days <= 9) {

            return "Weekly";
        }


        if (days >= 12 &&
                days <= 17) {

            return "Bi-Weekly";
        }


        if (days >= 25 &&
                days <= 35) {

            return "Monthly";
        }


        if (days >= 55 &&
                days <= 70) {

            return "Bi-Monthly";
        }


        if (days >= 80 &&
                days <= 100) {

            return "Quarterly";
        }


        if (days >= 170 &&
                days <= 195) {

            return "Half-Yearly";
        }


        if (days >= 335 &&
                days <= 395) {

            return "Yearly";
        }


        return null;
    }


    private long getExpectedInterval(
            String billingCycle) {

        if (billingCycle == null) {

            return 0;
        }


        return switch (
                billingCycle
                ) {

            case "Weekly" ->
                    7;

            case "Bi-Weekly" ->
                    14;

            case "Monthly" ->
                    30;

            case "Bi-Monthly" ->
                    60;

            case "Quarterly" ->
                    90;

            case "Half-Yearly" ->
                    182;

            case "Yearly" ->
                    365;

            default ->
                    0;
        };
    }


    private long getIntervalTolerance(
            String billingCycle) {

        if (billingCycle == null) {

            return 0;
        }


        return switch (
                billingCycle
                ) {

            case "Weekly" ->
                    2;

            case "Bi-Weekly" ->
                    3;

            case "Monthly" ->
                    5;

            case "Bi-Monthly" ->
                    10;

            case "Quarterly" ->
                    15;

            case "Half-Yearly" ->
                    20;

            case "Yearly" ->
                    30;

            default ->
                    0;
        };
    }


// =========================================================
// REGULARITY
// =========================================================

    private double calculateIntervalRegularityScore(

            List<Long> intervals,

            String billingCycle) {

        if (intervals == null ||
                intervals.isEmpty() ||
                billingCycle == null) {

            return 0.0;
        }


        long expected =

                getExpectedInterval(
                        billingCycle
                );


        long tolerance =

                getIntervalTolerance(
                        billingCycle
                );


        if (expected <= 0) {

            return 0.0;
        }


        int matches = 0;

        int validIntervals = 0;


        for (Long interval
                : intervals) {

            if (interval == null ||
                    interval <= 0) {

                continue;
            }


            validIntervals++;


            long difference =

                    Math.abs(

                            interval
                                    -
                                    expected

                    );


            if (difference <= tolerance) {

                matches++;

                continue;
            }


            /*
             * Missing statement/month support.
             *
             * Example:
             *
             * Monthly subscription:
             *
             * Jan 15
             * Feb 15
             * Apr 15
             *
             * 59-day gap can represent one missing
             * transaction rather than non-recurring.
             */

            for (

                    int multiplier = 2;

                    multiplier <= 3;

                    multiplier++

            ) {

                long multipliedExpected =

                        expected
                                *
                                multiplier;


                long multipliedTolerance =

                        tolerance
                                *
                                multiplier;


                if (

                        Math.abs(

                                interval
                                        -
                                        multipliedExpected

                        )

                                <=

                                multipliedTolerance

                ) {

                    matches++;

                    break;
                }
            }
        }


        if (validIntervals == 0) {

            return 0.0;
        }


        return (double) matches
                /
                validIntervals;
    }


// =========================================================
// NEXT RENEWAL
// =========================================================

    private LocalDate calculateNextRenewal(

            LocalDate lastDate,

            String cycle) {

        if (lastDate == null ||
                cycle == null) {

            return null;
        }


        return switch (
                cycle
                ) {

            case "Weekly" ->

                    lastDate.plusWeeks(
                            1
                    );


            case "Bi-Weekly" ->

                    lastDate.plusWeeks(
                            2
                    );


            case "Monthly" ->

                    lastDate.plusMonths(
                            1
                    );


            case "Bi-Monthly" ->

                    lastDate.plusMonths(
                            2
                    );


            case "Quarterly" ->

                    lastDate.plusMonths(
                            3
                    );


            case "Half-Yearly" ->

                    lastDate.plusMonths(
                            6
                    );


            case "Yearly" ->

                    lastDate.plusYears(
                            1
                    );


            default ->

                    null;
        };
    }


// =========================================================
// AVERAGE AMOUNT
// =========================================================

    private BigDecimal calculateAverageAmount(

            List<Transaction> transactions) {

        if (transactions == null ||
                transactions.isEmpty()) {

            return BigDecimal.ZERO;
        }


        BigDecimal total =
                BigDecimal.ZERO;


        int count = 0;


        for (Transaction transaction
                : transactions) {

            if (transaction == null ||
                    transaction
                            .getAmount()
                            == null) {

                continue;
            }


            total =

                    total.add(

                            transaction
                                    .getAmount()
                                    .abs()

                    );


            count++;
        }


        if (count == 0) {

            return BigDecimal.ZERO;
        }


        return total.divide(

                BigDecimal.valueOf(
                        count
                ),

                2,

                RoundingMode.HALF_UP

        );
    }


// =========================================================
// CONFIDENCE
// =========================================================

    private double calculateConfidence(

            List<Transaction> transactions,

            List<Long> intervals,

            String billingCycle,

            String merchant,

            String category,

            double amountConsistency) {

        double confidence =
                0.40;


        int occurrences =

                transactions == null

                        ? 0

                        : transactions.size();


        if (occurrences >= 2) {

            confidence += 0.10;
        }


        if (occurrences >= 3) {

            confidence += 0.08;
        }


        if (occurrences >= 4) {

            confidence += 0.05;
        }


        if (occurrences >= 6) {

            confidence += 0.04;
        }


        double regularity =

                calculateIntervalRegularityScore(

                        intervals,

                        billingCycle

                );


        confidence +=

                Math.min(

                        0.15,

                        regularity
                                *
                                0.15

                );


        confidence +=

                Math.min(

                        0.10,

                        amountConsistency
                                *
                                0.10

                );


        if (isKnownSubscriptionCategory(
                category
        )) {

            confidence += 0.08;
        }


        if (isKnownSubscriptionMerchant(
                merchant
        )) {

            confidence += 0.08;
        }


        if (isHighFalsePositiveMerchant(
                merchant
        )) {

            confidence -= 0.18;
        }


        return Math.max(

                0.0,

                Math.min(

                        confidence,

                        0.99

                )

        );
    }


    private double roundConfidence(
            double confidence) {

        return Math.round(

                confidence
                        *
                        100.0

        )

                /

                100.0;
    }


// =========================================================
// KNOWN SUBSCRIPTION MERCHANT
// =========================================================

    private boolean isKnownSubscriptionMerchant(
            String merchant) {

        if (merchant == null ||
                merchant.isBlank()) {

            return false;
        }


        String value =

                merchant
                        .toLowerCase(
                                Locale.ROOT
                        );


        return

                value.contains(
                        "netflix"
                )

                        ||

                        value.contains(
                                "spotify"
                        )

                        ||

                        value.contains(
                                "youtube"
                        )

                        ||

                        value.contains(
                                "google one"
                        )

                        ||

                        value.contains(
                                "googleone"
                        )

                        ||

                        value.contains(
                                "amazon prime"
                        )

                        ||

                        value.contains(
                                "prime video"
                        )

                        ||

                        value.contains(
                                "hotstar"
                        )

                        ||

                        value.contains(
                                "disney"
                        )

                        ||

                        value.contains(
                                "jiohotstar"
                        )

                        ||

                        value.contains(
                                "apple music"
                        )

                        ||

                        value.contains(
                                "icloud"
                        )

                        ||

                        value.contains(
                                "microsoft 365"
                        )

                        ||

                        value.contains(
                                "office 365"
                        )

                        ||

                        value.contains(
                                "adobe"
                        )

                        ||

                        value.contains(
                                "canva"
                        )

                        ||

                        value.contains(
                                "chatgpt"
                        )

                        ||

                        value.contains(
                                "openai"
                        )

                        ||

                        value.contains(
                                "claude"
                        )

                        ||

                        value.contains(
                                "github"
                        )

                        ||

                        value.contains(
                                "dropbox"
                        )

                        ||

                        value.contains(
                                "notion"
                        )

                        ||

                        value.contains(
                                "zoom"
                        );
    }


// =========================================================
// HIGH FALSE POSITIVE MERCHANTS
// =========================================================

    private boolean isHighFalsePositiveMerchant(
            String merchant) {

        if (merchant == null ||
                merchant.isBlank()) {

            return false;
        }


        String value =

                merchant
                        .trim()
                        .toLowerCase(
                                Locale.ROOT
                        );


        return switch (
                value
                ) {

            case "uber",
                 "ola",
                 "rapido",

                 "makemytrip",
                 "goibibo",
                 "booking.com",
                 "airbnb",
                 "cleartrip",
                 "ixigo",
                 "redbus",
                 "irctc",

                 "indigo",
                 "air india",
                 "akasa air",
                 "vistara",

                 "swiggy",
                 "zomato",

                 "udemy",
                 "steam" ->

                    true;


            default ->

                    false;
        };
    }


// =========================================================
// CATEGORY
// =========================================================

    private String safeCategory(
            String merchant) {

        try {

            String category =

                    merchantNormalizer
                            .detectCategory(
                                    merchant
                            );


            if (category == null ||
                    category.isBlank()) {

                return "Other";
            }


            return category;

        } catch (Exception exception) {

            return "Other";
        }
    }


    private boolean isKnownSubscriptionCategory(
            String category) {

        if (category == null ||
                category.isBlank()) {

            return false;
        }


        return switch (
                category
                ) {

            case "Entertainment",
                 "Music & Audio",
                 "Cloud Storage",
                 "Cloud & Hosting",
                 "AI Tools",
                 "Software & Productivity",
                 "Fitness & Health",
                 "Education",
                 "Gaming",
                 "Security & VPN",
                 "Internet & Telecom",
                 "News & Publications",
                 "Finance" ->

                    true;


            default ->

                    false;
        };
    }


// =========================================================
// DISPLAY NAME
// =========================================================

    private String safeDisplayName(
            String merchant) {

        try {

            String name =

                    merchantNormalizer
                            .displayName(
                                    merchant
                            );


            if (name != null &&
                    !name.isBlank()) {

                return name;
            }

        } catch (Exception ignored) {

        }


        if (merchant == null ||
                merchant.isBlank()) {

            return "Unknown Subscription";
        }


        String[] words =

                merchant
                        .trim()
                        .split(
                                "\\s+"
                        );


        StringBuilder result =

                new StringBuilder();


        for (String word
                : words) {

            if (word.isBlank()) {

                continue;
            }


            if (!result.isEmpty()) {

                result.append(
                        " "
                );
            }


            result.append(

                    Character.toUpperCase(
                            word.charAt(0)
                    )

            );


            if (word.length() > 1) {

                result.append(

                        word.substring(
                                1
                        )

                );
            }
        }


        return result.toString();
    }


// =========================================================
// CHECK OLD PLAN VALUE
// =========================================================

    private boolean isBillingCycleText(
            String value) {

        if (value == null) {

            return false;
        }


        return switch (
                value.trim()
                ) {

            case "Weekly",
                 "Bi-Weekly",
                 "Monthly",
                 "Bi-Monthly",
                 "Quarterly",
                 "Half-Yearly",
                 "Yearly" ->

                    true;


            default ->

                    false;
        };
    }


// =========================================================
// DESCRIPTION
// =========================================================

    private String buildDescription(

            String merchant,

            String category,

            int occurrences,

            BigDecimal latestAmount,

            BigDecimal averageAmount,

            long representativeInterval,

            String billingCycle,

            double confidence) {

        String merchantName =

                safeDisplayName(
                        merchant
                );


        int confidencePercentage =

                (int) Math.round(

                        confidence
                                *
                                100

                );


        return

                merchantName
                        +
                        " was automatically detected as a recurring "
                        +
                        "subscription from the uploaded bank statement. "
                        +
                        occurrences
                        +
                        " recurring payment"
                        +
                        (
                                occurrences == 1
                                        ? ""
                                        : "s"
                        )
                        +
                        " were identified. "
                        +
                        "Latest charge: ₹"
                        +
                        latestAmount
                        +
                        ". Average historical charge: ₹"
                        +
                        averageAmount
                        +
                        ". Payments occur approximately every "
                        +
                        representativeInterval
                        +
                        " days, matching a "
                        +
                        billingCycle.toLowerCase(
                                Locale.ROOT
                        )
                        +
                        " billing cycle. Category: "
                        +
                        category
                        +
                        ". Detection confidence: "
                        +
                        confidencePercentage
                        +
                        "%.";
    }


}
