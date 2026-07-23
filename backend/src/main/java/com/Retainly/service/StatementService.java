package com.Retainly.service;

import com.Retainly.entity.Transaction;
import com.Retainly.entity.User;
import com.Retainly.repository.TransactionRepository;
import com.Retainly.repository.UserRepository;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;

import java.math.BigDecimal;

import java.nio.charset.StandardCharsets;

import java.security.Principal;

import java.time.LocalDate;
import java.time.LocalDateTime;

import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;


@Service
public class StatementService {


    private final UserRepository
            userRepository;

    private final TransactionRepository
            transactionRepository;

    private final MerchantNormalizer
            merchantNormalizer;

    private final SubscriptionDetectionService
            detectionService;


    // =========================================================
    // CONSTRUCTOR
    // =========================================================

    public StatementService(

            UserRepository userRepository,

            TransactionRepository transactionRepository,

            MerchantNormalizer merchantNormalizer,

            SubscriptionDetectionService detectionService) {


        this.userRepository =
                userRepository;

        this.transactionRepository =
                transactionRepository;

        this.merchantNormalizer =
                merchantNormalizer;

        this.detectionService =
                detectionService;
    }


    // =========================================================
    // PROCESS CSV
    // =========================================================

    public int processCsv(

            MultipartFile file,

            Principal principal)

