package com.Retainly.controller;

import com.Retainly.entity.User;

import com.Retainly.repository.AlertRepository;
import com.Retainly.repository.GmailConnectionRepository;
import com.Retainly.repository.SubscriptionRepository;
import com.Retainly.repository.TransactionRepository;
import com.Retainly.repository.UserRepository;

import com.Retainly.service.GmailService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final UserRepository userRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final AlertRepository alertRepository;
    private final GmailConnectionRepository gmailConnectionRepository;
    private final TransactionRepository transactionRepository;
    private final GmailService gmailService;
    private final PasswordEncoder passwordEncoder;


    public ProfileController(
            UserRepository userRepository,
            SubscriptionRepository subscriptionRepository,
            AlertRepository alertRepository,
            GmailConnectionRepository gmailConnectionRepository,
            TransactionRepository transactionRepository,
            GmailService gmailService,
            PasswordEncoder passwordEncoder) {

        this.userRepository = userRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.alertRepository = alertRepository;
        this.gmailConnectionRepository = gmailConnectionRepository;
        this.transactionRepository = transactionRepository;
        this.gmailService = gmailService;
        this.passwordEncoder = passwordEncoder;
    }


    private User currentUser(Principal principal) {

        return userRepository
                .findByEmail(principal.getName())
                .orElseThrow(() ->
                        new RuntimeException("User not found")
                );
    }


    // =========================================================
    // GET PROFILE
    // =========================================================

    @GetMapping
    public ResponseEntity<?> profile(Principal principal) {

        User user = currentUser(principal);

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("name", user.getName());
        response.put("email", user.getEmail());

        response.put(
                "subscriptionCount",
                subscriptionRepository
                        .findByUserOrderByAmountDesc(user)
                        .size()
        );

        response.put(
                "alertCount",
                alertRepository
                        .findByUserOrderByCreatedAtDesc(user)
                        .size()
        );

        response.put(
                "gmailConnected",
                gmailService.isConnected(user)
        );

        return ResponseEntity.ok(response);
    }


    // =========================================================
    // UPDATE NAME
    //
    // Body: { "name": "New Name" }
    // =========================================================

    @PutMapping
    @Transactional
    public ResponseEntity<?> updateProfile(
            Principal principal,
            @RequestBody Map<String, String> body) {

        User user = currentUser(principal);

        String name = body.get("name");

        if (name == null || name.trim().isBlank()) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            "Name cannot be empty"
                    ));
        }

        if (name.trim().length() > 80) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            "Name is too long (80 characters max)"
                    ));
        }

        user.setName(name.trim());
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "Profile updated",
                "name", user.getName()
        ));
    }


    // =========================================================
    // CHANGE PASSWORD
    //
    // Body:
    // {
    //   "currentPassword": "...",
    //   "newPassword": "..."
    // }
    // =========================================================

    @PostMapping("/change-password")
    @Transactional
    public ResponseEntity<?> changePassword(
            Principal principal,
            @RequestBody Map<String, String> body) {

        User user = currentUser(principal);

        String currentPassword = body.get("currentPassword");
        String newPassword = body.get("newPassword");

        if (currentPassword == null ||
                currentPassword.isBlank()) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            "Current password is required"
                    ));
        }

        if (newPassword == null ||
                newPassword.length() < 8) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            "New password must be at least 8 characters"
                    ));
        }

        /*
         * Verify the CURRENT password before allowing a
         * change - a stolen session alone must never be
         * enough to lock the real owner out.
         */
        if (!passwordEncoder.matches(
                currentPassword,
                user.getPassword()
        )) {

            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            "Current password is incorrect"
                    ));
        }

        if (passwordEncoder.matches(
                newPassword,
                user.getPassword()
        )) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            "New password must be different from the current one"
                    ));
        }

        user.setPassword(
                passwordEncoder.encode(newPassword)
        );

        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message",
                "Password changed successfully"
        ));
    }


    // =========================================================
    // DELETE ACCOUNT
    //
    // Body: { "password": "..." }  <- required confirmation
    //
    // Order matters:
    //  1) revoke + remove Gmail connection (so Google tokens
    //     don't stay live for a deleted account)
    //  2) delete transactions (FK -> users)
    //  3) delete alerts (FK -> subscriptions, users)
    //  4) delete subscriptions (FK -> users)
    //  5) delete the user
    //  6) invalidate the session
    // =========================================================

    @DeleteMapping
    @Transactional
    public ResponseEntity<?> deleteAccount(
            Principal principal,
            @RequestBody(required = false) Map<String, String> body,
            HttpServletRequest request) {

        User user = currentUser(principal);

        String password =
                body != null ? body.get("password") : null;

        if (password == null ||
                !passwordEncoder.matches(
                        password,
                        user.getPassword()
                )) {

            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "message",
                            "Password confirmation is incorrect"
                    ));
        }

        System.out.println(
                "\n========== ACCOUNT DELETION =========="
        );
        System.out.println("User = " + user.getEmail());

        /*
         * 1) Gmail: revoke Google's tokens and remove the
         * connection row. disconnect() already handles the
         * revoke call failing gracefully (e.g. token already
         * revoked) - it must not block deletion.
         */
        try {
            gmailService.disconnect(user);
        } catch (Exception exception) {
            System.err.println(
                    "Gmail disconnect during deletion failed: "
                            + exception.getMessage()
            );
        }

        gmailConnectionRepository
                .deleteByUser(user);

        /*
         * 2) Transactions reference users directly, so they
         * can be cleared independently of alerts/subscriptions.
         */
        transactionRepository.deleteByUser(user);

        /*
         * 3 + 4) Alerts reference subscriptions, so they go
         * first; then subscriptions.
         */
        alertRepository.deleteByUser(user);

        subscriptionRepository.deleteByUser(user);

        /*
         * 5) The user row itself.
         */
        userRepository.delete(user);

        System.out.println("ACCOUNT DELETED");
        System.out.println(
                "======================================\n"
        );

        /*
         * 6) Kill the session so the now-nonexistent user
         * isn't still "logged in" client-side.
         */
        try {
            request.logout();
        } catch (Exception exception) {
            // Session may already be gone - fine.
        }

        return ResponseEntity.ok(Map.of(
                "message", "Account deleted"
        ));
    }
}