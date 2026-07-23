package com.Retainly.controller;

import com.Retainly.entity.Alert;
import com.Retainly.entity.Subscription;
import com.Retainly.entity.User;

import com.Retainly.repository.AlertRepository;
import com.Retainly.repository.SubscriptionRepository;
import com.Retainly.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.*;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final AlertRepository alertRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final UserRepository userRepository;


    public AlertController(
            AlertRepository alertRepository,
            SubscriptionRepository subscriptionRepository,
            UserRepository userRepository) {

        this.alertRepository = alertRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.userRepository = userRepository;
    }


    private User currentUser(Principal principal) {

        return userRepository
                .findByEmail(principal.getName())
                .orElseThrow(() ->
                        new RuntimeException("User not found")
                );
    }


    // =========================================================
    // LIST MY ALERTS
    // =========================================================

    @GetMapping
    public ResponseEntity<?> list(Principal principal) {

        User user = currentUser(principal);

        /*
         * toDto() dereferences alert.getSubscription() (a LAZY
         * proxy). If that subscription row was ever removed out
         * from under an alert - e.g. a raw DB edit, or any future
         * single-subscription delete path that forgets to clean
         * up its alerts, since deleteAccount() is currently the
         * only place that cascades alerts -> subscriptions -
         * touching the proxy throws EntityNotFoundException. That
         * used to blow up this ENTIRE endpoint over ONE orphaned
         * alert, so the whole "My alerts" list (and the "create
         * alert" subscription picker on the frontend, which reads
         * from a call that failed alongside it) came back empty
         * even though the user's other subscriptions/alerts were
         * completely fine. One bad row must never take down every
         * other alert's listing - skip it and keep going instead.
         */
        List<Map<String, Object>> alerts = new ArrayList<>();

        for (Alert alert :
                alertRepository.findByUserOrderByCreatedAtDesc(user)) {

            try {

                alerts.add(toDto(alert));

            } catch (Exception exception) {

                System.err.println(
                        "Skipping alert id "
                                + alert.getId()
                                + " - its subscription no longer exists: "
                                + exception.getMessage()
                );
            }
        }

        return ResponseEntity.ok(
                Map.of("alerts", alerts)
        );
    }


    // =========================================================
    // CREATE ALERTS
    //
    // Body:
    // {
    //   "subscriptionIds": [1, 2, 3],   // one or many
    //   "daysBefore": 3,
    //   "emailEnabled": true
    // }
    //
    // Creating an alert for a subscription that already has
    // one UPDATES the existing alert instead of failing on the
    // (user, subscription) unique constraint.
    // =========================================================

    @PostMapping
    @Transactional
    public ResponseEntity<?> create(
            Principal principal,
            @RequestBody Map<String, Object> body) {

        User user = currentUser(principal);

        Object idsRaw = body.get("subscriptionIds");

        if (!(idsRaw instanceof List<?> idsList) ||
                idsList.isEmpty()) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            "subscriptionIds must be a non-empty list"
                    ));
        }

        int daysBefore =
                parseInt(body.get("daysBefore"), 3);

        if (daysBefore < 0 || daysBefore > 60) {

            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            "daysBefore must be between 0 and 60"
                    ));
        }

        boolean emailEnabled =
                !Boolean.FALSE.equals(body.get("emailEnabled"));

        List<Map<String, Object>> created = new ArrayList<>();
        List<Long> skipped = new ArrayList<>();

        for (Object idObj : idsList) {

            Long subscriptionId = parseLong(idObj);

            if (subscriptionId == null) {
                continue;
            }

            Optional<Subscription> subscriptionOpt =
                    subscriptionRepository.findById(subscriptionId);

            /*
             * Ownership check: never allow creating an alert
             * against another user's subscription id.
             */
            if (subscriptionOpt.isEmpty() ||
                    subscriptionOpt.get().getUser() == null ||
                    !Objects.equals(
                            subscriptionOpt.get().getUser().getId(),
                            user.getId()
                    )) {

                skipped.add(subscriptionId);
                continue;
            }

            Subscription subscription = subscriptionOpt.get();

            Alert alert =
                    alertRepository
                            .findByUserAndSubscription(user, subscription)
                            .orElseGet(Alert::new);

            alert.setUser(user);
            alert.setSubscription(subscription);
            alert.setDaysBefore(daysBefore);
            alert.setEmailEnabled(emailEnabled);
            alert.setActive(true);

            /*
             * Reset the dedupe marker so an updated alert can
             * fire again for the current renewal cycle.
             */
            alert.setLastNotifiedForRenewal(null);

            created.add(toDto(alertRepository.save(alert)));
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("alerts", created);
        response.put("skippedSubscriptionIds", skipped);
        response.put(
                "message",
                created.size()
                        + " alert"
                        + (created.size() == 1 ? "" : "s")
                        + " saved"
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }


    // =========================================================
    // TOGGLE ACTIVE
    // =========================================================

    @PatchMapping("/{id}/toggle")
    @Transactional
    public ResponseEntity<?> toggle(
            Principal principal,
            @PathVariable Long id) {

        User user = currentUser(principal);

        Alert alert =
                alertRepository
                        .findByIdAndUser(id, user)
                        .orElse(null);

        if (alert == null) {

            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Alert not found"));
        }

        alert.setActive(
                !Boolean.TRUE.equals(alert.getActive())
        );

        return ResponseEntity.ok(
                toDto(alertRepository.save(alert))
        );
    }


    // =========================================================
    // DELETE
    // =========================================================

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(
            Principal principal,
            @PathVariable Long id) {

        User user = currentUser(principal);

        Alert alert =
                alertRepository
                        .findByIdAndUser(id, user)
                        .orElse(null);

        if (alert == null) {

            return ResponseEntity
                    .status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Alert not found"));
        }

        alertRepository.delete(alert);

        return ResponseEntity.ok(
                Map.of("message", "Alert deleted")
        );
    }


    // =========================================================
    // DTO + PARSING HELPERS
    // =========================================================

    private Map<String, Object> toDto(Alert alert) {

        Subscription subscription = alert.getSubscription();

        Map<String, Object> dto = new LinkedHashMap<>();

        dto.put("id", alert.getId());
        dto.put("daysBefore", alert.getDaysBefore());
        dto.put("emailEnabled", alert.getEmailEnabled());
        dto.put("active", alert.getActive());

        Map<String, Object> sub = new LinkedHashMap<>();
        sub.put("id", subscription.getId());
        sub.put("name", subscription.getName());
        sub.put("plan", subscription.getPlan());
        sub.put("amount", subscription.getAmount());
        sub.put("billingCycle", subscription.getBillingCycle());
        sub.put("renewsOn", subscription.getRenewsOn());
        sub.put("category", subscription.getCategory());

        dto.put("subscription", sub);

        return dto;
    }


    private int parseInt(Object value, int fallback) {

        if (value instanceof Number number) {
            return number.intValue();
        }

        try {
            return Integer.parseInt(String.valueOf(value));
        } catch (Exception exception) {
            return fallback;
        }
    }


    private Long parseLong(Object value) {

        if (value instanceof Number number) {
            return number.longValue();
        }

        try {
            return Long.parseLong(String.valueOf(value));
        } catch (Exception exception) {
            return null;
        }
    }
}