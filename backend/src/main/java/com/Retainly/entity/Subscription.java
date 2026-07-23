package com.Retainly.entity;


import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "subscriptions",
        uniqueConstraints = {

                @UniqueConstraint(
                        name = "uk_user_merchant_source",
                        columnNames = {
                                "user_id",
                                "normalized_merchant",
                                "source"
                        }
                )

        }
)
public class Subscription {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    private Long id;


    // Subscription belongs to logged-in user

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )

    @JoinColumn(
            name = "user_id",
            nullable = false
    )

    private User user;


    @Column(nullable = false)
    private String name;


    @Column(
            name = "normalized_merchant",
            nullable = false
    )

    private String normalizedMerchant;


    private String plan;


    /*
     * NOTE:
     *
     * Amount is intentionally NULLABLE.
     *
     * Some sources (e.g. Gmail billing emails) can
     * confidently detect a recurring subscription
     * without being able to parse a price from the
     * email body (amount not mentioned, OCR/HTML
     * stripping loses it, currency symbol not matched,
     * etc).
     *
     * Forcing a NOT NULL constraint here previously
     * caused every such detection to fail the INSERT
     * with a ConstraintViolationException, which also
     * poisoned the shared Hibernate session for the
     * rest of the scan (see SubscriptionPersister).
     *
     * Null here means "amount unknown", not zero.
     */
    @Column(
            nullable = true,
            precision = 12,
            scale = 2
    )

    private BigDecimal amount;


    /*
     * PRICE-HIKE TRACKING
     *
     * previousAmount / priceHikeDetectedAt are set by
     * SubscriptionPriceService.applyAmountUpdate() any
     * time a fresh amount comes in (from a manual edit,
     * a re-scan, etc.) and is strictly greater than the
     * amount already on file.
     *
     * previousAmount stays populated after a hike is
     * detected (it is not cleared on the next unchanged
     * read), so the most recent hike remains visible
     * until a new price is recorded on top of it.
     */
    @Column(
            name = "previous_amount",
            nullable = true,
            precision = 12,
            scale = 2
    )

    private BigDecimal previousAmount;


    @Column(name = "price_hike_detected_at")

    private LocalDateTime priceHikeDetectedAt;


    private String billingCycle;


    private LocalDate renewsOn;


    private String category;


    private String status;


    private String source;


    @Column(length = 2000)
    private String description;


    private LocalDate firstDetected;


    private LocalDate lastCharged;


    private Integer occurrenceCount;


    private Double confidenceScore;


    private LocalDateTime createdAt;


    private LocalDateTime updatedAt;


    @PrePersist
    public void prePersist() {

        LocalDateTime now =
                LocalDateTime.now();

        createdAt = now;
        updatedAt = now;
    }


    @PreUpdate
    public void preUpdate() {

        updatedAt =
                LocalDateTime.now();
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


    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }


    public String getNormalizedMerchant() {
        return normalizedMerchant;
    }

    public void setNormalizedMerchant(
            String normalizedMerchant) {

        this.normalizedMerchant =
                normalizedMerchant;
    }


    public String getPlan() {
        return plan;
    }

    public void setPlan(String plan) {
        this.plan = plan;
    }


    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(
            BigDecimal amount) {

        this.amount = amount;
    }


    public BigDecimal getPreviousAmount() {
        return previousAmount;
    }

    public void setPreviousAmount(
            BigDecimal previousAmount) {

        this.previousAmount =
                previousAmount;
    }


    public LocalDateTime getPriceHikeDetectedAt() {
        return priceHikeDetectedAt;
    }

    public void setPriceHikeDetectedAt(
            LocalDateTime priceHikeDetectedAt) {

        this.priceHikeDetectedAt =
                priceHikeDetectedAt;
    }


    public String getBillingCycle() {
        return billingCycle;
    }

    public void setBillingCycle(
            String billingCycle) {

        this.billingCycle =
                billingCycle;
    }


    public LocalDate getRenewsOn() {
        return renewsOn;
    }

    public void setRenewsOn(
            LocalDate renewsOn) {

        this.renewsOn =
                renewsOn;
    }


    public String getCategory() {
        return category;
    }

    public void setCategory(
            String category) {

        this.category = category;
    }


    public String getStatus() {
        return status;
    }

    public void setStatus(
            String status) {

        this.status = status;
    }


    public String getSource() {
        return source;
    }

    public void setSource(
            String source) {

        this.source = source;
    }


    public String getDescription() {
        return description;
    }

    public void setDescription(
            String description) {

        this.description =
                description;
    }


    public LocalDate getFirstDetected() {
        return firstDetected;
    }

    public void setFirstDetected(
            LocalDate firstDetected) {

        this.firstDetected =
                firstDetected;
    }


    public LocalDate getLastCharged() {
        return lastCharged;
    }

    public void setLastCharged(
            LocalDate lastCharged) {

        this.lastCharged =
                lastCharged;
    }


    public Integer getOccurrenceCount() {
        return occurrenceCount;
    }

    public void setOccurrenceCount(
            Integer occurrenceCount) {

        this.occurrenceCount =
                occurrenceCount;
    }


    public Double getConfidenceScore() {
        return confidenceScore;
    }

    public void setConfidenceScore(
            Double confidenceScore) {

        this.confidenceScore =
                confidenceScore;
    }


    public LocalDateTime getCreatedAt() {
        return createdAt;
    }


    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}