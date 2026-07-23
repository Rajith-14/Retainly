package com.Retainly.security;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;

import org.springframework.stereotype.Service;

import java.time.Duration;


@Service
public class JwtCookieService {


    /*
     * IMPORTANT:
     *
     * Must exactly match the cookie
     * visible in Chrome:
     *
     * retainly_token
     */

    public static final String COOKIE_NAME =
            "retainly_token";


    // ==========================================
    // CREATE JWT COOKIE
    // ==========================================

    public void addJwtCookie(

            HttpServletResponse response,

            String token) {


        ResponseCookie cookie =

                ResponseCookie
                        .from(
                                COOKIE_NAME,
                                token
                        )


                        // JavaScript cannot read JWT

                        .httpOnly(true)


                        /*
                         * LOCAL DEVELOPMENT:
                         *
                         * React:
                         * http://localhost:5173
                         *
                         * Spring:
                         * http://localhost:8080
                         *
                         * Therefore false.
                         *
                         * Production HTTPS:
                         * change to true.
                         */

                        .secure(false)


                        // Cookie available everywhere

                        .path("/")


                        // 24 hours

                        .maxAge(
                                Duration.ofHours(24)
                        )


                        /*
                         * localhost ports are
                         * same-site.
                         */

                        .sameSite("Lax")


                        .build();


        response.addHeader(

                HttpHeaders.SET_COOKIE,

                cookie.toString()

        );
    }


    // ==========================================
    // DELETE JWT COOKIE
    // ==========================================

    public void clearJwtCookie(

            HttpServletResponse response) {


        ResponseCookie cookie =

                ResponseCookie
                        .from(
                                COOKIE_NAME,
                                ""
                        )

                        .httpOnly(true)

                        .secure(false)

                        .path("/")

                        .maxAge(0)

                        .sameSite("Lax")

                        .build();


        response.addHeader(

                HttpHeaders.SET_COOKIE,

                cookie.toString()

        );
    }
}