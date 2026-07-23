package com.Retainly.service;

import com.Retainly.entity.GmailConnection;
import com.Retainly.entity.User;

import com.Retainly.repository.GmailConnectionRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;


@Service
public class GmailService {

    private final ObjectMapper objectMapper;

    // =========================================================
    // GOOGLE ENDPOINTS
    // =========================================================

    private static final String GOOGLE_AUTH_URL =
            "https://accounts.google.com/o/oauth2/v2/auth";

    private static final String GOOGLE_TOKEN_URL =
            "https://oauth2.googleapis.com/token";

    private static final String GOOGLE_REVOKE_URL =
            "https://oauth2.googleapis.com/revoke";

    private static final String GMAIL_API_URL =
            "https://gmail.googleapis.com/gmail/v1";

    private static final String GMAIL_SCOPE =
            "https://www.googleapis.com/auth/gmail.readonly";


    // =========================================================
    // DEPENDENCIES
    // =========================================================

    private final GmailConnectionRepository
            gmailConnectionRepository;

    /*
     * Subscription persistence runs in its own transaction via
     * SubscriptionPersister (REQUIRES_NEW) so that a bad save
     * cannot roll back or poison the rest of a scan. See
     * SubscriptionPersister for details.
     */
    private final SubscriptionPersister
            subscriptionPersister;

    private final MerchantNormalizer
            merchantNormalizer;

    private final RestClient
            restClient;


    // =========================================================
    // GOOGLE CONFIGURATION
    // =========================================================

    @Value("${spring.security.oauth2.client.registration.google.client-id}")
    private String googleClientId;

    @Value("${spring.security.oauth2.client.registration.google.client-secret}")
    private String googleClientSecret;

    @Value("${gmail.oauth.redirect-uri}")
    private String gmailRedirectUri;

    @Value("${frontend.url:http://localhost:5173}")
    private String frontendUrl;


    // =========================================================
    // MONEY PATTERNS
    // =========================================================

    private static final Pattern RUPEE_PATTERN =
            Pattern.compile(
                    "(?:₹|INR\\s*)\\s*" +
                            "([0-9]{1,3}(?:,[0-9]{3})*" +
                            "(?:\\.[0-9]{1,2})?" +
                            "|[0-9]+(?:\\.[0-9]{1,2})?)",
                    Pattern.CASE_INSENSITIVE
            );

    private static final Pattern DOLLAR_PATTERN =
            Pattern.compile(
                    "(?:USD\\s*|\\$)\\s*" +
                            "([0-9]{1,3}(?:,[0-9]{3})*" +
                            "(?:\\.[0-9]{1,2})?" +
                            "|[0-9]+(?:\\.[0-9]{1,2})?)",
                    Pattern.CASE_INSENSITIVE
            );


    // =========================================================
    // CONSTRUCTOR
    // =========================================================

    public GmailService(
            GmailConnectionRepository gmailConnectionRepository,
            SubscriptionPersister subscriptionPersister,
            MerchantNormalizer merchantNormalizer,
            RestClient.Builder restClientBuilder) {

        this.gmailConnectionRepository =
                gmailConnectionRepository;

        this.subscriptionPersister =
                subscriptionPersister;

        this.merchantNormalizer =
                merchantNormalizer;

        this.restClient =
                restClientBuilder.build();

        this.objectMapper =
                new ObjectMapper();
    }


    // =========================================================
    // CHECK GMAIL CONNECTION
    // =========================================================

    public boolean isConnected(User user) {

        if (user == null) {
            return false;
        }

        return gmailConnectionRepository
                .findByUser(user)
                .map(
                        connection ->
                                Boolean.TRUE.equals(
                                        connection.getConnected()
                                )
                )
                .orElse(false);
    }


    // =========================================================
    // GENERATE AUTHORIZATION URL
    // =========================================================

    public String generateAuthorizationUrl(
            User user,
            String state) {

        if (user == null ||
                user.getId() == null) {

            throw new RuntimeException(
                    "Valid authenticated user is required"
            );
        }

        if (state == null ||
                state.isBlank()) {

            throw new RuntimeException(
                    "OAuth state is required"
            );
        }

        System.out.println(
                "\n========== GENERATING GMAIL AUTH URL =========="
        );

        System.out.println(
                "USER ID = " + user.getId()
        );

        System.out.println(
                "STATE = " + state
        );

        System.out.println(
                "REDIRECT URI = " + gmailRedirectUri
        );

        return UriComponentsBuilder

                .fromUriString(
                        GOOGLE_AUTH_URL
                )

                .queryParam(
                        "client_id",
                        googleClientId
                )

                .queryParam(
                        "redirect_uri",
                        gmailRedirectUri
                )

                .queryParam(
                        "response_type",
                        "code"
                )

                .queryParam(
                        "scope",
                        GMAIL_SCOPE
                )

                .queryParam(
                        "access_type",
                        "offline"
                )

                .queryParam(
                        "include_granted_scopes",
                        "true"
                )

                .queryParam(
                        "prompt",
                        "consent"
                )

                .queryParam(
                        "state",
                        state
                )

                .build()

                .encode()

                .toUriString();
    }


    // =========================================================
    // HANDLE GOOGLE CALLBACK
    // =========================================================

    @Transactional
    public void handleOAuthCallback(
            User user,
            String code) {

        System.out.println(
                "\n========== GMAIL OAUTH CALLBACK =========="
        );

        if (user == null ||
                user.getId() == null) {

            throw new RuntimeException(
                    "Valid user is required"
            );
        }

        if (code == null ||
                code.isBlank()) {

            throw new RuntimeException(
                    "Google authorization code is missing"
            );
        }

        System.out.println(
                "USER ID = " + user.getId()
        );

        System.out.println(
                "Authorization code received = true"
        );

        GoogleTokenResponse tokenResponse =
                exchangeAuthorizationCode(
                        code
                );

        if (tokenResponse == null ||
                tokenResponse.accessToken() == null ||
                tokenResponse.accessToken().isBlank()) {

            throw new RuntimeException(
                    "Google did not return an access token"
            );
        }

        System.out.println(
                "Access token received = true"
        );

        System.out.println(
                "Refresh token received = "
                        +
                        (
                                tokenResponse.refreshToken()
                                        != null
                                        &&
                                        !tokenResponse
                                                .refreshToken()
                                                .isBlank()
                        )
        );

        GmailConnection connection =
                gmailConnectionRepository
                        .findByUser(user)
                        .orElseGet(
                                GmailConnection::new
                        );

        connection.setUser(
                user
        );

        connection.setAccessToken(
                tokenResponse.accessToken()
        );

        if (tokenResponse.refreshToken() != null &&
                !tokenResponse.refreshToken().isBlank()) {

            connection.setRefreshToken(
                    tokenResponse.refreshToken()
            );
        }

        if (connection.getRefreshToken() == null ||
                connection.getRefreshToken().isBlank()) {

            throw new RuntimeException(
                    "Google did not provide a refresh token. "
                            +
                            "Remove Retainly access from your Google Account "
                            +
                            "and connect Gmail again."
            );
        }

        long expiresIn =
                tokenResponse.expiresIn() != null
                        ? tokenResponse.expiresIn()
                        : 3600L;

        connection.setAccessTokenExpiresAt(
                Instant.now()
                        .plusSeconds(
                                Math.max(
                                        expiresIn - 60,
                                        60
                                )
                        )
        );

        connection.setScope(
                tokenResponse.scope() != null
                        ? tokenResponse.scope()
                        : GMAIL_SCOPE
        );

        connection.setConnected(
                true
        );

        if (connection.getConnectedAt() == null) {

            connection.setConnectedAt(
                    Instant.now()
            );
        }

        connection.setUpdatedAt(
                Instant.now()
        );

        gmailConnectionRepository.save(
                connection
        );

        System.out.println(
                "GMAIL CONNECTED SUCCESSFULLY"
        );

        System.out.println(
                "============================================\n"
        );
    }


    // =========================================================
    // SCAN GMAIL FOR SUBSCRIPTIONS
    // =========================================================