            throws Exception {


        System.out.println(
                "\n========== CSV STATEMENT IMPORT =========="
        );


        // =====================================================
        // AUTHENTICATION
        // =====================================================

        if (principal == null ||
                principal.getName() == null ||
                principal.getName().isBlank()) {

            throw new RuntimeException(
                    "User is not authenticated"
            );
        }


        // =====================================================
        // FILE VALIDATION
        // =====================================================

        if (file == null ||
                file.isEmpty()) {

            throw new RuntimeException(
                    "CSV file is empty"
            );
        }


        String originalFilename =
                file.getOriginalFilename();


        if (originalFilename != null &&
                !originalFilename
                        .toLowerCase(Locale.ROOT)
                        .endsWith(".csv")) {

            throw new RuntimeException(
                    "Only CSV files are supported"
            );
        }


        // =====================================================
        // CURRENT USER
        // =====================================================

        String email =

                principal
                        .getName()
                        .trim()
                        .toLowerCase(
                                Locale.ROOT
                        );


        User user =

                userRepository
                        .findByEmail(email)

                        .orElseThrow(

                                () ->

                                        new RuntimeException(
                                                "User not found"
                                        )

                        );


        System.out.println(
                "User = " + user.getEmail()
        );


        System.out.println(
                "File = " + originalFilename
        );


        List<Transaction> transactions =
                new ArrayList<>();


        int totalRows = 0;

        int skippedRows = 0;

        int creditRows = 0;


        // =====================================================
        // READ CSV
        // =====================================================

        try (

                BufferedReader reader =

                        new BufferedReader(

                                new InputStreamReader(

                                        file.getInputStream(),

                                        StandardCharsets.UTF_8

                                )

                        );


                CSVParser parser =

                        CSVFormat.DEFAULT

                                .builder()

                                .setHeader()

                                .setSkipHeaderRecord(
                                        true
                                )

                                .setIgnoreHeaderCase(
                                        true
                                )

                                .setTrim(
                                        true
                                )

                                .setIgnoreEmptyLines(
                                        true
                                )

                                .get()

                                .parse(reader)

        ) {


            Map<String, Integer> headers =

                    parser.getHeaderMap();


            if (headers == null ||
                    headers.isEmpty()) {

                throw new RuntimeException(

                        "CSV does not contain a valid header row"

                );
            }


            System.out.println(
                    "CSV headers = "
                            + headers.keySet()
            );


            // =================================================
            // CHECK DATE COLUMN
            // =================================================

            if (!hasAnyHeader(

                    headers,

                    "date",
                    "transaction date",
                    "transactiondate",
                    "txn date",
                    "txn_date",
                    "value date",
                    "valuedate",
                    "posting date",
                    "posted date",
                    "trans date"

            )) {

                throw new RuntimeException(

                        "CSV must contain a transaction date column"

                );
            }


            // =================================================
            // CHECK DESCRIPTION COLUMN
            // =================================================

            if (!hasAnyHeader(

                    headers,

                    "description",
                    "narration",
                    "merchant",
                    "particulars",
                    "transaction description",
                    "transaction details",
                    "details",
                    "remarks",
                    "memo",
                    "payee"

            )) {

                throw new RuntimeException(

                        "CSV must contain a description, narration, merchant or particulars column"

                );
            }


            // =================================================
            // CHECK AMOUNT COLUMN
            // =================================================

            boolean hasGeneralAmount =

                    hasAnyHeader(

                            headers,

                            "amount",
                            "transaction amount",
                            "transactionamount",
                            "txn amount"

                    );


            boolean hasDebitAmount =

                    hasAnyHeader(

                            headers,

                            "debit",
                            "debit amount",
                            "debitamount",
                            "withdrawal",
                            "withdrawal amount",
                            "withdrawal amt",
                            "dr amount",
                            "dr"

                    );


            if (!hasGeneralAmount &&
                    !hasDebitAmount) {

                throw new RuntimeException(

                        "CSV must contain an amount, debit or withdrawal column"

                );
            }


            // =================================================
            // PROCESS RECORDS
            // =================================================

            for (CSVRecord record : parser) {


                totalRows++;


                try {


                    // =========================================
                    // DATE
                    // =========================================

                    String dateText =

                            getOptionalValue(

                                    record,

                                    "date",
                                    "transaction date",
                                    "transactiondate",
                                    "txn date",
                                    "txn_date",
                                    "value date",
                                    "valuedate",
                                    "posting date",
                                    "posted date",
                                    "trans date"

                            );


                    // =========================================
                    // DESCRIPTION
                    // =========================================

                    String description =

                            getOptionalValue(

                                    record,

                                    "description",
                                    "narration",
                                    "merchant",
                                    "particulars",
                                    "transaction description",
                                    "transaction details",
                                    "details",
                                    "remarks",
                                    "memo",
                                    "payee"

                            );


                    // =========================================
                    // TRANSACTION TYPE
                    // =========================================

                    String type =

                            getOptionalValue(

                                    record,

                                    "type",
                                    "transaction type",
                                    "transactiontype",
                                    "txn type",
                                    "dr/cr",
                                    "dr cr",
                                    "debit/credit",
                                    "debit credit"

                            );


                    // =========================================
                    // SEPARATE DEBIT COLUMN
                    // =========================================

                    String debitAmountText =

                            getOptionalValue(

                                    record,

                                    "debit",
                                    "debit amount",
                                    "debitamount",
                                    "withdrawal",
                                    "withdrawal amount",
                                    "withdrawal amt",
                                    "dr amount",
                                    "dr"

                            );


                    // =========================================
                    // SEPARATE CREDIT COLUMN
                    // =========================================

                    String creditAmountText =

                            getOptionalValue(

                                    record,

                                    "credit",
                                    "credit amount",
                                    "creditamount",
                                    "deposit",
                                    "deposit amount",
                                    "deposit amt",
                                    "cr amount",
                                    "cr"

                            );


                    // =========================================
                    // GENERAL AMOUNT
                    // =========================================

                    String generalAmountText =

                            getOptionalValue(

                                    record,

                                    "amount",
                                    "transaction amount",
                                    "transactionamount",
                                    "txn amount"

                            );


                    // =========================================
                    // SKIP CREDIT
                    // =========================================

                    if (isCreditTransaction(type)) {

                        creditRows++;

                        continue;
                    }


                    /*
                     * When bank provides separate:
                     *
                     * Debit | Credit
                     *
                     * A populated credit column means
                     * incoming money.
                     */

                    if (isUsableAmount(
                            creditAmountText
                    )

                            &&

                            !isUsableAmount(
                                    debitAmountText
                            )) {


                        creditRows++;

                        continue;
                    }


                    // =========================================
                    // SELECT CORRECT AMOUNT
                    // =========================================

                    String amountText;


                    if (isUsableAmount(
                            debitAmountText
                    )) {

                        amountText =
                                debitAmountText;

                    } else {

                        amountText =
                                generalAmountText;
                    }


                    // =========================================
                    // REQUIRED VALUES
                    // =========================================

                    if (isBlank(
                            dateText
                    )) {

                        logSkip(

                                record,

                                "transaction date is missing"

                        );

                        skippedRows++;

                        continue;
                    }


                    if (isBlank(
                            description
                    )) {

                        logSkip(

                                record,

                                "description is missing"

                        );

                        skippedRows++;

                        continue;
                    }


                    if (isBlank(
                            amountText
                    )) {

                        logSkip(

                                record,

                                "debit amount is missing"

                        );

                        skippedRows++;

                        continue;
                    }


                    // =========================================
                    // PARSE DATE
                    // =========================================

                    LocalDate transactionDate =

                            parseDate(
                                    dateText
                            );


                    // =========================================
                    // PARSE AMOUNT
                    // =========================================

                    BigDecimal parsedAmount =

                            parseAmount(
                                    amountText
                            );


                    if (parsedAmount == null) {

                        skippedRows++;

                        continue;
                    }


                    // =========================================
                    // DETERMINE CREDIT FROM SIGN
                    // =========================================

                    /*
                     * Some exports use:
                     *
                     * -649 = debit
                     * +5000 = credit
                     *
                     * But many Indian bank CSVs use positive
                     * numbers for debit.
                     *
                     * Therefore:
                     *
                     * If explicit type says credit -> skipped above.
                     *
                     * If separate debit column exists -> debit.
                     *
                     * Otherwise amount is accepted as debit unless
                     * type explicitly identifies credit.
                     */

                    BigDecimal amount =

                            parsedAmount.abs();


                    if (amount.compareTo(
                            BigDecimal.ZERO
                    ) == 0) {

                        skippedRows++;

                        continue;
                    }


                    // =========================================
                    // NORMALIZE DESCRIPTION
                    // =========================================

                    description =
                            description.trim();


                    String normalized =

                            merchantNormalizer
                                    .normalize(
                                            description
                                    );


                    if (normalized == null ||
                            normalized.isBlank()) {

                        normalized =
                                "unknown";
                    }


                    String merchantName =

                            merchantNormalizer
                                    .displayName(
                                            normalized
                                    );


                    if (merchantName == null ||
                            merchantName.isBlank()) {

                        merchantName =
                                "Unknown";
                    }


                    // =========================================
                    // CREATE TRANSACTION
                    // =========================================

                    Transaction transaction =
                            new Transaction();


                    transaction.setUser(
                            user
                    );


                    transaction.setTransactionDate(
                            transactionDate
                    );


                    transaction.setDescription(
                            description
                    );


                    transaction.setMerchant(
                            merchantName
                    );


                    transaction.setNormalizedMerchant(
                            normalized
                    );


                    transaction.setAmount(
                            amount
                    );


                    transaction.setTransactionType(
                            "DEBIT"
                    );


                    transaction.setSource(
                            "CSV"
                    );


                    // =========================================
                    // DUPLICATE CHECK
                    // =========================================

                    if (isDuplicateInCurrentFile(

                            transactions,

                            transaction

                    )) {

                        System.out.println(

                                "Skipping duplicate row: "

                                        + transactionDate

                                        + " | "

                                        + merchantName

                                        + " | "

                                        + amount

                        );


                        skippedRows++;

                        continue;
                    }


                    transactions.add(
                            transaction
                    );


                    System.out.println(

                            "CSV transaction accepted: "

                                    + transactionDate

                                    + " | "

                                    + merchantName

                                    + " | ₹"

                                    + amount

                    );


                } catch (Exception exception) {


                    skippedRows++;


                    System.err.println(

                            "Skipping CSV row "

                                    + record.getRecordNumber()

                                    + ": "

                                    + exception.getMessage()

                    );
                }
            }
        }


        // =====================================================
        // NO VALID TRANSACTIONS
        // =====================================================

        if (transactions.isEmpty()) {

            throw new RuntimeException(

                    "No valid debit transactions were found in the CSV"

            );
        }


        // =====================================================
        // SAVE
        // =====================================================

        transactionRepository
                .saveAll(
                        transactions
                );


        System.out.println(

                "Saved transactions = "

                        + transactions.size()

        );


        // =====================================================
        // SUBSCRIPTION DETECTION
        // =====================================================

        try {


            detectionService
                    .detectSubscriptions(
                            user
                    );


            System.out.println(

                    "Subscription detection completed"

            );


        } catch (Exception exception) {


            /*
             * Transactions have already been imported.
             *
             * Subscription detection failure should be visible
             * in logs instead of silently hiding the import.
             */

            System.err.println(

                    "Subscription detection failed: "

                            + exception.getMessage()

            );


            exception.printStackTrace();


            throw exception;
        }


        // =====================================================
        // SUMMARY
        // =====================================================

        System.out.println(
                "------------------------------------------"
        );


        System.out.println(
                "Total rows read = "
                        + totalRows
        );


        System.out.println(
                "Credit rows skipped = "
                        + creditRows
        );


        System.out.println(
                "Invalid/duplicate rows skipped = "
                        + skippedRows
        );


        System.out.println(
                "Debit transactions imported = "
                        + transactions.size()
        );


        System.out.println(
                "==========================================\n"
        );


        return transactions.size();
    }


