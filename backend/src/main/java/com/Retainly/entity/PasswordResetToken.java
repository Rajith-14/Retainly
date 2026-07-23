package com.Retainly.entity;

import jakarta.persistence.*;

import java.time.Instant;


@Entity
@Table(
        name = "password_reset_tokens",
        indexes = {

                @Index(
                        name = "idx_password_reset_token_hash",
                        columnList = "token_hash",
                        unique = true
                )

        }
)
public class PasswordResetToken {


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
            name = "token_hash",
            nullable = false,
            unique = true,
            length = 64
    )
    private String tokenHash;


    @Column(
            name = "expires_at",
            nullable = false
    )
    private Instant expiresAt;


    @Column(
            name = "created_at",
            nullable = false
    )
    private Instant createdAt;


    public PasswordResetToken() {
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


    public String getTokenHash() {

        return tokenHash;
    }


    public void setTokenHash(
            String tokenHash) {

        this.tokenHash = tokenHash;
    }


    public Instant getExpiresAt() {

        return expiresAt;
    }


    public void setExpiresAt(
            Instant expiresAt) {

        this.expiresAt = expiresAt;
    }


    public Instant getCreatedAt() {

        return createdAt;
    }


    public void setCreatedAt(
            Instant createdAt) {

        this.createdAt = createdAt;
    }
}