    @Transactional
    public int scanSubscriptions(
            User user) {

        System.out.println("\n");


        // ADD DNS TEST HERE ↓

        try {

            java.net.InetAddress[] addresses =
                    java.net.InetAddress.getAllByName(
                            "gmail.googleapis.com"
                    );

            System.out.println(
                    "\n========== JAVA DNS TEST =========="
            );

            for (java.net.InetAddress address : addresses) {

                System.out.println(
                        "Resolved Gmail API = "
                                + address.getHostAddress()
                );
            }

            System.out.println(
                    "JAVA DNS TEST SUCCESS"
            );

            System.out.println(
                    "===================================\n"
            );

        } catch (Exception e) {

            System.out.println(
                    "JAVA DNS TEST FAILED"
            );

            e.printStackTrace();
        }


        // YOUR ORIGINAL CODE STARTS HERE ↓

        System.out.println(
                "========== GMAIL SCAN START =========="
        );

        // Rest of your existing scanSubscriptions code...

        if (user == null ||
                user.getId() == null) {

            throw new RuntimeException(
                    "Valid user is required"
            );
        }

        System.out.println("\n[1] CURRENT USER");

        System.out.println(
                "User ID = "
                        + user.getId()
        );

        System.out.println(
                "User Email = "
                        + user.getEmail()
        );

        GmailConnection connection =
                gmailConnectionRepository
                        .findByUser(user)
                        .orElseThrow(
                                () ->
                                        new RuntimeException(
                                                "Gmail is not connected"
                                        )
                        );

        System.out.println("\n[2] GMAIL CONNECTION");

        System.out.println(
                "Connected = "
                        + connection.getConnected()
        );

        if (!Boolean.TRUE.equals(
                connection.getConnected()
        )) {

            throw new RuntimeException(
                    "Gmail is not connected"
            );
        }

        /*
         * IMPORTANT:
         *
         * getValidAccessToken() can now throw
         * GmailReauthRequiredException if Google reports
         * invalid_grant (refresh token expired or revoked).
         *
         * This is intentionally NOT caught here - it should
         * propagate out of this @Transactional method so the
         * whole scan aborts cleanly (there is no point
         * searching/processing emails with no valid token) and
         * the controller can return a distinct response asking
         * the user to reconnect Gmail.
         */
        String accessToken =
                getValidAccessToken(
                        connection
                );

        System.out.println("\n[3] ACCESS TOKEN");

        System.out.println(
                "Access token available = "
                        +
                        (
                                accessToken != null
                                        &&
                                        !accessToken.isBlank()
                        )
        );


        // =====================================================
        // SEARCH QUERIES
        // =====================================================

        List<String> searchQueries =
                List.of(

                        "newer_than:2y subscription",

                        "newer_than:2y renewal",

                        "newer_than:2y receipt",

                        "newer_than:2y invoice",

                        "newer_than:2y \"auto-renewing\"",

                        "newer_than:2y \"automatically charged\"",

                        "newer_than:2y \"subscription purchase\"",

                        "newer_than:2y \"manage your subscriptions\"",

                        "newer_than:2y autopay",

                        "newer_than:2y membership",

                        "newer_than:2y from:googleplay-noreply@google.com",

                        "newer_than:2y \"Google One\""
                );


        Set<String> uniqueMessageIds =
                new LinkedHashSet<>();

        System.out.println(
                "\n[4] SEARCHING GMAIL"
        );

        for (String searchQuery :
                searchQueries) {

            System.out.println(
                    "\nQUERY = "
                            + searchQuery
            );

            try {

                List<String> found =
                        searchMessageIds(
                                accessToken,
                                searchQuery
                        );

                System.out.println(
                        "RESULTS = "
                                + found.size()
                );

                uniqueMessageIds.addAll(
                        found
                );

            } catch (Exception exception) {

                System.err.println(
                        "SEARCH FAILED"
                );

                System.err.println(
                        "QUERY = "
                                + searchQuery
                );

                System.err.println(
                        "REASON = "
                                + exception.getMessage()
                );

                exception.printStackTrace();
            }
        }


        List<String> messageIds =
                new ArrayList<>(
                        uniqueMessageIds
                );

        System.out.println(
                "\n[5] SEARCH SUMMARY"
        );

        System.out.println(
                "UNIQUE CANDIDATE EMAILS = "
                        + messageIds.size()
        );


        Set<String> detectedMerchants =
                new HashSet<>();

        int detectedCount =
                0;

        int maximumMessages =
                Math.min(
                        messageIds.size(),
                        200
                );

        System.out.println(
                "EMAILS TO PROCESS = "
                        + maximumMessages
        );


        // =====================================================
        // PROCESS EMAILS
        // =====================================================

        for (
                int i = 0;
                i < maximumMessages;
                i++
        ) {

            String messageId =
                    messageIds.get(i);

            System.out.println("\n");
            System.out.println(
                    "------------------------------------------------------"
            );

            System.out.println(
                    "PROCESSING EMAIL "
                            + (i + 1)
                            + "/"
                            + maximumMessages
            );

            System.out.println(
                    "MESSAGE ID = "
                            + messageId
            );

            try {

                GmailMessageData message =
                        fetchMessage(
                                accessToken,
                                messageId
                        );

                System.out.println(
                        "SUBJECT = "
                                + message.subject()
                );

                System.out.println(
                        "FROM = "
                                + message.from()
                );

                System.out.println(
                        "EMAIL DATE = "
                                + message.emailDate()
                );

                System.out.println(
                        "\n----- EXTRACTED EMAIL TEXT -----"
                );

                System.out.println(
                        safeText(
                                message.text(),
                                5000
                        )
                );

                System.out.println(
                        "----- END EMAIL TEXT -----"
                );

                String lower =
                        safe(
                                message.text()
                        )
                                .toLowerCase(
                                        Locale.ROOT
                                );

                System.out.println(
                        "\nGOOGLE ONE DEBUG CHECK"
                );

                System.out.println(
                        "Contains google one = "
                                +
                                lower.contains(
                                        "google one"
                                )
                );

                System.out.println(
                        "Contains subscription purchase = "
                                +
                                lower.contains(
                                        "subscription purchase"
                                )
                );

                System.out.println(
                        "Contains automatically charged = "
                                +
                                lower.contains(
                                        "automatically charged"
                                )
                );

                System.out.println(
                        "Contains auto-renewing subscription = "
                                +
                                lower.contains(
                                        "auto-renewing subscription"
                                )
                );

                System.out.println(
                        "Contains unless cancelled = "
                                +
                                lower.contains(
                                        "unless cancelled"
                                )
                );

                System.out.println(
                        "Contains /month = "
                                +
                                lower.contains(
                                        "/month"
                                )
                );


                Optional<DetectedSubscription>
                        detected =
                        extractSubscription(
                                message
                        );

                if (detected.isEmpty()) {

                    System.out.println(
                            "\nRESULT = NOT DETECTED AS SUBSCRIPTION"
                    );

                    continue;
                }


                DetectedSubscription data =
                        detected.get();

                System.out.println(
                        "\nRESULT = SUBSCRIPTION DETECTED"
                );

                System.out.println(
                        "Normalized merchant = "
                                + data.normalizedMerchant()
                );

                System.out.println(
                        "Display name = "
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
                        "Currency = "
                                + data.currency()
                );

                System.out.println(
                        "Billing cycle = "
                                + data.billingCycle()
                );

                System.out.println(
                        "Category = "
                                + data.category()
                );

                System.out.println(
                        "Detected date = "
                                + data.detectedDate()
                );

                System.out.println(
                        "Next renewal = "
                                + data.nextRenewal()
                );

                System.out.println(
                        "Confidence = "
                                + data.confidence()
                );


                boolean firstOccurrence =
                        detectedMerchants.add(
                                data.normalizedMerchant()
                        );

                System.out.println(
                        "\nSAVING / UPDATING SUBSCRIPTION..."
                );

                subscriptionPersister.saveOrUpdateSubscription(
                        user,
                        data
                );

                System.out.println(
                        "SAVE COMPLETED"
                );

                if (firstOccurrence) {

                    detectedCount++;
                }

            } catch (Exception exception) {

                System.err.println(
                        "\nERROR PROCESSING EMAIL"
                );

                System.err.println(
                        "Message ID = "
                                + messageId
                );

                System.err.println(
                        "Exception type = "
                                +
                                exception
                                        .getClass()
                                        .getName()
                );

                System.err.println(
                        "Message = "
                                + exception.getMessage()
                );

                exception.printStackTrace();
            }
        }


        // =====================================================
        // UPDATE LAST SCAN
        // =====================================================

        connection.setLastScannedAt(
                Instant.now()
        );

        connection.setUpdatedAt(
                Instant.now()
        );

        gmailConnectionRepository.save(
                connection
        );


        System.out.println("\n");
        System.out.println(
                "======================================================"
        );

        System.out.println(
                "          GMAIL SUBSCRIPTION SCAN FINISHED"
        );

        System.out.println(
                "Candidate emails = "
                        + messageIds.size()
        );

        System.out.println(
                "Detected subscriptions = "
                        + detectedCount
        );

        System.out.println(
                "======================================================\n"
        );

        return detectedCount;
    }


