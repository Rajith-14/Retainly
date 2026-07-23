package com.Retainly.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "alerts",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_user_subscription_alert",
                        columnNames = {"user_id", "subscription_id"}
                )
        }
)
public class Alert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;


    /*
     * One alert row per (user, subscription).
     * "Alert me about a list of subscriptions" on the frontend
     * simply creates several of these in one request.
     */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "subscription_id", nullable = false)
    private Subscription subscription;


    /*
     * How many days before renewsOn the reminder fires.
     */
    @Column(nullable = false)
    private Integer daysBefore = 3;


    /*
     * Whether to send an email to the user's registered
     * (Gmail) address when the reminder fires.
     */
    @Column(nullable = false)
    private Boolean emailEnabled = true;


    @Column(nullable = false)
    private Boolean active = true;


    /*
     * The renewal date we last emailed about, so the daily
     * scheduler never sends duplicate reminders for the same
     * renewal cycle.
     */
    private LocalDate lastNotifiedForRenewal;


    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;


    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }


    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Subscription getSubscription() {
        return subscription;
    }

    public void setSubscription(Subscription subscription) {
        this.subscription = subscription;
    }

    public Integer getDaysBefore() {
        return daysBefore;
    }

    public void setDaysBefore(Integer daysBefore) {
        this.daysBefore = daysBefore;
    }

    public Boolean getEmailEnabled() {
        return emailEnabled;
    }

    public void setEmailEnabled(Boolean emailEnabled) {
        this.emailEnabled = emailEnabled;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    public LocalDate getLastNotifiedForRenewal() {
        return lastNotifiedForRenewal;
    }

    public void setLastNotifiedForRenewal(LocalDate lastNotifiedForRenewal) {
        this.lastNotifiedForRenewal = lastNotifiedForRenewal;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
