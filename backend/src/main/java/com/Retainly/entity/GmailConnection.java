package com.Retainly.entity;

import jakarta.persistence.*;

import java.time.Instant;


@Entity

@Table(

        name = "gmail_connections",

        uniqueConstraints = {

                @UniqueConstraint(

                        name = "uk_gmail_connection_user",

                        columnNames = "user_id"

                )

        }

)

public class GmailConnection {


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
            columnDefinition = "TEXT"
    )

    private String accessToken;


    @Column(
            columnDefinition = "TEXT"
    )

    private String refreshToken;


    private Instant accessTokenExpiresAt;


    @Column(
            length = 1000
    )

    private String scope;


    private Boolean connected =
            false;


    private Instant connectedAt;


    private Instant lastScannedAt;


    private Instant createdAt;


    private Instant updatedAt;


    @PrePersist
    public void prePersist() {

        Instant now =
                Instant.now();

        createdAt = now;
        updatedAt = now;

        if (connected == null) {

            connected = false;
        }
    }


    @PreUpdate
    public void preUpdate() {

        updatedAt =
                Instant.now();
    }


    public Long getId() {

        return id;
    }


    public void setId(
            Long id) {

        this.id = id;
    }


    public User getUser() {

        return user;
    }


    public void setUser(
            User user) {

        this.user = user;
    }


    public String getAccessToken() {

        return accessToken;
    }


    public void setAccessToken(
            String accessToken) {

        this.accessToken =
                accessToken;
    }


    public String getRefreshToken() {

        return refreshToken;
    }


    public void setRefreshToken(
            String refreshToken) {

        this.refreshToken =
                refreshToken;
    }


    public Instant getAccessTokenExpiresAt() {

        return accessTokenExpiresAt;
    }


    public void setAccessTokenExpiresAt(
            Instant accessTokenExpiresAt) {

        this.accessTokenExpiresAt =
                accessTokenExpiresAt;
    }


    public String getScope() {

        return scope;
    }


    public void setScope(
            String scope) {

        this.scope = scope;
    }


    public Boolean getConnected() {

        return connected;
    }


    public void setConnected(
            Boolean connected) {

        this.connected = connected;
    }


    public Instant getConnectedAt() {

        return connectedAt;
    }


    public void setConnectedAt(
            Instant connectedAt) {

        this.connectedAt =
                connectedAt;
    }


    public Instant getLastScannedAt() {

        return lastScannedAt;
    }


    public void setLastScannedAt(
            Instant lastScannedAt) {

        this.lastScannedAt =
                lastScannedAt;
    }


    public Instant getCreatedAt() {

        return createdAt;
    }


    public void setCreatedAt(
            Instant createdAt) {

        this.createdAt = createdAt;
    }


    public Instant getUpdatedAt() {

        return updatedAt;
    }


    public void setUpdatedAt(
            Instant updatedAt) {

        this.updatedAt = updatedAt;
    }
}