    // =========================================================
    // DISCONNECT GMAIL
    // =========================================================

    @Transactional
    public void disconnect(
            User user) {

        GmailConnection connection =
                gmailConnectionRepository
                        .findByUser(user)
                        .orElse(null);

        if (connection == null) {

            return;
        }

        String tokenToRevoke =
                connection.getRefreshToken() != null
                        ? connection.getRefreshToken()
                        : connection.getAccessToken();

        if (tokenToRevoke != null &&
                !tokenToRevoke.isBlank()) {

            try {

                MultiValueMap<String, String> form =
                        new LinkedMultiValueMap<>();

                form.add(
                        "token",
                        tokenToRevoke
                );

                restClient
                        .post()

                        .uri(
                                GOOGLE_REVOKE_URL
                        )

                        .contentType(
                                MediaType
                                        .APPLICATION_FORM_URLENCODED
                        )

                        .body(
                                form
                        )

                        .retrieve()

                        .toBodilessEntity();

            } catch (Exception exception) {

                System.out.println(
                        "Google token revocation failed: "
                                + exception.getMessage()
                );
            }
        }

        connection.setAccessToken(
                null
        );

        connection.setRefreshToken(
                null
        );

        connection.setAccessTokenExpiresAt(
                null
        );

        connection.setConnected(
                false
        );

        connection.setUpdatedAt(
                Instant.now()
        );

        gmailConnectionRepository.save(
                connection
        );
    }


    // =========================================================
    // EXCHANGE AUTHORIZATION CODE
    // =========================================================

    @SuppressWarnings("unchecked")
    private GoogleTokenResponse exchangeAuthorizationCode(
            String code) {

        MultiValueMap<String, String> form =
                new LinkedMultiValueMap<>();

        form.add(
                "code",
                code
        );

        form.add(
                "client_id",
                googleClientId
        );

        form.add(
                "client_secret",
                googleClientSecret
        );

        form.add(
                "redirect_uri",
                gmailRedirectUri
        );

        form.add(
                "grant_type",
                "authorization_code"
        );

        Map<String, Object> response;

        try {

            response =
                    restClient
                            .post()

                            .uri(
                                    GOOGLE_TOKEN_URL
                            )

                            .contentType(
                                    MediaType
                                            .APPLICATION_FORM_URLENCODED
                            )

                            .body(
                                    form
                            )

                            .retrieve()

                            .body(
                                    Map.class
                            );

        } catch (HttpClientErrorException.BadRequest badRequest) {

            /*
             * Google returns 400 invalid_grant here when the
             * authorization code was already used, expired
             * (codes are single-use and short-lived), or the
             * redirect_uri does not exactly match what was used
             * to obtain the code. Surface a clear message so the
             * user knows to restart the "Connect Gmail" flow
             * from scratch rather than retrying the same code.
             */

            String responseBody =
                    badRequest.getResponseBodyAsString();

            System.err.println(
                    "Gmail authorization code exchange failed with 400: "
                            + responseBody
            );

            if (responseBody != null &&
                    responseBody.contains("invalid_grant")) {

                throw new GmailReauthRequiredException(
                        "This Gmail authorization link has already been used or has expired. "
                                +
                                "Please click \"Connect Gmail\" again to restart the process.",
                        badRequest
                );
            }

            throw new RuntimeException(
                    "Google rejected the authorization request: "
                            + responseBody,
                    badRequest
            );
        }

        if (response == null) {

            throw new RuntimeException(
                    "Empty response from Google token endpoint"
            );
        }

        return new GoogleTokenResponse(

                stringValue(
                        response.get(
                                "access_token"
                        )
                ),

                stringValue(
                        response.get(
                                "refresh_token"
                        )
                ),

                longValue(
                        response.get(
                                "expires_in"
                        )
                ),

                stringValue(
                        response.get(
                                "scope"
                        )
                )
        );
    }


    // =========================================================
    // GET VALID ACCESS TOKEN
    // =========================================================

    private String getValidAccessToken(
            GmailConnection connection) {

        if (
                connection.getAccessToken() != null
                        &&
                        !connection
                                .getAccessToken()
                                .isBlank()
                        &&
                        connection
                                .getAccessTokenExpiresAt()
                                != null
                        &&
                        Instant.now()
                                .isBefore(
                                        connection
                                                .getAccessTokenExpiresAt()
                                )
        ) {

            System.out.println(
                    "Using existing Gmail access token"
            );

            return connection
                    .getAccessToken();
        }

        System.out.println(
                "Access token expired. Refreshing..."
        );

        return refreshAccessToken(
                connection
        );
    }


    // =========================================================
    // REFRESH ACCESS TOKEN
    // =========================================================

    @SuppressWarnings("unchecked")
    private String refreshAccessToken(
            GmailConnection connection) {

        String refreshToken =
                connection
                        .getRefreshToken();

        if (refreshToken == null ||
                refreshToken.isBlank()) {

            throw new GmailReauthRequiredException(
                    "Gmail refresh token is missing. Please reconnect Gmail."
            );
        }

        MultiValueMap<String, String> form =
                new LinkedMultiValueMap<>();

        form.add(
                "client_id",
                googleClientId
        );

        form.add(
                "client_secret",
                googleClientSecret
        );

        form.add(
                "refresh_token",
                refreshToken
        );

        form.add(
                "grant_type",
                "refresh_token"
        );

        Map<String, Object> response;

        try {

            response =
                    restClient
                            .post()

                            .uri(
                                    GOOGLE_TOKEN_URL
                            )

                            .contentType(
                                    MediaType
                                            .APPLICATION_FORM_URLENCODED
                            )

                            .body(
                                    form
                            )

                            .retrieve()

                            .body(
                                    Map.class
                            );

        } catch (HttpClientErrorException.BadRequest badRequest) {

            /*
             * THIS IS THE FIX FOR:
             *
             *   400 Bad Request: "{
             *     "error": "invalid_grant",
             *     "error_description":
             *         "Token has been expired or revoked."
             *   }"
             *
             * Google is telling us the stored refresh token is
             * permanently dead. Retrying will never succeed -
             * the ONLY way forward is for the user to go through
             * the OAuth consent flow again.
             *
             * Common causes:
             *  - user revoked Retainly's access from their
             *    Google Account permissions page
             *  - the OAuth consent screen is still in "Testing"
             *    publishing status, so Google auto-expires
             *    refresh tokens after ~7 days
             *  - user changed their Google password / had a
             *    security event
             *  - the 50-refresh-tokens-per-client-per-user limit
             *    was exceeded and this one got silently
             *    invalidated
             *
             * We clear the dead tokens and mark the connection
             * as disconnected right here, so:
             *  - the DB stops lying about being "connected"
             *  - every subsequent call (status check, scan,
             *    another scheduled refresh) fails fast with a
             *    clear, actionable message instead of repeating
             *    this same raw 400 from Google
             *  - the frontend can detect this specific exception
             *    (via the controller) and flip its Gmail card
             *    back to "Connect Gmail" instead of showing a
             *    dead-end error banner forever.
             */

            String responseBody =
                    badRequest.getResponseBodyAsString();

            System.err.println(
                    "\n========== GMAIL TOKEN REFRESH FAILED (400) =========="
            );

            System.err.println(
                    "Response body = " + responseBody
            );

            System.err.println(
                    "========================================================\n"
            );

            if (responseBody != null &&
                    responseBody.contains("invalid_grant")) {

                connection.setConnected(false);
                connection.setAccessToken(null);
                connection.setRefreshToken(null);
                connection.setAccessTokenExpiresAt(null);
                connection.setUpdatedAt(Instant.now());

                gmailConnectionRepository.save(connection);

                System.out.println(
                        "Gmail connection marked as disconnected due to invalid_grant."
                );

                throw new GmailReauthRequiredException(
                        "Your Gmail connection has expired or was revoked. "
                                +
                                "Please reconnect Gmail to keep scanning for subscriptions.",
                        badRequest
                );
            }

            throw new RuntimeException(
                    "Unable to refresh Gmail access token: "
                            + responseBody,
                    badRequest
            );
        }

        if (response == null) {

            throw new RuntimeException(
                    "Unable to refresh Gmail access token"
            );
        }

        String accessToken =
                stringValue(
                        response.get(
                                "access_token"
                        )
                );

        if (accessToken == null ||
                accessToken.isBlank()) {

            throw new RuntimeException(
                    "Google did not return a refreshed access token"
            );
        }

        Long expiresIn =
                longValue(
                        response.get(
                                "expires_in"
                        )
                );

        connection.setAccessToken(
                accessToken
        );

        connection.setAccessTokenExpiresAt(

                Instant.now()
                        .plusSeconds(

                                Math.max(

                                        expiresIn != null
                                                ? expiresIn - 60
                                                : 3540,

                                        60
                                )
                        )
        );

        connection.setUpdatedAt(
                Instant.now()
        );

        gmailConnectionRepository.save(
                connection
        );

        System.out.println(
                "Gmail access token refreshed successfully"
        );

        return accessToken;
    }

