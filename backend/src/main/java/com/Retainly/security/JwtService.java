package com.Retainly.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;

import io.jsonwebtoken.io.Decoders;

import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;

import java.util.Date;


@Service
public class JwtService {


    @Value("${jwt.secret}")
    private String jwtSecret;


    @Value("${jwt.expiration}")
    private long jwtExpiration;


    // ==========================================
    // GENERATE TOKEN
    // ==========================================

    public String generateToken(
            String email) {


        Date now =
                new Date();


        Date expiration =

                new Date(

                        now.getTime()
                                +
                                jwtExpiration

                );


        return Jwts
                .builder()

                /*
                 * Subject = user's email
                 */

                .subject(email)

                .issuedAt(now)

                .expiration(expiration)

                /*
                 * JJWT selects a suitable
                 * HMAC algorithm for the key.
                 */

                .signWith(
                        getSigningKey()
                )

                .compact();
    }


    // ==========================================
    // EXTRACT EMAIL
    // ==========================================

    public String extractEmail(
            String token) {


        return extractAllClaims(
                token
        ).getSubject();
    }


    // ==========================================
    // VALIDATE TOKEN
    // ==========================================

    public boolean isTokenValid(
            String token) {


        try {

            Claims claims =
                    extractAllClaims(
                            token
                    );


            String email =
                    claims.getSubject();


            Date expiration =
                    claims.getExpiration();


            if (email == null ||
                    email.isBlank()) {

                return false;
            }


            if (expiration == null) {

                return false;
            }


            return expiration.after(
                    new Date()
            );


        } catch (Exception exception) {

            System.out.println(

                    "JWT validation error: "
                            +
                            exception.getMessage()

            );


            return false;
        }
    }


    // ==========================================
    // READ JWT CLAIMS
    // ==========================================

    private Claims extractAllClaims(
            String token) {


        return Jwts
                .parser()

                .verifyWith(
                        getSigningKey()
                )

                .build()

                .parseSignedClaims(
                        token
                )

                .getPayload();
    }


    // ==========================================
    // SIGNING KEY
    // ==========================================

    private SecretKey getSigningKey() {


        byte[] keyBytes =

                Decoders.BASE64.decode(
                        jwtSecret
                );


        return Keys.hmacShaKeyFor(
                keyBytes
        );
    }
}