    // =========================================================
    // GET OPTIONAL VALUE
    // =========================================================

    private String getOptionalValue(

            CSVRecord record,

            String... possibleHeaders) {


        if (record == null) {

            return null;
        }


        Map<String, String> values =

                record.toMap();


        if (values == null ||
                values.isEmpty()) {

            return null;
        }


        /*
         * Normalize headers so that:
         *
         * "Transaction Date"
         * "transaction_date"
         * "TRANSACTION-DATE"
         *
         * can be compared reliably.
         */

        for (String expected :
                possibleHeaders) {


            String normalizedExpected =

                    normalizeHeader(
                            expected
                    );


            for (

                    Map.Entry<String, String>
                            entry

                    : values.entrySet()

            ) {


                String actualHeader =
                        entry.getKey();


                if (actualHeader == null) {

                    continue;
                }


                if (

                        normalizeHeader(
                                actualHeader
                        )

                                .equals(
                                        normalizedExpected
                                )

                ) {


                    String value =
                            entry.getValue();


                    if (value != null &&
                            !value.isBlank()) {

                        return value.trim();
                    }
                }
            }
        }


        return null;
    }


    // =========================================================
    // HEADER CHECK
    // =========================================================

    private boolean hasAnyHeader(

            Map<String, Integer> headers,

            String... possibleHeaders) {


        if (headers == null ||
                headers.isEmpty()) {

            return false;
        }


        for (String actualHeader :
                headers.keySet()) {


            if (actualHeader == null) {

                continue;
            }


            String normalizedActual =

                    normalizeHeader(
                            actualHeader
                    );


            for (String expected :
                    possibleHeaders) {


                if (

                        normalizedActual
                                .equals(

                                        normalizeHeader(
                                                expected
                                        )

                                )

                ) {

                    return true;
                }
            }
        }


        return false;
    }