    private void debugGmailProfile(
            String accessToken) {

        System.out.println(
                "\n========== AUTHORIZED GMAIL PROFILE =========="
        );

        if (accessToken == null ||
                accessToken.isBlank()) {

            System.out.println(
                    "Cannot load Gmail profile: access token missing"
            );

            return;
        }

        try {

            String response =
                    restClient
                            .get()

                            .uri(
                                    GMAIL_API_URL
                                            + "/users/me/profile"
                            )

                            .header(
                                    "Authorization",
                                    "Bearer " + accessToken
                            )

                            .retrieve()

                            .body(
                                    String.class
                            );

            System.out.println(
                    "RAW PROFILE RESPONSE = "
                            + response
            );

            if (response == null ||
                    response.isBlank()) {

                System.out.println(
                        "Gmail profile response is empty"
                );

                return;
            }

            JsonNode root =
                    objectMapper.readTree(
                            response
                    );

            String authorizedEmail =
                    root.path(
                                    "emailAddress"
                            )
                            .asText("");

            long messagesTotal =
                    root.path(
                                    "messagesTotal"
                            )
                            .asLong(0L);

            long threadsTotal =
                    root.path(
                                    "threadsTotal"
                            )
                            .asLong(0L);

            System.out.println(
                    "Authorized Gmail account = "
                            + authorizedEmail
            );

            System.out.println(
                    "Mailbox messagesTotal = "
                            + messagesTotal
            );

            System.out.println(
                    "Mailbox threadsTotal = "
                            + threadsTotal
            );

        } catch (Exception exception) {

            System.err.println(
                    "Unable to retrieve Gmail profile"
            );

            System.err.println(
                    "Exception type = "
                            + exception
                            .getClass()
                            .getName()
            );

            System.err.println(
                    "Reason = "
                            + exception.getMessage()
            );

            exception.printStackTrace();

        } finally {

            System.out.println(
                    "================================================"
            );
        }
    }
    // =========================================================
    // SEARCH GMAIL MESSAGE IDS
    // =========================================================

    private List<String> searchMessageIds(
            String accessToken,
            String query) {

        System.out.println(
                "\n========== GMAIL API SEARCH =========="
        );

        System.out.println(
                "Query = "
                        + query
        );

        if (accessToken == null ||
                accessToken.isBlank()) {

            throw new RuntimeException(
                    "Gmail access token is missing"
            );
        }


        try {

            String response;


            /*
             * IMPORTANT:
             *
             * If query is empty, do not send q=
             *
             * This lets us test whether Gmail can return
             * ANY messages from the authenticated mailbox.
             */

            if (query == null ||
                    query.isBlank()) {

                response =
                        restClient
                                .get()

                                .uri(
                                        uriBuilder ->

                                                uriBuilder

                                                        .scheme(
                                                                "https"
                                                        )

                                                        .host(
                                                                "gmail.googleapis.com"
                                                        )

                                                        .path(
                                                                "/gmail/v1/users/me/messages"
                                                        )

                                                        .queryParam(
                                                                "maxResults",
                                                                100
                                                        )

                                                        .build()
                                )

                                .header(
                                        "Authorization",
                                        "Bearer "
                                                + accessToken
                                )

                                .retrieve()

                                .body(
                                        String.class
                                );

            } else {

                response =
                        restClient
                                .get()

                                .uri(
                                        uriBuilder ->

                                                uriBuilder

                                                        .scheme(
                                                                "https"
                                                        )

                                                        .host(
                                                                "gmail.googleapis.com"
                                                        )

                                                        .path(
                                                                "/gmail/v1/users/me/messages"
                                                        )

                                                        .queryParam(
                                                                "q",
                                                                query
                                                        )

                                                        .queryParam(
                                                                "maxResults",
                                                                100
                                                        )

                                                        .build()
                                )

                                .header(
                                        "Authorization",
                                        "Bearer "
                                                + accessToken
                                )

                                .retrieve()

                                .body(
                                        String.class
                                );
            }


            System.out.println(
                    "RAW GMAIL RESPONSE:"
            );

            System.out.println(
                    response
            );


            if (response == null ||
                    response.isBlank()) {

                System.out.println(
                        "Gmail returned empty response"
                );

                return new ArrayList<>();
            }


            JsonNode root =
                    objectMapper
                            .readTree(
                                    response
                            );


            /*
             * Gmail returns:
             *
             * {
             *   "messages": [
             *      {
             *        "id": "...",
             *        "threadId": "..."
             *      }
             *   ],
             *   "resultSizeEstimate": 10
             * }
             *
             * When no messages match, "messages"
             * may be completely absent.
             */

            JsonNode messages =
                    root.get(
                            "messages"
                    );


            if (messages == null) {

                System.out.println(
                        "JSON does not contain 'messages'"
                );

                System.out.println(
                        "resultSizeEstimate = "
                                +
                                root.path(
                                                "resultSizeEstimate"
                                        )
                                        .asInt(0)
                );

                return new ArrayList<>();
            }


            if (!messages.isArray()) {

                System.out.println(
                        "'messages' is not an array"
                );

                return new ArrayList<>();
            }


            List<String> messageIds =
                    new ArrayList<>();


            for (JsonNode message :
                    messages) {

                String id =
                        message
                                .path(
                                        "id"
                                )
                                .asText(
                                        null
                                );


                if (id != null &&
                        !id.isBlank()) {

                    messageIds.add(
                            id
                    );
                }
            }


            System.out.println(
                    "Parsed message IDs = "
                            + messageIds.size()
            );


            return messageIds;


        } catch (Exception exception) {

            System.err.println(
                    "========== GMAIL SEARCH ERROR =========="
            );

            System.err.println(
                    "Query = "
                            + query
            );

            System.err.println(
                    "Exception type = "
                            +
                            exception
                                    .getClass()
                                    .getName()
            );

            System.err.println(
                    "Exception message = "
                            + exception.getMessage()
            );

            exception.printStackTrace();

            throw new RuntimeException(

                    "Unable to search Gmail: "
                            + exception.getMessage(),

                    exception
            );
        }
    }


    // =========================================================
    // FETCH ONE GMAIL MESSAGE
    // =========================================================

    @SuppressWarnings("unchecked")
    private GmailMessageData fetchMessage(

            String accessToken,

            String messageId) {

        String url =
                UriComponentsBuilder

                        .fromUriString(
                                GMAIL_API_URL
                                        +
                                        "/users/me/messages/"
                                        +
                                        messageId
                        )

                        .queryParam(
                                "format",
                                "full"
                        )

                        .build()

                        .encode()

                        .toUriString();

        Map<String, Object> response =
                restClient
                        .get()

                        .uri(
                                url
                        )

                        .header(
                                "Authorization",
                                "Bearer "
                                        + accessToken
                        )

                        .retrieve()

                        .body(
                                Map.class
                        );

        if (response == null) {

            throw new RuntimeException(
                    "Empty Gmail message response"
            );
        }

        String snippet =
                stringValue(
                        response.get(
                                "snippet"
                        )
                );

        Long internalDateMillis =
                longValue(
                        response.get(
                                "internalDate"
                        )
                );

        LocalDate emailDate =
                null;

        if (internalDateMillis != null) {

            emailDate =
                    Instant
                            .ofEpochMilli(
                                    internalDateMillis
                            )

                            .atZone(
                                    ZoneId
                                            .systemDefault()
                            )

                            .toLocalDate();
        }

        Map<String, Object> payload =
                response.get(
                        "payload"
                )
                        instanceof Map<?, ?>
                        ?
                        castMap(
                                response.get(
                                        "payload"
                                )
                        )
                        :
                        new LinkedHashMap<>();

        Map<String, String> headers =
                extractHeaders(
                        payload
                );

        String subject =
                headers.getOrDefault(
                        "subject",
                        ""
                );

        String from =
                headers.getOrDefault(
                        "from",
                        ""
                );

        String body =
                extractBodyText(
                        payload
                );

        String combinedText =
                String.join(
                        "\n",

                        subject,

                        from,

                        snippet != null
                                ? snippet
                                : "",

                        body != null
                                ? body
                                : ""
                );


        // =====================================================
        // FETCH DEBUG
        // =====================================================

        System.out.println(
                "\n========== FETCHED GMAIL MESSAGE =========="
        );

        System.out.println(
                "MESSAGE ID = "
                        + messageId
        );

        System.out.println(
                "SUBJECT = "
                        + subject
        );

        System.out.println(
                "FROM = "
                        + from
        );

        System.out.println(
                "DATE = "
                        + emailDate
        );

        System.out.println(
                "SNIPPET = "
                        + safeText(
                        snippet,
                        500
                )
        );

        System.out.println(
                "BODY LENGTH = "
                        +
                        (
                                body != null
                                        ? body.length()
                                        : 0
                        )
        );

        System.out.println(
                "\nBODY PREVIEW:"
        );

        System.out.println(
                safeText(
                        body,
                        5000
                )
        );

        System.out.println(
                "===========================================\n"
        );


        return new GmailMessageData(

                messageId,

                subject,

                from,

                combinedText,

                emailDate
        );
    }


