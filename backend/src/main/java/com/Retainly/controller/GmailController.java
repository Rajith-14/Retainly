package com.Retainly.controller;

import com.Retainly.entity.User;
import com.Retainly.repository.UserRepository;
import com.Retainly.service.GmailService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.*;

import java.time.Instant;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;


@RestController
@RequestMapping("/api/gmail")
public class GmailController {


    private static final String
            GMAIL_STATE_KEY =
            "GMAIL_OAUTH_STATE";


    private static final String
            GMAIL_USER_ID_KEY =
            "GMAIL_OAUTH_USER_ID";


    private static final String
            GMAIL_STATE_CREATED_KEY =
            "GMAIL_OAUTH_STATE_CREATED";


    private static final long
            STATE_EXPIRATION_SECONDS =
            600;


    private final GmailService gmailService;

    private final UserRepository userRepository;


    @Value("${frontend.url:http://localhost:5173}")
    private String frontendUrl;


    // =========================================================
    // CONSTRUCTOR
    // =========================================================

    public GmailController(

            GmailService gmailService,

            UserRepository userRepository) {

        this.gmailService =
                gmailService;

        this.userRepository =
                userRepository;
    }


    // =========================================================
    // GET CURRENT USER
    // =========================================================

    private User getCurrentUser(
            Authentication authentication) {


        if (authentication == null ||

                !authentication
                        .isAuthenticated()) {

            throw new RuntimeException(

                    "User is not authenticated"

            );
        }


        String email =
                authentication
                        .getName();


        if (email == null ||
                email.isBlank()) {

            throw new RuntimeException(

                    "Authenticated user email not found"

            );
        }


        return userRepository
                .findByEmail(

                        email
                                .trim()
                                .toLowerCase()

                )

                .orElseThrow(

                        () ->

                                new RuntimeException(
                                        "User not found"
                                )

                );
    }


    // =========================================================
    // CONNECT GMAIL
    // =========================================================

    @GetMapping("/connect")
    public ResponseEntity<?>
    connectGmail(

            Authentication authentication,

            HttpServletRequest request) {


        try {


            User user =
                    getCurrentUser(
                            authentication
                    );


            // Already connected

            if (gmailService
                    .isConnected(
                            user
                    )) {


                return ResponseEntity.ok(

                        Map.of(

                                "success",
                                true,

                                "connected",
                                true,

                                "message",
                                "Gmail is already connected"

                        )

                );
            }


            // =================================================
            // GENERATE OAUTH STATE
            // =================================================

            String state =
                    UUID.randomUUID()
                            .toString();


            // =================================================
            // CREATE / GET HTTP SESSION
            // =================================================

            HttpSession session =
                    request
                            .getSession(
                                    true
                            );


            // =================================================
            // SAVE STATE
            // =================================================

            session.setAttribute(

                    GMAIL_STATE_KEY,

                    state

            );


            session.setAttribute(

                    GMAIL_USER_ID_KEY,

                    user.getId()

            );


            session.setAttribute(

                    GMAIL_STATE_CREATED_KEY,

                    Instant.now()

            );


            // =================================================
            // DEBUG
            // =================================================

            System.out.println(

                    "================================="

            );

            System.out.println(

                    "GMAIL OAUTH START"

            );

            System.out.println(

                    "SESSION ID = "
                            + session.getId()

            );

            System.out.println(

                    "USER ID = "
                            + user.getId()

            );

            System.out.println(

                    "SAVED STATE = "
                            + state

            );

            System.out.println(

                    "================================="

            );


            // =================================================
            // CREATE GOOGLE AUTHORIZATION URL
            // =================================================

            String authorizationUrl =

                    gmailService
                            .generateAuthorizationUrl(

                                    user,

                                    state

                            );


            return ResponseEntity.ok(

                    Map.of(

                            "success",
                            true,

                            "connected",
                            false,

                            "authorizationUrl",
                            authorizationUrl

                    )

            );


        } catch (Exception exception) {


            exception.printStackTrace();


            return errorResponse(

                    HttpStatus.BAD_REQUEST,

                    exception.getMessage()

            );
        }
    }


    // =========================================================
    // GOOGLE GMAIL CALLBACK
    // =========================================================