    // =========================================================
    // NORMALIZE HEADER
    // =========================================================

    private String normalizeHeader(
            String header) {


        if (header == null) {

            return "";
        }


        /*
         * Remove UTF-8 BOM.
         */

        return header

                .replace(
                        "\uFEFF",
                        ""
                )

                .trim()

                .toLowerCase(
                        Locale.ROOT
                )

                .replaceAll(

                        "[\\s_\\-./]+",

                        ""

                );
    }


    // =========================================================
    // CREDIT DETECTION
    // =========================================================

    private boolean isCreditTransaction(
            String type) {


        if (type == null ||
                type.isBlank()) {

            return false;
        }


        String value =

                type
                        .trim()
                        .toUpperCase(
                                Locale.ROOT
                        );


        return value.equals(
                "CREDIT"
        )

                ||

                value.equals(
                        "CR"
                )

                ||

                value.equals(
                        "C"
                )

                ||

                value.contains(
                        "CREDIT"
                )

                ||

                value.equals(
                        "DEPOSIT"
                );
    }


    // =========================================================
    // USABLE AMOUNT
    // =========================================================

    private boolean isUsableAmount(
            String value) {


        if (value == null ||
                value.isBlank()) {

            return false;
        }


        String cleaned =

                value
                        .replace(
                                ",",
                                ""
                        )

                        .replace(
                                "₹",
                                ""
                        )

                        .replace(
                                "$",
                                ""
                        )

                        .replace(
                                "€",
                                ""
                        )

                        .replace(
                                "£",
                                ""
                        )

                        .replaceAll(
                                "(?i)INR|USD|EUR|GBP",
                                ""
                        )

                        .trim();


        if (cleaned.isBlank() ||
                cleaned.equals("-") ||
                cleaned.equals("--")) {

            return false;
        }


        try {


            BigDecimal amount =

                    parseAmount(
                            cleaned
                    );


            return amount != null &&

                    amount
                            .abs()
                            .compareTo(
                                    BigDecimal.ZERO
                            )

                            > 0;


        } catch (Exception ignored) {


            return false;
        }
    }