    // =========================================================
    // EXTRACT HEADERS
    // =========================================================

    private Map<String, String> extractHeaders(
            Map<String, Object> payload) {

        Map<String, String> result =
                new LinkedHashMap<>();

        Object headersObject =
                payload.get(
                        "headers"
                );

        if (!(headersObject
                instanceof List<?> headers)) {

            return result;
        }

        for (Object item :
                headers) {

            if (!(item
                    instanceof Map<?, ?> header)) {

                continue;
            }

            Object name =
                    header.get(
                            "name"
                    );

            Object value =
                    header.get(
                            "value"
                    );

            if (name == null ||
                    value == null) {

                continue;
            }

            result.put(

                    name.toString()
                            .toLowerCase(
                                    Locale.ROOT
                            ),

                    value.toString()
            );
        }

        return result;
    }


    // =========================================================
    // EXTRACT EMAIL BODY
    // =========================================================

    private String extractBodyText(
            Map<String, Object> payload) {

        StringBuilder result =
                new StringBuilder();

        collectBodyText(
                payload,
                result
        );

        return result.toString();
    }


    // =========================================================
    // RECURSIVE MIME BODY EXTRACTION
    // =========================================================

    private void collectBodyText(

            Map<String, Object> part,

            StringBuilder result) {

        String mimeType =
                stringValue(
                        part.get(
                                "mimeType"
                        )
                );

        System.out.println(
                "MIME PART = "
                        + mimeType
        );

        Object bodyObject =
                part.get(
                        "body"
                );

        if (bodyObject
                instanceof Map<?, ?> body) {

            Object data =
                    body.get(
                            "data"
                    );

            if (
                    data != null
                            &&
                            mimeType != null
                            &&
                            (
                                    mimeType.equalsIgnoreCase(
                                            "text/plain"
                                    )
                                            ||
                                            mimeType.equalsIgnoreCase(
                                                    "text/html"
                                            )
                            )
            ) {

                String decoded =
                        decodeBase64Url(
                                data.toString()
                        );

                System.out.println(
                        "Decoded MIME part length = "
                                + decoded.length()
                );

                if (mimeType.equalsIgnoreCase(
                        "text/html"
                )) {

                    decoded =
                            decoded

                                    .replaceAll(
                                            "(?is)<script.*?>.*?</script>",
                                            " "
                                    )

                                    .replaceAll(
                                            "(?is)<style.*?>.*?</style>",
                                            " "
                                    )

                                    .replaceAll(
                                            "(?is)<br\\s*/?>",
                                            "\n"
                                    )

                                    .replaceAll(
                                            "(?is)</p>",
                                            "\n"
                                    )

                                    .replaceAll(
                                            "(?is)<[^>]+>",
                                            " "
                                    )

                                    .replace(
                                            "&nbsp;",
                                            " "
                                    )

                                    .replace(
                                            "&#160;",
                                            " "
                                    )

                                    .replace(
                                            "&amp;",
                                            "&"
                                    )

                                    .replace(
                                            "&quot;",
                                            "\""
                                    )

                                    .replace(
                                            "&#39;",
                                            "'"
                                    )

                                    .replace(
                                            "&lt;",
                                            "<"
                                    )

                                    .replace(
                                            "&gt;",
                                            ">"
                                    );
                }

                result.append(
                        decoded
                );

                result.append(
                        "\n"
                );
            }
        }

        Object partsObject =
                part.get(
                        "parts"
                );

        if (partsObject
                instanceof List<?> parts) {

            for (Object child :
                    parts) {

                if (child
                        instanceof Map<?, ?> childMap) {

                    collectBodyText(
                            castMap(
                                    childMap
                            ),
                            result
                    );
                }
            }
        }
    }


    // =========================================================
    // DETECT SUBSCRIPTION
    // =========================================================