    @GetMapping("/callback")
    public ResponseEntity<?>
    gmailCallback(

            @RequestParam(
                    required = false
            )
            String code,

            @RequestParam(
                    required = false
            )
            String state,

            @RequestParam(
                    required = false
            )
            String error,

            HttpServletRequest request) {


        try {


            // =================================================
            // GOOGLE ERROR / USER DENIED
            // =================================================

            if (error != null &&
                    !error.isBlank()) {


                return redirect(

                        frontendUrl

                                + "/dashboard"

                                + "?gmail=error"

                );
            }


            // =================================================
            // VALIDATE AUTHORIZATION CODE
            // =================================================

            if (code == null ||
                    code.isBlank()) {

                throw new RuntimeException(

                        "Google authorization code is missing"

                );
            }


            // =================================================
            // VALIDATE RETURNED STATE
            // =================================================

            if (state == null ||
                    state.isBlank()) {

                throw new RuntimeException(

                        "OAuth state is missing"

                );
            }


            // =================================================
            // GET EXISTING SESSION
            // =================================================

            HttpSession session =
                    request
                            .getSession(
                                    false
                            );


            if (session == null) {

                throw new RuntimeException(

                        "OAuth session was lost. Please connect Gmail again."

                );
            }


            String savedState =

                    (String)
                            session
                                    .getAttribute(

                                            GMAIL_STATE_KEY

                                    );


            Long userId =

                    (Long)
                            session
                                    .getAttribute(

                                            GMAIL_USER_ID_KEY

                                    );


            Instant createdAt =

                    (Instant)
                            session
                                    .getAttribute(

                                            GMAIL_STATE_CREATED_KEY

                                    );


            // =================================================
            // DEBUG
            // =================================================

            System.out.println(

                    "================================="

            );

            System.out.println(

                    "GMAIL OAUTH CALLBACK"

            );

            System.out.println(

                    "SESSION ID = "
                            + session.getId()

            );

            System.out.println(

                    "SAVED STATE = "
                            + savedState

            );

            System.out.println(

                    "RETURNED STATE = "
                            + state

            );

            System.out.println(

                    "USER ID = "
                            + userId

            );

            System.out.println(

                    "================================="

            );


            // =================================================
            // CHECK STATE
            // =================================================

            if (savedState == null ||

                    !savedState
                            .equals(
                                    state
                            )) {

                clearOAuthSession(
                        session
                );


                throw new RuntimeException(

                        "OAuth state is invalid or expired"

                );
            }


            // =================================================
            // CHECK USER
            // =================================================

            if (userId == null) {

                clearOAuthSession(
                        session
                );


                throw new RuntimeException(

                        "OAuth user information is missing"

                );
            }


            // =================================================
            // CHECK 10-MINUTE EXPIRATION
            // =================================================

            if (createdAt == null ||

                    Instant.now()
                            .isAfter(

                                    createdAt
                                            .plusSeconds(

                                                    STATE_EXPIRATION_SECONDS

                                            )

                            )) {


                clearOAuthSession(
                        session
                );


                throw new RuntimeException(

                        "OAuth authorization expired. Please connect Gmail again."

                );
            }


            // =================================================
            // FIND USER
            // =================================================

            User user =

                    userRepository
                            .findById(
                                    userId
                            )

                            .orElseThrow(

                                    () ->

                                            new RuntimeException(

                                                    "User not found"

                                            )

                            );


            // =================================================
            // IMPORTANT
            //
            // GmailService no longer validates state.
            //
            // State was already validated above.
            //
            // It only exchanges code and saves tokens.
            // =================================================

            gmailService
                    .handleOAuthCallback(

                            user,

                            code

                    );


            // =================================================
            // REMOVE ONE-TIME STATE
            // =================================================

            clearOAuthSession(
                    session
            );


            // =================================================
            // REDIRECT TO DASHBOARD
            // =================================================

            return redirect(

                    frontendUrl

                            + "/dashboard"

                            + "?gmail=connected"

            );


        } catch (Exception exception) {


            exception.printStackTrace();


            String message =

                    exception.getMessage()
                            != null

                            ? exception.getMessage()

                            : "Gmail connection failed";


            return redirect(

                    frontendUrl

                            + "/dashboard"

                            + "?gmail=error&message="

                            + urlEncode(
                            message
                    )

            );
        }
    }


