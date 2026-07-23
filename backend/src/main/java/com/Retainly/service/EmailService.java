package com.Retainly.service;


import com.Retainly.entity.Subscription;
import com.Retainly.entity.User;

import jakarta.mail.internet.MimeMessage;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Year;
import java.time.format.DateTimeFormatter;
import java.util.Locale;


/*
 * All outgoing Retainly emails (password reset, renewal reminders)
 * go through here so every email shares the same branded look:
 * dark header with the Retainly wordmark, body copy in the site's
 * font stack, light-violet footer - matching the React app's
 * Home/Login pages instead of being a bare-text SMTP message.
 */
@Service
public class EmailService {


    private final JavaMailSender
            mailSender;


    @Value(
            "${spring.mail.username}"
    )
    private String fromEmail;


    // Website's font stack (Home.jsx / Login.jsx use the same one),
    // with web-safe fallbacks for mail clients that strip @font-face.
    private static final String FONT_STACK =
            "-apple-system, BlinkMacSystemFont, 'Space Grotesk', 'Inter', 'Segoe UI', sans-serif";

    private static final String HEADING_FONT_STACK =
            "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif";


    public EmailService(
            JavaMailSender mailSender) {

        this.mailSender =
                mailSender;
    }


    // =========================================================
    // PASSWORD RESET EMAIL
    // =========================================================

    public void sendPasswordResetEmail(

            String recipientEmail,
            String name,
            String resetLink) {

        String displayName =

                name != null &&
                        !name.isBlank()

                        ? name

                        : "there";


        String bodyHtml =

                "<p style=\"margin:0 0 16px;\">Hi " + escape(displayName) + ",</p>"

                        + "<p style=\"margin:0 0 16px;\">We received a request to reset your Retainly password.</p>"

                        + "<p style=\"margin:0 0 26px;text-align:center;\">"
                        + "<a href=\"" + resetLink + "\" style=\"display:inline-block;background:#CFF23A;"
                        + "color:#15161A;border:1.5px solid #15161A;border-radius:3px;padding:12px 24px;"
                        + "font-weight:700;font-size:14px;text-decoration:none;\">Reset password</a>"
                        + "</p>"

                        + "<p style=\"margin:0 0 6px;font-size:12.5px;color:#66646A;\">Or paste this link into your browser:</p>"

                        + "<p style=\"margin:0 0 22px;font-size:12.5px;word-break:break-all;\">"
                        + "<a href=\"" + resetLink + "\" style=\"color:#15161A;\">" + resetLink + "</a></p>"

                        + "<p style=\"margin:0 0 8px;\">This link expires in 30 minutes.</p>"

                        + "<p style=\"margin:0;color:#66646A;\">If you did not request this, you can safely ignore this email - your password will not change.</p>";


        String plainText =

                "Hi " + displayName + ",\n\n"

                        + "We received a request to reset your Retainly password.\n\n"

                        + "Click this link to reset your password:\n\n"

                        + resetLink
                        + "\n\n"

                        + "This link expires in 30 minutes.\n\n"

                        + "If you did not request this reset, ignore this email.\n\n"

                        + "Retainly";


        sendBrandedEmail(

                recipientEmail,

                "Reset your Retainly password",

                "We received a request to reset your Retainly password.",

                bodyHtml,

                plainText,

                "PASSWORD RESET EMAIL"
        );
    }


    // =========================================================
    // SUBSCRIPTION RENEWAL REMINDER EMAIL
    // =========================================================

    public void sendSubscriptionRenewalReminder(

            User user,
            Subscription subscription,
            long daysUntil) {

        String name = subscription.getName();

        String when =
                daysUntil == 0
                        ? "TODAY"
                        : daysUntil == 1
                          ? "tomorrow"
                          : "in " + daysUntil + " days";

        String subject =
                "Retainly reminder: "
                        + name
                        + " renews "
                        + when;

        String firstName =

                user.getName() != null &&
                        !user.getName().isBlank()

                        ? " " + user.getName().split(" ")[0]

                        : "";

        String renewsOnText =

                subscription.getRenewsOn().format(
                        DateTimeFormatter.ofPattern(
                                "d MMM yyyy",
                                Locale.ENGLISH
                        )
                );

        BigDecimal amount = subscription.getAmount();

        StringBuilder htmlBody = new StringBuilder();
        StringBuilder plainBody = new StringBuilder();

        htmlBody.append("<p style=\"margin:0 0 16px;\">Hi").append(escape(firstName)).append(",</p>");
        plainBody.append("Hi").append(firstName).append(",\n\n");

        htmlBody.append("<p style=\"margin:0 0 16px;\">Your subscription <strong>")
                .append(escape(name))
                .append("</strong> renews <strong>")
                .append(when)
                .append("</strong> (")
                .append(renewsOnText)
                .append(").</p>");

        plainBody.append("Your subscription \"")
                .append(name)
                .append("\" renews ")
                .append(when)
                .append(" (")
                .append(renewsOnText)
                .append(").\n");

        if (amount != null) {

            String amountText =
                    amount.stripTrailingZeros().toPlainString();

            String cycleText =
                    subscription.getBillingCycle() != null
                            ? " / " + subscription.getBillingCycle().toLowerCase(Locale.ROOT)
                            : "";

            htmlBody.append("<p style=\"margin:0 0 16px;\">Amount: <strong>₹")
                    .append(amountText)
                    .append(escape(cycleText))
                    .append("</strong></p>");

            plainBody.append("Amount: ₹")
                    .append(amountText)
                    .append(cycleText)
                    .append("\n");
        }

        htmlBody.append("<p style=\"margin:0;color:#66646A;\">If you no longer use it, now is the time to cancel - "
                + "open Retainly and hit “Cancel subscription” on its card.</p>");

        plainBody.append("\nIf you no longer use it, now is the time to cancel - ")
                .append("open Retainly and hit \"Cancel subscription\" on its card.\n\n")
                .append("— Retainly");

        sendBrandedEmail(

                user.getEmail(),

                subject,

                "\"" + name + "\" renews " + when,

                htmlBody.toString(),

                plainBody.toString(),

                "REMINDER EMAIL"
        );

        System.out.println(
                "Sent reminder to "
                        + user.getEmail()
                        + " for "
                        + name
        );
    }