    private Optional<DetectedSubscription>
    extractSubscription(
            GmailMessageData message) {

        System.out.println(
                "\n========== SUBSCRIPTION ANALYSIS =========="
        );

        if (message == null) {

            System.out.println(
                    "REJECTED: message is null"
            );

            return Optional.empty();
        }

        String subject =
                safe(
                        message.subject()
                );

        String from =
                safe(
                        message.from()
                );

        String originalText =
                safe(
                        message.text()
                );

        String text =
                (
                        subject
                                + "\n"
                                + from
                                + "\n"
                                + originalText
                )
                        .toLowerCase(
                                Locale.ROOT
                        );


        // =====================================================
        // EXACT SIGNAL DEBUGGING
        // =====================================================

        boolean subscriptionPurchase =
                text.contains(
                        "subscription purchase"
                );

        boolean automaticallyCharged =
                text.contains(
                        "automatically charged"
                );

        boolean autoRenewing =
                text.contains(
                        "auto-renewing subscription"
                )
                        ||
                        text.contains(
                                "auto renewing subscription"
                        );

        boolean unlessCancelled =
                text.contains(
                        "unless cancelled"
                )
                        ||
                        text.contains(
                                "unless canceled"
                        );

        boolean manageSubscriptions =
                text.contains(
                        "manage your subscriptions"
                );

        boolean googleOne =
                text.contains(
                        "google one"
                );

        System.out.println(
                "Subject = "
                        + subject
        );

        System.out.println(
                "From = "
                        + from
        );

        System.out.println(
                "\nSIGNAL CHECK"
        );

        System.out.println(
                "subscription purchase = "
                        + subscriptionPurchase
        );

        System.out.println(
                "automatically charged = "
                        + automaticallyCharged
        );

        System.out.println(
                "auto-renewing subscription = "
                        + autoRenewing
        );

        System.out.println(
                "unless cancelled = "
                        + unlessCancelled
        );

        System.out.println(
                "manage subscriptions = "
                        + manageSubscriptions
        );

        System.out.println(
                "google one = "
                        + googleOne
        );


        boolean strongSubscriptionEvidence =
                subscriptionPurchase

                        ||

                        automaticallyCharged

                        ||

                        autoRenewing

                        ||

                        unlessCancelled

                        ||

                        manageSubscriptions

                        ||

                        containsAny(

                                text,

                                "automatically renew",

                                "will automatically renew",

                                "recurring subscription",

                                "recurring payment",

                                "subscription renewed",

                                "subscription renewal",

                                "your subscription",

                                "membership renewal",

                                "monthly subscription",

                                "annual subscription",

                                "yearly subscription"
                        );


        boolean billingEvidence =
                containsAny(

                        text,

                        "subscription",

                        "renewal",

                        "renewed",

                        "membership",

                        "recurring",

                        "auto-renew",

                        "auto renew",

                        "autopay",

                        "invoice",

                        "receipt",

                        "billed",

                        "billing",

                        "payment received",

                        "charged"
                );


        System.out.println(
                "\nStrong subscription evidence = "
                        + strongSubscriptionEvidence
        );

        System.out.println(
                "General billing evidence = "
                        + billingEvidence
        );


        if (!strongSubscriptionEvidence &&
                !billingEvidence) {

            System.out.println(
                    "REJECTED: no subscription evidence"
            );

            return Optional.empty();
        }


        // =====================================================
        // MERCHANT
        // =====================================================

        String merchantInput =
                subject
                        + " "
                        + from
                        + " "
                        + originalText;


        String normalizedMerchant =
                merchantNormalizer
                        .normalize(
                                merchantInput
                        );


        /*
         * Explicit Google One correction.
         *
         * Google Play is the billing platform.
         * Google One is the actual subscription.
         */
        if (googleOne) {

            normalizedMerchant =
                    "google one";
        }


        System.out.println(
                "\nMERCHANT DETECTION"
        );

        System.out.println(
                "Normalized merchant = "
                        + normalizedMerchant
        );

        System.out.println(
                "Display name = "
                        +
                        merchantNormalizer
                                .displayName(
                                        normalizedMerchant
                                )
        );


        if (
                normalizedMerchant == null
                        ||
                        normalizedMerchant.isBlank()
                        ||
                        normalizedMerchant.equalsIgnoreCase(
                                "unknown"
                        )
        ) {

            System.out.println(
                    "REJECTED: merchant unknown"
            );

            return Optional.empty();
        }


        // =====================================================
        // MONEY
        // =====================================================

        Optional<MoneyAmount> money =
                extractCurrentSubscriptionMoney(
                        originalText
                );

        BigDecimal amount =
                money
                        .map(
                                MoneyAmount::amount
                        )
                        .orElse(null);

        String currency =
                money
                        .map(
                                MoneyAmount::currency
                        )
                        .orElse(null);


        System.out.println(
                "\nMONEY DETECTION"
        );

        System.out.println(
                "Money found = "
                        + money.isPresent()
        );

        System.out.println(
                "Amount = "
                        + amount
        );

        System.out.println(
                "Currency = "
                        + currency
        );


        /*
         * HARD REQUIREMENT:
         *
         * Do not extract/save a subscription if we could not
         * find any price in the email. A subscription entry
         * with an unknown amount isn't useful to show the
         * user (they came here to see what they're being
         * charged), and it previously caused a NullPointerException
         * in AnalyticsController's totals.merge() before that
         * was patched to defensively treat null as zero.
         *
         * Rather than saving a priceless row and hiding it
         * later, reject the detection outright here so it is
         * never written to the database in the first place.
         *
         * Examples this filters out:
         *  - "Welcome back to Google One" informational emails
         *    that mention storage usage but not price
         *  - plain renewal reminders with no amount stated
         */

        if (amount == null) {

            System.out.println(
                    "REJECTED: no amount found in this email - not saving a priceless subscription"
            );

            return Optional.empty();
        }


        // =====================================================
        // BILLING CYCLE
        // =====================================================

        String billingCycle =
                detectBillingCycleFromText(
                        text
                );

        System.out.println(
                "\nBILLING CYCLE = "
                        + billingCycle
        );


        // =====================================================
        // PLAN
        // =====================================================

        String plan =
                extractPlan(
                        normalizedMerchant,
                        originalText
                );

        System.out.println(
                "PLAN = "
                        + plan
        );


        // =====================================================
        // CATEGORY
        // =====================================================

        String category =
                merchantNormalizer
                        .detectCategory(
                                normalizedMerchant
                        );

        /*
         * Explicit category fallback for Google One.
         */
        if (googleOne &&
                (
                        category == null
                                ||
                                category.isBlank()
                                ||
                                "Other"
                                        .equalsIgnoreCase(
                                                category
                                        )
                )
        ) {

            category =
                    "Cloud Storage";
        }

        if (category == null ||
                category.isBlank()) {

            category =
                    "Other";
        }

        System.out.println(
                "CATEGORY = "
                        + category
        );


        // =====================================================
        // DATE
        // =====================================================

        LocalDate detectedDate =
                message.emailDate() != null
                        ? message.emailDate()
                        : LocalDate.now();


        // =====================================================
        // EXPLICIT RENEWAL DATE
        // =====================================================

        LocalDate explicitRenewalDate =
                extractExplicitRenewalDate(
                        originalText
                );

        LocalDate nextRenewal =
                explicitRenewalDate;

        if (
                nextRenewal == null
                        &&
                        billingCycle != null
        ) {

            nextRenewal =
                    calculateNextRenewal(
                            detectedDate,
                            billingCycle
                    );
        }

        System.out.println(
                "DETECTED DATE = "
                        + detectedDate
        );

        System.out.println(
                "NEXT RENEWAL = "
                        + nextRenewal
        );


        // =====================================================
        // FUTURE PRICE DEBUG
        // =====================================================

        FuturePriceChange futurePrice =
                extractFuturePriceChange(
                        originalText
                );

        if (futurePrice != null) {

            System.out.println(
                    "\nFUTURE PRICE CHANGE DETECTED"
            );

            System.out.println(
                    "Future amount = "
                            + futurePrice.amount()
            );

            System.out.println(
                    "Future currency = "
                            + futurePrice.currency()
            );

            System.out.println(
                    "Starts on = "
                            + futurePrice.startsOn()
            );
        }


        // =====================================================
        // CONFIDENCE
        // =====================================================

        double confidence =
                0.50;

        if (strongSubscriptionEvidence) {

            confidence +=
                    0.25;
        }

        if (billingCycle != null) {

            confidence +=
                    0.08;
        }

        if (amount != null) {

            confidence +=
                    0.07;
        }

        if (plan != null) {

            confidence +=
                    0.03;
        }

        if (isKnownSubscriptionMerchant(
                normalizedMerchant
        )) {

            confidence +=
                    0.07;
        }

        confidence =
                Math.min(
                        confidence,
                        0.98
                );

        System.out.println(
                "CONFIDENCE = "
                        + confidence
        );


        if (
                !strongSubscriptionEvidence
                        &&
                        confidence < 0.65
        ) {

            System.out.println(
                    "REJECTED: weak generic billing email"
            );

            return Optional.empty();
        }


        String description =
                buildGmailDescription(

                        normalizedMerchant,

                        plan,

                        amount,

                        currency,

                        billingCycle,

                        subject
                );


        if (futurePrice != null) {

            description +=
                    " Future recurring amount: "
                            +
                            (
                                    futurePrice.currency()
                                            != null
                                            ?
                                            futurePrice.currency()
                                            + " "
                                            :
                                            ""
                            )
                            +
                            futurePrice
                                    .amount()
                                    .stripTrailingZeros()
                                    .toPlainString()
                            +
                            " starting "
                            +
                            futurePrice.startsOn()
                            +
                            ".";
        }


        System.out.println(
                "\nGMAIL SUBSCRIPTION DETECTED"
        );

        System.out.println(
                "Merchant = "
                        + normalizedMerchant
        );

        System.out.println(
                "Plan = "
                        + plan
        );

        System.out.println(
                "Amount = "
                        + amount
        );

        System.out.println(
                "Currency = "
                        + currency
        );

        System.out.println(
                "Billing cycle = "
                        + billingCycle
        );

        System.out.println(
                "Renewal = "
                        + nextRenewal
        );

        System.out.println(
                "==========================================="
        );


        return Optional.of(

                new DetectedSubscription(

                        normalizedMerchant,

                        merchantNormalizer
                                .displayName(
                                        normalizedMerchant
                                ),

                        plan,

                        amount,

                        currency,

                        billingCycle,

                        category,

                        detectedDate,

                        nextRenewal,

                        confidence,

                        description
                )
        );
    }


    // =========================================================
    // EXTRACT CURRENT RECURRING MONEY
    // =========================================================

    private Optional<MoneyAmount>
    extractCurrentSubscriptionMoney(
            String text) {

        if (text == null ||
                text.isBlank()) {

            return Optional.empty();
        }


        /*
         * Handles:
         *
         * ₹15.00/month
         * ₹649 / month
         * INR 130/month
         * ₹1,499/year
         */

        Pattern recurringInr =
                Pattern.compile(

                        "(?:₹|INR\\s*)\\s*"
                                +
                                "([0-9,]+(?:\\.[0-9]{1,2})?)"
                                +
                                "\\s*/\\s*"
                                +
                                "(?:month|year|week)",

                        Pattern.CASE_INSENSITIVE
                );


        Matcher matcher =
                recurringInr.matcher(
                        text
                );


        if (matcher.find()) {

            BigDecimal amount =
                    parseAmount(
                            matcher.group(1)
                    );

            if (amount != null) {

                System.out.println(
                        "Recurring INR amount matched = "
                                + matcher.group()
                );

                return Optional.of(

                        new MoneyAmount(
                                amount,
                                "INR"
                        )
                );
            }
        }


        Pattern recurringUsd =
                Pattern.compile(

                        "(?:USD\\s*|\\$)\\s*"
                                +
                                "([0-9,]+(?:\\.[0-9]{1,2})?)"
                                +
                                "\\s*/\\s*"
                                +
                                "(?:month|year|week)",

                        Pattern.CASE_INSENSITIVE
                );


        matcher =
                recurringUsd.matcher(
                        text
                );


        if (matcher.find()) {

            BigDecimal amount =
                    parseAmount(
                            matcher.group(1)
                    );

            if (amount != null) {

                return Optional.of(

                        new MoneyAmount(
                                amount,
                                "USD"
                        )
                );
            }
        }


        System.out.println(
                "No recurring amount pattern matched. Trying general money extraction."
        );


        return extractMoney(
                text
        );
    }


