package com.Retainly.service;

import com.Retainly.entity.Alert;
import com.Retainly.entity.Subscription;
import com.Retainly.entity.User;

import com.Retainly.repository.AlertRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Sends renewal-reminder emails for active alerts.
 *
 * HOW EMAILS ARE SENT - IMPORTANT:
 *
 * The Gmail OAuth connection Retainly holds is READ-ONLY
 * (scope gmail.readonly), so we cannot send email "as the
 * user" through the Gmail API. Instead, reminders are sent
 * FROM Retainly's own SMTP account TO the user's registered
 * Gmail address - which lands in their Gmail inbox all the
 * same, satisfying "notify me on Gmail".
 *
 * Requires:
 *
 * 1) pom.xml:
 *      <dependency>
 *        <groupId>org.springframework.boot</groupId>
 *        <artifactId>spring-boot-starter-mail</artifactId>
 *      </dependency>
 *
 * 2) application.properties (read by EmailService, which actually
 *    sends the mail - see EmailService.fromEmail):
 *      spring.mail.host=smtp.gmail.com
 *      spring.mail.port=587
 *      spring.mail.username=YOUR_APP_GMAIL@gmail.com
 *      spring.mail.password=YOUR_16_CHAR_GOOGLE_APP_PASSWORD
 *      spring.mail.properties.mail.smtp.auth=true
 *      spring.mail.properties.mail.smtp.starttls.enable=true
 *
 *    (Create the app password at
 *     https://myaccount.google.com/apppasswords - requires
 *     2-step verification on that Google account. A normal
 *     Gmail password will NOT work with SMTP.)
 *
 * 3) @EnableScheduling on your main @SpringBootApplication
 *    class - without it, @Scheduled methods never run:
 *
 *      @SpringBootApplication
 *      @EnableScheduling
 *      public class RetainlyApplication { ... }
 */
@Service
public class AlertEmailScheduler {

    private final AlertRepository alertRepository;
    private final EmailService emailService;


    public AlertEmailScheduler(
            AlertRepository alertRepository,
            EmailService emailService) {

        this.alertRepository = alertRepository;
        this.emailService = emailService;
    }


    /*
     * Runs every day at 08:00 server time.
     */
    @Scheduled(cron = "0 0 8 * * *")
    @Transactional
    public void sendDueReminders() {

        System.out.println(
                "\n========== ALERT EMAIL SCHEDULER =========="
        );

        LocalDate today = LocalDate.now();

        List<Alert> alerts =
                alertRepository
                        .findByActiveTrueAndEmailEnabledTrue();

        System.out.println(
                "Active email alerts = " + alerts.size()
        );

        int sent = 0;

        for (Alert alert : alerts) {

            try {

                Subscription subscription =
                        alert.getSubscription();

                LocalDate renewsOn =
                        subscription.getRenewsOn();

                if (renewsOn == null) {
                    continue;
                }

                long daysUntil =
                        ChronoUnit.DAYS.between(today, renewsOn);

                /*
                 * Fire when we're inside the reminder window:
                 * 0 <= daysUntil <= daysBefore.
                 */
                if (daysUntil < 0 ||
                        daysUntil > alert.getDaysBefore()) {
                    continue;
                }

                /*
                 * Dedupe: only one email per renewal date.
                 */
                if (renewsOn.equals(
                        alert.getLastNotifiedForRenewal()
                )) {
                    continue;
                }

                User user = alert.getUser();

                if (user == null ||
                        user.getEmail() == null ||
                        user.getEmail().isBlank()) {
                    continue;
                }

                emailService.sendSubscriptionRenewalReminder(
                        user,
                        subscription,
                        daysUntil
                );

                alert.setLastNotifiedForRenewal(renewsOn);
                alertRepository.save(alert);

                sent++;

            } catch (Exception exception) {

                /*
                 * One failed email (bad address, SMTP hiccup)
                 * must never stop the rest of the reminders.
                 */
                System.err.println(
                        "Failed to send alert email for alert id "
                                + alert.getId()
                                + ": "
                                + exception.getMessage()
                );
            }
        }

        System.out.println("Reminder emails sent = " + sent);
        System.out.println(
                "===========================================\n"
        );
    }
}