    // =========================================================
    // SHARED BRANDED SEND
    // =========================================================

    private void sendBrandedEmail(

            String recipientEmail,
            String subject,
            String preheader,
            String bodyHtml,
            String plainText,
            String logLabel) {

        try {

            System.out.println(
                    "Attempting to send: " + logLabel
            );

            System.out.println(
                    "FROM = " + fromEmail
            );

            System.out.println(
                    "TO = " + recipientEmail
            );


            MimeMessage mimeMessage =
                    mailSender.createMimeMessage();

            MimeMessageHelper helper =

                    new MimeMessageHelper(

                            mimeMessage,

                            true,

                            "UTF-8"
                    );

            helper.setFrom(fromEmail);
            helper.setTo(recipientEmail);
            helper.setSubject(subject);

            /*
             * text/plain fallback first, then text/html - clients
             * that can't render HTML fall back to plain text instead
             * of showing raw markup.
             */
            helper.setText(
                    plainText,
                    wrapBrandedHtml(preheader, bodyHtml)
            );

            mailSender.send(mimeMessage);

            System.out.println(
                    logLabel + " SENT SUCCESSFULLY"
            );

        } catch (Exception exception) {

            System.err.println(
                    logLabel + " FAILED"
            );

            System.err.println(
                    "ERROR TYPE = "
                            + exception
                            .getClass()
                            .getName()
            );

            System.err.println(
                    "ERROR = "
                            + exception.getMessage()
            );

            exception.printStackTrace();

            throw new RuntimeException(
                    "Unable to send " + logLabel.toLowerCase(Locale.ROOT),
                    exception
            );
        }
    }


    // =========================================================
    // BRANDED HTML WRAPPER
    //
    // Same header (Retainly wordmark on dark background), body
    // font stack, and footer (light-violet, matching the site's
    // footer) on every email - just the middle content changes.
    // =========================================================

    private String wrapBrandedHtml(

            String preheader,
            String bodyHtml) {

        return

                "<!DOCTYPE html>"
                        + "<html>"
                        + "<head>"
                        + "<meta charset=\"UTF-8\">"
                        + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">"
                        + "<title>Retainly</title>"
                        + "</head>"
                        + "<body style=\"margin:0;padding:0;background:#F7F3EE;\">"

                        // Preview text shown in inbox list, hidden in the body
                        + "<span style=\"display:none;font-size:1px;color:#F7F3EE;line-height:1px;"
                        + "max-height:0;max-width:0;opacity:0;overflow:hidden;\">"
                        + escape(preheader)
                        + "</span>"

                        + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" "
                        + "style=\"background:#F7F3EE;padding:32px 12px;\">"
                        + "<tr><td align=\"center\">"

                        + "<table role=\"presentation\" width=\"480\" cellpadding=\"0\" cellspacing=\"0\" "
                        + "style=\"max-width:480px;width:100%;background:#FFFAF5;border:1.5px solid #15161A;"
                        + "border-radius:6px;overflow:hidden;font-family:" + FONT_STACK + ";\">"

                        // HEADER
                        + "<tr><td style=\"background:#15161A;padding:22px 28px;\">"
                        + "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\"><tr>"
                        + "<td style=\"width:32px;height:32px;background:#8D6DF0;border:1.5px solid #FFFFFF;"
                        + "border-radius:50%;text-align:center;vertical-align:middle;color:#FFFFFF;"
                        + "font-weight:900;font-size:14px;line-height:32px;\">✓</td>"
                        + "<td style=\"padding-left:10px;color:#FFFFFF;font-size:20px;font-weight:700;"
                        + "font-family:" + HEADING_FONT_STACK + ";letter-spacing:-0.5px;\">Retainly</td>"
                        + "</tr></table>"
                        + "</td></tr>"

                        // BODY
                        + "<tr><td style=\"padding:32px 28px;color:#15161A;font-size:14.5px;line-height:1.65;\">"
                        + bodyHtml
                        + "</td></tr>"

                        // FOOTER
                        + "<tr><td style=\"background:#E9DDFF;padding:18px 28px;border-top:1.5px solid #15161A;\">"
                        + "<div style=\"font-family:" + HEADING_FONT_STACK + ";font-weight:700;font-size:13px;"
                        + "color:#15161A;\">Retainly</div>"
                        + "<div style=\"font-size:11.5px;color:#403C47;margin-top:4px;line-height:1.5;\">"
                        + "A clearer way to discover, understand and manage the subscriptions "
                        + "quietly taking money from your account.</div>"
                        + "<div style=\"font-size:11px;color:#66646A;margin-top:12px;\">"
                        + "© " + Year.now().getValue() + " Retainly. All rights reserved.</div>"
                        + "</td></tr>"

                        + "</table>"
                        + "</td></tr>"
                        + "</table>"
                        + "</body>"
                        + "</html>";
    }


    // =========================================================
    // MINIMAL HTML ESCAPE FOR USER-SUPPLIED TEXT
    // (subscription names, user first names) DROPPED INTO THE
    // TEMPLATE ABOVE, TO AVOID HTML/MARKUP INJECTION.
    // =========================================================

    private String escape(String value) {

        if (value == null) {
            return "";
        }

        return value

                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
