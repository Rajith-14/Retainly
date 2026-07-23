package com.Retainly.entity;


import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/*
 * One row per user, storing their monthly budget ceiling.
 *
 * Replaces the retainly_monthly_budget value the frontend
 * used to keep in localStorage — same single-number concept,
 * just persisted per-account instead of per-browser.
 */
@Entity
@Table(
        name = "user_budgets",
        uniqueConstraints = {

                @UniqueConstraint(
                        name = "uk_user_budget_user",
                        columnNames = { "user_id" }
                )

        }
)
public class UserBudget {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    private Long id;


    @OneToOne(
            fetch = FetchType.LAZY,
            optional = false
    )

    @JoinColumn(
            name = "user_id",
            nullable = false,
            unique = true
    )

    private User user;


    @Column(
            nullable = false,
            precision = 12,
            scale = 2
    )

    private BigDecimal amount;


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


    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }


    public LocalDateTime getCreatedAt() {
        return createdAt;
    }


    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}