    // =========================================================
    // PARSE AMOUNT
    // =========================================================

    private BigDecimal parseAmount(
            String amountText) {


        if (amountText == null ||
                amountText.isBlank()) {

            throw new RuntimeException(
                    "Amount is empty"
            );
        }


        String cleaned =

                amountText
                        .trim();


        boolean accountingNegative =

                cleaned.startsWith("(")

                        &&

                        cleaned.endsWith(")");


        /*
         * Remove common currency text and symbols.
         */

        cleaned =

                cleaned
                        .replace(
                                ",",
                                ""
                        )

                        .replace(
                                "₹",
                                ""
                        )

                        .replace(
                                "$",
                                ""
                        )

                        .replace(
                                "€",
                                ""
                        )

                        .replace(
                                "£",
                                ""
                        )

                        .replaceAll(

                                "(?i)INR|USD|EUR|GBP|RS\\.?",

                                ""

                        )

                        .trim();


        /*
         * Remove DR / CR suffixes.
         *
         * Example:
         *
         * 649.00 DR
         */

        cleaned =

                cleaned.replaceAll(

                                "(?i)\\s*(DR|CR)$",

                                ""

                        )

                        .trim();


        if (accountingNegative) {


            cleaned =

                    cleaned
                            .replace(
                                    "(",
                                    ""
                            )

                            .replace(
                                    ")",
                                    ""
                            )

                            .trim();


            cleaned =
                    "-" + cleaned;
        }


        if (cleaned.isBlank() ||
                cleaned.equals("-")) {

            throw new RuntimeException(
                    "Amount is empty"
            );
        }


        try {


            return new BigDecimal(
                    cleaned
            );


        } catch (NumberFormatException exception) {


            throw new RuntimeException(

                    "Invalid amount: "
                            + amountText

            );
        }
    }


    // =========================================================
    // PARSE DATE
    // =========================================================