    // =========================================================
    // GENERAL MONEY EXTRACTION
    // =========================================================

    private Optional<MoneyAmount> extractMoney(
            String text) {

        if (text == null ||
                text.isBlank()) {

            return Optional.empty();
        }

        Matcher rupeeMatcher =
                RUPEE_PATTERN.matcher(
                        text
                );

        if (rupeeMatcher.find()) {

            BigDecimal amount =
                    parseAmount(
                            rupeeMatcher.group(1)
                    );

            if (amount != null) {

                return Optional.of(

                        new MoneyAmount(
                                amount,
                                "INR"
                        )
                );
            }
        }

        Matcher dollarMatcher =
                DOLLAR_PATTERN.matcher(
                        text
                );

        if (dollarMatcher.find()) {

            BigDecimal amount =
                    parseAmount(
                            dollarMatcher.group(1)
                    );

            if (amount != null) {

                return Optional.of(

                        new MoneyAmount(
                                amount,
                                "USD"
                        )
                );
            }
        }

        return Optional.empty();
    }


    // =========================================================
    // PARSE AMOUNT
    // =========================================================

    private BigDecimal parseAmount(
            String value) {

        if (value == null ||
                value.isBlank()) {

            return null;
        }

        try {

            return new BigDecimal(

                    value
                            .replace(
                                    ",",
                                    ""
                            )

                            .trim()
            );

        } catch (Exception exception) {

            System.err.println(
                    "Could not parse amount: "
                            + value
            );

            return null;
        }
    }


    // =========================================================
    // BILLING CYCLE
    // =========================================================

    private String detectBillingCycleFromText(
            String text) {

        if (text == null) {

            return null;
        }

        String lower =
                text.toLowerCase(
                        Locale.ROOT
                );


        if (containsAny(

                lower,

                "weekly",

                "per week",

                "every week",

                "/week"
        )) {

            return "Weekly";
        }


        if (containsAny(

                lower,

                "monthly",

                "per month",

                "every month",

                "/month"
        )) {

            return "Monthly";
        }


        if (containsAny(

                lower,

                "quarterly",

                "every 3 months",

                "every three months"
        )) {

            return "Quarterly";
        }


        if (containsAny(

                lower,

                "half-yearly",

                "half yearly",

                "every 6 months",

                "every six months"
        )) {

            return "Half-Yearly";
        }


        if (containsAny(

                lower,

                "yearly",

                "annually",

                "annual",

                "per year",

                "/year"
        )) {

            return "Yearly";
        }


        return null;
    }


    // =========================================================
    // PLAN EXTRACTION
    // =========================================================

    private String extractPlan(

            String normalizedMerchant,

            String text) {

        if (text == null ||
                text.isBlank()) {

            return null;
        }

        String cleaned =
                text

                        .replaceAll(
                                "(?is)<[^>]+>",
                                " "
                        )

                        .replaceAll(
                                "\\s+",
                                " "
                        )

                        .trim();


        /*
         * Google One:
         *
         * 30 GB (Google One)
         * 100 GB (Google One)
         * 2 TB (Google One)
         */

        Pattern googleOnePattern =
                Pattern.compile(

                        "\\b(\\d+(?:\\.\\d+)?)\\s*(GB|TB)"
                                +
                                "\\s*\\(\\s*Google\\s+One\\s*\\)",

                        Pattern.CASE_INSENSITIVE
                );


        Matcher googleOneMatcher =
                googleOnePattern.matcher(
                        cleaned
                );


        if (googleOneMatcher.find()) {

            String plan =
                    googleOneMatcher.group(1)
                            +
                            " "
                            +
                            googleOneMatcher
                                    .group(2)
                                    .toUpperCase(
                                            Locale.ROOT
                                    );

            System.out.println(
                    "Google One plan matched = "
                            + plan
            );

            return plan;
        }


        Matcher storage =
                Pattern.compile(

                                "\\b(\\d+(?:\\.\\d+)?)\\s*(GB|TB)\\b",

                                Pattern.CASE_INSENSITIVE

                        )
                        .matcher(
                                cleaned
                        );


        if (storage.find()) {

            return storage.group(1)
                    +
                    " "
                    +
                    storage
                            .group(2)
                            .toUpperCase(
                                    Locale.ROOT
                            );
        }


        for (String plan :
                List.of(

                        "Premium",

                        "Standard",

                        "Basic",

                        "Family",

                        "Individual",

                        "Student",

                        "Mobile",

                        "Plus",

                        "Pro",

                        "Starter",

                        "Enterprise"

                )) {

            if (
                    Pattern.compile(

                                    "\\b"
                                            +
                                            Pattern.quote(
                                                    plan
                                            )
                                            +
                                            "\\b",

                                    Pattern.CASE_INSENSITIVE

                            )

                            .matcher(
                                    cleaned
                            )

                            .find()
            ) {

                return plan;
            }
        }

        return null;
    }


    // =========================================================
    // EXPLICIT RENEWAL DATE
    // =========================================================

    private LocalDate extractExplicitRenewalDate(
            String text) {

        if (text == null ||
                text.isBlank()) {

            return null;
        }

        String compact =
                text.replaceAll(
                        "\\s+",
                        " "
                );

        Pattern pattern =
                Pattern.compile(

                        "(?i)"
                                +
                                "(?:"
                                +
                                "renews?\\s+on"
                                +
                                "|renewal\\s+date"
                                +
                                "|next\\s+billing\\s+date"
                                +
                                "|next\\s+payment\\s+date"
                                +
                                ")"
                                +
                                "\\s*[:\\-]?\\s*"
                                +
                                "("
                                +
                                "\\d{4}-\\d{1,2}-\\d{1,2}"
                                +
                                "|\\d{1,2}[/-]\\d{1,2}[/-]\\d{4}"
                                +
                                "|\\d{1,2}\\s+[A-Za-z]{3,9}\\s+\\d{4}"
                                +
                                ")"
                );

        Matcher matcher =
                pattern.matcher(
                        compact
                );

        if (!matcher.find()) {

            return null;
        }

        return parseFlexibleDate(
                matcher.group(1)
        );
    }


    // =========================================================
    // FUTURE PRICE CHANGE
    // =========================================================

    private FuturePriceChange extractFuturePriceChange(
            String text) {

        if (text == null ||
                text.isBlank()) {

            return null;
        }

        String compact =
                text.replaceAll(
                        "\\s+",
                        " "
                );


        /*
         * Matches:
         *
         * then ₹59.00/month starting on 16 Oct 2026
         *
         * then INR 59/month starting 16 Oct 2026
         */

        Pattern pattern =
                Pattern.compile(

                        "(?i)"
                                +
                                "(?:then\\s+)?"
                                +
                                "(?:₹|INR\\s*)\\s*"
                                +
                                "([0-9,]+(?:\\.[0-9]{1,2})?)"
                                +
                                "\\s*/\\s*"
                                +
                                "(month|year|week)"
                                +
                                "\\s+"
                                +
                                "(?:starting\\s+(?:on\\s+)?)"
                                +
                                "("
                                +
                                "\\d{4}-\\d{1,2}-\\d{1,2}"
                                +
                                "|\\d{1,2}[/-]\\d{1,2}[/-]\\d{4}"
                                +
                                "|\\d{1,2}\\s+[A-Za-z]{3,9}\\s+\\d{4}"
                                +
                                ")"
                );


        Matcher matcher =
                pattern.matcher(
                        compact
                );


        /*
         * There may be multiple recurring amounts.
         *
         * Example:
         *
         * ₹15/month for 3 months,
         * then ₹59/month starting 16 Oct 2026.
         *
         * We specifically prefer a match containing
         * "starting".
         */

        if (matcher.find()) {

            BigDecimal amount =
                    parseAmount(
                            matcher.group(1)
                    );

            LocalDate startsOn =
                    parseFlexibleDate(
                            matcher.group(3)
                    );

            if (amount != null &&
                    startsOn != null) {

                return new FuturePriceChange(
                        amount,
                        "INR",
                        startsOn
                );
            }
        }

        return null;
    }


