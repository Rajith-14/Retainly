package com.Retainly.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "transactions")
public class Transaction {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    private Long id;


    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )

    @JoinColumn(
            name = "user_id",
            nullable = false
    )

    private User user;


    private LocalDate transactionDate;


    @Column(length = 1000)
    private String description;


    private String merchant;


    private String normalizedMerchant;


    @Column(
            precision = 12,
            scale = 2
    )

    private BigDecimal amount;


    private String transactionType;


    private String source;


    private LocalDateTime createdAt;


    @PrePersist
    public void prePersist() {

        createdAt =
                LocalDateTime.now();
    }


    public Long getId() {
        return id;
    }


    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }


    public LocalDate getTransactionDate() {
        return transactionDate;
    }

    public void setTransactionDate(
            LocalDate transactionDate) {

        this.transactionDate =
                transactionDate;
    }


    public String getDescription() {
        return description;
    }

    public void setDescription(
            String description) {

        this.description =
                description;
    }


    public String getMerchant() {
        return merchant;
    }

    public void setMerchant(
            String merchant) {

        this.merchant = merchant;
    }


    public String getNormalizedMerchant() {
        return normalizedMerchant;
    }

    public void setNormalizedMerchant(
            String normalizedMerchant) {

        this.normalizedMerchant =
                normalizedMerchant;
    }


    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(
            BigDecimal amount) {

        this.amount = amount;
    }


    public String getTransactionType() {
        return transactionType;
    }

    public void setTransactionType(
            String transactionType) {

        this.transactionType =
                transactionType;
    }


    public String getSource() {
        return source;
    }

    public void setSource(
            String source) {

        this.source = source;
    }
}