    private LocalDate parseDate(
            String dateText) {


        if (dateText == null ||
                dateText.isBlank()) {

            throw new RuntimeException(
                    "Date is empty"
            );
        }


        String value =

                dateText
                        .trim();


        // =====================================================
        // DATE ONLY FORMATS
        // =====================================================

        DateTimeFormatter[] dateFormats = {


                DateTimeFormatter
                        .ISO_LOCAL_DATE,


                formatter(
                        "dd/MM/yyyy"
                ),


                formatter(
                        "d/M/yyyy"
                ),


                formatter(
                        "dd-MM-yyyy"
                ),


                formatter(
                        "d-M-yyyy"
                ),


                formatter(
                        "dd.MM.yyyy"
                ),


                formatter(
                        "d.M.yyyy"
                ),


                formatter(
                        "MM/dd/yyyy"
                ),


                formatter(
                        "M/d/yyyy"
                ),


                formatter(
                        "dd MMM yyyy"
                ),


                formatter(
                        "d MMM yyyy"
                ),


                formatter(
                        "dd-MMM-yyyy"
                ),


                formatter(
                        "d-MMM-yyyy"
                ),


                formatter(
                        "dd MMMM yyyy"
                ),


                formatter(
                        "d MMMM yyyy"
                ),


                formatter(
                        "yyyy/MM/dd"
                ),


                formatter(
                        "yyyy.MM.dd"
                )

        };


        for (

                DateTimeFormatter dateFormatter

                : dateFormats

        ) {


            try {


                return LocalDate.parse(

                        value,

                        dateFormatter

                );


            } catch (
                    DateTimeParseException ignored
            ) {

                // Try next
            }
        }


        // =====================================================
        // DATE + TIME FORMATS
        // =====================================================

        DateTimeFormatter[] dateTimeFormats = {


                formatter(
                        "yyyy-MM-dd HH:mm:ss"
                ),


                formatter(
                        "dd/MM/yyyy HH:mm:ss"
                ),


                formatter(
                        "dd/MM/yyyy HH:mm"
                ),


                formatter(
                        "dd-MM-yyyy HH:mm:ss"
                ),


                formatter(
                        "dd-MM-yyyy HH:mm"
                ),


                formatter(
                        "dd MMM yyyy HH:mm:ss"
                ),


                formatter(
                        "dd MMM yyyy HH:mm"
                )

        };


        for (

                DateTimeFormatter dateTimeFormatter

                : dateTimeFormats

        ) {


            try {


                return LocalDateTime.parse(

                        value,

                        dateTimeFormatter

                ).toLocalDate();


            } catch (
                    DateTimeParseException ignored
            ) {

                // Try next
            }
        }


        throw new RuntimeException(

                "Unsupported date format: "
                        + dateText

        );
    }


    // =========================================================
    // FORMATTER
    // =========================================================

    private DateTimeFormatter formatter(
            String pattern) {


        return new DateTimeFormatterBuilder()

                .parseCaseInsensitive()

                .appendPattern(
                        pattern
                )

                .toFormatter(
                        Locale.ENGLISH
                );
    }


    // =========================================================
    // CURRENT FILE DUPLICATE CHECK
    // =========================================================

    private boolean isDuplicateInCurrentFile(

            List<Transaction> transactions,

            Transaction candidate) {


        if (candidate == null) {

            return false;
        }


        for (Transaction existing :
                transactions) {


            boolean sameDate =

                    existing
                            .getTransactionDate()
                            .equals(

                                    candidate
                                            .getTransactionDate()

                            );


            boolean sameMerchant =

                    safeEquals(

                            existing
                                    .getNormalizedMerchant(),

                            candidate
                                    .getNormalizedMerchant()

                    );


            boolean sameAmount =

                    existing
                            .getAmount()
                            .compareTo(

                                    candidate
                                            .getAmount()

                            )

                            == 0;


            boolean sameDescription =

                    safeEquals(

                            existing
                                    .getDescription(),

                            candidate
                                    .getDescription()

                    );


            if (sameDate &&
                    sameMerchant &&
                    sameAmount &&
                    sameDescription) {

                return true;
            }
        }


        return false;
    }


    // =========================================================
    // SAFE STRING EQUALITY
    // =========================================================

    private boolean safeEquals(

            String first,

            String second) {


        if (first == null &&
                second == null) {

            return true;
        }


        if (first == null ||
                second == null) {

            return false;
        }


        return first
                .trim()
                .equalsIgnoreCase(

                        second.trim()

                );
    }


    // =========================================================
    // BLANK
    // =========================================================

    private boolean isBlank(
            String value) {


        return value == null ||
                value.isBlank();
    }


    // =========================================================
    // LOG SKIPPED ROW
    // =========================================================

    private void logSkip(

            CSVRecord record,

            String reason) {


        System.out.println(

                "Skipping CSV row "

                        + record.getRecordNumber()

                        + ": "

                        + reason

        );
    }
}