    // =========================================================
    // FLEXIBLE DATE PARSER
    // =========================================================

    private LocalDate parseFlexibleDate(
            String value) {

        if (value == null ||
                value.isBlank()) {

            return null;
        }

        String cleaned =
                value.trim();

        List<DateTimeFormatter> formatters =
                List.of(

                        DateTimeFormatter
                                .ISO_LOCAL_DATE,

                        DateTimeFormatter
                                .ofPattern(
                                        "d/M/uuuu"
                                ),

                        DateTimeFormatter
                                .ofPattern(
                                        "d-M-uuuu"
                                ),

                        DateTimeFormatter
                                .ofPattern(
                                        "d MMM uuuu",
                                        Locale.ENGLISH
                                ),

                        DateTimeFormatter
                                .ofPattern(
                                        "d MMMM uuuu",
                                        Locale.ENGLISH
                                )
                );

        for (DateTimeFormatter formatter :
                formatters) {

            try {

                return LocalDate.parse(
                        cleaned,
                        formatter
                );

            } catch (
                    DateTimeParseException ignored
            ) {
            }
        }

        System.out.println(
                "Could not parse date = "
                        + cleaned
        );

        return null;
    }


    // =========================================================
    // NEXT RENEWAL
    // =========================================================

    private LocalDate calculateNextRenewal(

            LocalDate date,

            String billingCycle) {

        if (date == null ||
                billingCycle == null) {

            return null;
        }

        return switch (
                billingCycle
                ) {

            case "Weekly" ->
                    date.plusWeeks(
                            1
                    );

            case "Monthly" ->
                    date.plusMonths(
                            1
                    );

            case "Bi-Monthly" ->
                    date.plusMonths(
                            2
                    );

            case "Quarterly" ->
                    date.plusMonths(
                            3
                    );

            case "Half-Yearly" ->
                    date.plusMonths(
                            6
                    );

            case "Yearly" ->
                    date.plusYears(
                            1
                    );

            default ->
                    null;
        };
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

        if (
                merchant.equalsIgnoreCase(
                        "google one"
                )
        ) {

            return true;
        }

        String category =
                merchantNormalizer
                        .detectCategory(
                                merchant
                        );

        return category != null
                &&
                !category.isBlank()
                &&
                !"Other"
                        .equalsIgnoreCase(
                                category
                        )
                &&
                !"Travel & Transport"
                        .equalsIgnoreCase(
                                category
                        );
    }


    // =========================================================
    // BUILD DESCRIPTION
    // =========================================================

    private String buildGmailDescription(

            String normalizedMerchant,

            String plan,

            BigDecimal amount,

            String currency,

            String billingCycle,

            String subject) {

        StringBuilder result =
                new StringBuilder(

                        "Detected from a Gmail billing or subscription email."

                );

        String merchantName =
                merchantNormalizer
                        .displayName(
                                normalizedMerchant
                        );

        if (
                merchantName != null
                        &&
                        !merchantName.isBlank()
        ) {

            result.append(
                            " Merchant: "
                    )
                    .append(
                            merchantName
                    )
                    .append(
                            "."
                    );
        }

        if (
                plan != null
                        &&
                        !plan.isBlank()
        ) {

            result.append(
                            " Plan: "
                    )
                    .append(
                            plan
                    )
                    .append(
                            "."
                    );
        }

        if (amount != null) {

            result.append(
                    " Current recurring amount: "
            );

            if (
                    currency != null
                            &&
                            !currency.isBlank()
            ) {

                result.append(
                                currency
                        )
                        .append(
                                " "
                        );
            }

            result.append(
                            amount
                                    .stripTrailingZeros()
                                    .toPlainString()
                    )
                    .append(
                            "."
                    );
        }

        if (
                billingCycle != null
                        &&
                        !billingCycle.isBlank()
        ) {

            result.append(
                            " Billing cycle: "
                    )
                    .append(
                            billingCycle
                    )
                    .append(
                            "."
                    );
        }

        String safeSubject =
                safeText(
                        subject,
                        200
                );

        if (!safeSubject.isBlank()) {

            result.append(
                            " Source email subject: "
                    )
                    .append(
                            safeSubject
                    )
                    .append(
                            "."
                    );
        }

        return result.toString();
    }


    // =========================================================
    // BASE64URL DECODING
    // =========================================================

    private String decodeBase64Url(
            String encoded) {

        if (encoded == null ||
                encoded.isBlank()) {

            return "";
        }

        try {

            byte[] decoded =
                    Base64
                            .getUrlDecoder()
                            .decode(
                                    encoded
                            );

            return new String(
                    decoded,
                    StandardCharsets.UTF_8
            );

        } catch (Exception firstException) {

            /*
             * Fallback in case padding is unusual.
             */

            try {

                String padded =
                        encoded;

                int remainder =
                        padded.length()
                                % 4;

                if (remainder != 0) {

                    padded +=
                            "=".repeat(
                                    4 - remainder
                            );
                }

                byte[] decoded =
                        Base64
                                .getUrlDecoder()
                                .decode(
                                        padded
                                );

                return new String(
                        decoded,
                        StandardCharsets.UTF_8
                );

            } catch (Exception secondException) {

                System.err.println(
                        "Base64 Gmail body decode failed: "
                                + secondException.getMessage()
                );

                return "";
            }
        }
    }


    // =========================================================
    // HELPERS
    // =========================================================

    private boolean containsAny(

            String text,

            String... values) {

        if (text == null) {

            return false;
        }

        for (String value :
                values) {

            if (
                    value != null
                            &&
                            text.contains(
                                    value
                                            .toLowerCase(
                                                    Locale.ROOT
                                            )
                            )
            ) {

                return true;
            }
        }

        return false;
    }


    private String stringValue(
            Object value) {

        return value != null
                ? value.toString()
                : null;
    }


    private Long longValue(
            Object value) {

        if (value == null) {

            return null;
        }

        if (value
                instanceof Number number) {

            return number.longValue();
        }

        try {

            return Long.parseLong(
                    value.toString()
            );

        } catch (Exception exception) {

            return null;
        }
    }


    @SuppressWarnings("unchecked")
    private Map<String, Object> castMap(
            Object object) {

        Map<String, Object> result =
                new LinkedHashMap<>();

        if (!(object
                instanceof Map<?, ?> map)) {

            return result;
        }

        for (
                Map.Entry<?, ?> entry :
                map.entrySet()
        ) {

            if (entry.getKey() != null) {

                result.put(
                        entry.getKey()
                                .toString(),

                        entry.getValue()
                );
            }
        }

        return result;
    }


    private String safeText(

            String value,

            int maximumLength) {

        if (value == null) {

            return "";
        }

        String cleaned =
                value
                        .replaceAll(
                                "\\s+",
                                " "
                        )

                        .trim();

        if (cleaned.length()
                <= maximumLength) {

            return cleaned;
        }

        return cleaned.substring(
                0,
                maximumLength
        );
    }


    private String safe(
            String value) {

        return value == null
                ? ""
                : value;
    }


    // =========================================================
    // INTERNAL RECORDS
    // =========================================================

    private record GoogleTokenResponse(

            String accessToken,

            String refreshToken,

            Long expiresIn,

            String scope

    ) {
    }


    private record GmailMessageData(

            String messageId,

            String subject,

            String from,

            String text,

            LocalDate emailDate

    ) {
    }


    private record MoneyAmount(

            BigDecimal amount,

            String currency

    ) {
    }


    private record FuturePriceChange(

            BigDecimal amount,

            String currency,

            LocalDate startsOn

    ) {
    }


    /*
     * NOTE ON VISIBILITY:
     *
     * Package-private (no modifier), NOT private, because
     * SubscriptionPersister (same package) needs this type as
     * a parameter. Nested records are implicitly static.
     */
    record DetectedSubscription(

            String normalizedMerchant,

            String displayName,

            String plan,

            BigDecimal amount,

            String currency,

            String billingCycle,

            String category,

            LocalDate detectedDate,

            LocalDate nextRenewal,

            double confidence,

            String description

    ) {
    }
}