    // =========================================================
    // STATUS
    // =========================================================

    @GetMapping("/status")
    public ResponseEntity<?>
    getConnectionStatus(

            Authentication authentication) {


        try {


            User user =
                    getCurrentUser(
                            authentication
                    );


            boolean connected =

                    gmailService
                            .isConnected(
                                    user
                            );


            Map<String, Object> response =
                    new LinkedHashMap<>();


            response.put(
                    "success",
                    true
            );


            response.put(
                    "connected",
                    connected
            );


            response.put(

                    "message",

                    connected

                            ? "Gmail account is connected"

                            : "Gmail account is not connected"

            );


            return ResponseEntity.ok(
                    response
            );


        } catch (Exception exception) {


            return errorResponse(

                    HttpStatus.UNAUTHORIZED,

                    exception.getMessage()

            );
        }
    }


    // =========================================================
    // SCAN GMAIL
    // =========================================================

    @PostMapping("/scan")
    public ResponseEntity<?>
    scanGmail(

            Authentication authentication) {


        try {


            User user =
                    getCurrentUser(
                            authentication
                    );


            if (!gmailService
                    .isConnected(
                            user
                    )) {


                return errorResponse(

                        HttpStatus.BAD_REQUEST,

                        "Connect Gmail before scanning"

                );
            }


            int subscriptionsDetected =

                    gmailService
                            .scanSubscriptions(
                                    user
                            );


            Map<String, Object> response =
                    new LinkedHashMap<>();


            response.put(
                    "success",
                    true
            );


            response.put(
                    "connected",
                    true
            );


            response.put(

                    "subscriptionsDetected",

                    subscriptionsDetected

            );


            response.put(

                    "message",

                    subscriptionsDetected

                            + " subscription(s) detected from Gmail"

            );


            return ResponseEntity.ok(
                    response
            );


        } catch (Exception exception) {


            exception.printStackTrace();


            return errorResponse(

                    HttpStatus.INTERNAL_SERVER_ERROR,

                    exception.getMessage()

            );
        }
    }


    // =========================================================
    // DISCONNECT GMAIL
    // =========================================================

    @DeleteMapping("/disconnect")
    public ResponseEntity<?>
    disconnectGmail(

            Authentication authentication) {


        try {


            User user =
                    getCurrentUser(
                            authentication
                    );


            gmailService
                    .disconnect(
                            user
                    );


            return ResponseEntity.ok(

                    Map.of(

                            "success",
                            true,

                            "connected",
                            false,

                            "message",
                            "Gmail disconnected successfully"

                    )

            );


        } catch (Exception exception) {


            return errorResponse(

                    HttpStatus.BAD_REQUEST,

                    exception.getMessage()

            );
        }
    }


    // =========================================================
    // CLEAR GMAIL OAUTH SESSION DATA
    // =========================================================

    private void clearOAuthSession(
            HttpSession session) {


        if (session == null) {

            return;
        }


        session.removeAttribute(
                GMAIL_STATE_KEY
        );


        session.removeAttribute(
                GMAIL_USER_ID_KEY
        );


        session.removeAttribute(
                GMAIL_STATE_CREATED_KEY
        );
    }


    // =========================================================
    // REDIRECT RESPONSE
    // =========================================================

    private ResponseEntity<Void> redirect(
            String location) {


        return ResponseEntity

                .status(
                        HttpStatus.FOUND
                )

                .header(
                        "Location",
                        location
                )

                .build();
    }


    // =========================================================
    // URL ENCODE
    // =========================================================

    private String urlEncode(
            String value) {


        try {


            return java.net.URLEncoder
                    .encode(

                            value,

                            java.nio.charset.StandardCharsets.UTF_8

                    );


        } catch (Exception exception) {


            return "unknown";
        }
    }


    // =========================================================
    // ERROR RESPONSE
    // =========================================================

    private ResponseEntity<Map<String, Object>>
    errorResponse(

            HttpStatus status,

            String message) {


        Map<String, Object> response =
                new LinkedHashMap<>();


        response.put(
                "success",
                false
        );


        response.put(

                "message",

                message != null

                        ? message

                        : "Something went wrong"

        );


        return ResponseEntity

                .status(
                        status
                )

                .body(
                        response
                );
    }
}