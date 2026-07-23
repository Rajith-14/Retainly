package com.Retainly.config;

import com.Retainly.security.JwtAuthenticationFilter;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import jakarta.servlet.http.HttpServletResponse;

import java.util.List;


@Configuration
public class SecurityConfig {


    // =========================================================
    // DEPENDENCIES
    // =========================================================

    private final JwtAuthenticationFilter
            jwtAuthenticationFilter;

    private final GoogleOAuth2SuccessHandler
            googleOAuth2SuccessHandler;


    // =========================================================
    // CONSTRUCTOR
    // =========================================================

    public SecurityConfig(

            JwtAuthenticationFilter
                    jwtAuthenticationFilter,

            GoogleOAuth2SuccessHandler
                    googleOAuth2SuccessHandler) {


        this.jwtAuthenticationFilter =
                jwtAuthenticationFilter;


        this.googleOAuth2SuccessHandler =
                googleOAuth2SuccessHandler;
    }


    // =========================================================
    // PASSWORD ENCODER
    // =========================================================

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder();
    }


    // =========================================================
    // SECURITY FILTER CHAIN
    // =========================================================

    @Bean
    public SecurityFilterChain securityFilterChain(

            HttpSecurity http)

            throws Exception {


        http


                // =================================================
                // CORS
                // =================================================

                .cors(cors -> {

                })


                // =================================================
                // CSRF
                // =================================================
                //
                // Disabled for local development.
                //
                // IMPORTANT:
                //
                // Your JWT is stored in an HttpOnly cookie.
                // Before production, configure CSRF protection
                // instead of globally disabling it.
                //
                // =================================================

                .csrf(

                        csrf ->

                                csrf.disable()

                )


                // =================================================
                // SESSION MANAGEMENT
                // =================================================
                //
                // JWT:
                //
                // retainly_token HttpOnly cookie
                //
                // Google Sign-In:
                //
                // Spring OAuth2 temporarily needs a session
                // during the redirect process.
                //
                // Therefore use IF_REQUIRED.
                //
                // Do NOT use STATELESS here while using
                // Spring Security OAuth2 login.
                //
                // =================================================

                .sessionManagement(

                        session ->

                                session
                                        .sessionCreationPolicy(

                                                SessionCreationPolicy
                                                        .IF_REQUIRED

                                        )

                )


                // =================================================
                // AUTHORIZATION
                // =================================================

                .authorizeHttpRequests(

                        auth -> auth


                                // =================================================
                                // PUBLIC NORMAL AUTH ENDPOINTS
                                // =================================================

                                .requestMatchers(

                                        "/api/auth/signup",

                                        "/api/auth/login",

                                        "/api/auth/logout",
                                        "/api/auth/forgot-password",

                                        "/api/auth/reset-password"

                                )

                                .permitAll()


                                // =================================================
                                // GOOGLE SIGN-IN / SIGN-UP CONTROLLER
                                // =================================================
                                //
                                // Example:
                                //
                                // /api/oauth2/google/login
                                //
                                // /api/oauth2/google/signup
                                //
                                // These endpoints start Google authentication.
                                //
                                // =================================================

                                .requestMatchers(

                                        "/api/oauth2/**"

                                )

                                .permitAll()


                                // =================================================
                                // SPRING SECURITY GOOGLE OAUTH
                                // =================================================
                                //
                                // Example:
                                //
                                // /oauth2/authorization/google
                                //
                                // =================================================

                                .requestMatchers(

                                        "/oauth2/**"

                                )

                                .permitAll()


                                // =================================================
                                // SPRING GOOGLE LOGIN CALLBACK
                                // =================================================
                                //
                                // Example:
                                //
                                // /login/oauth2/code/google
                                //
                                // This is used for your existing:
                                //
                                // "Sign in with Google"
                                //
                                // =================================================

                                .requestMatchers(

                                        "/login/**"

                                )

                                .permitAll()


                                // =================================================
                                // GMAIL OAUTH CALLBACK
                                // =================================================
                                //
                                // VERY IMPORTANT
                                //
                                // This is DIFFERENT from Google Sign-In.
                                //
                                // When user clicks:
                                //
                                // Connect Gmail
                                //
                                // Google eventually redirects to:
                                //
                                // GET
                                // /api/gmail/callback
                                //
                                // Google must be able to access this endpoint.
                                //
                                // Therefore it MUST be permitAll().
                                //
                                // Security is handled using the OAuth "state"
                                // value generated by GmailService.
                                //
                                // IMPORTANT:
                                //
                                // This matcher MUST appear BEFORE:
                                //
                                // /api/gmail/**
                                //
                                // =================================================

                                .requestMatchers(

                                        "/api/gmail/callback"

                                )

                                .permitAll()


                                // =================================================
                                // ERROR ENDPOINT
                                // =================================================

                                .requestMatchers(

                                        "/error"

                                )

                                .permitAll()


                                // =================================================
                                // CURRENT AUTHENTICATED USER
                                // =================================================
                                //
                                // React ProtectedRoute calls:
                                //
                                // GET /api/auth/me
                                //
                                // Browser sends:
                                //
                                // retainly_token=eyJ...
                                //
                                // JwtAuthenticationFilter validates the JWT
                                // before this authorization rule executes.
                                //
                                // =================================================

                                .requestMatchers(

                                        "/api/auth/me"

                                )

                                .authenticated()


                                // =================================================
                                // ACCOUNT MANAGEMENT
                                // =================================================

                                .requestMatchers(

                                        "/api/auth/change-password",

                                        "/api/auth/account"

                                )

                                .authenticated()


                                // =================================================
                                // USER APIs
                                // =================================================

                                .requestMatchers(

                                        "/api/user/**"

                                )

                                .authenticated()


                                // =================================================
                                // DASHBOARD APIs
                                // =================================================

                                .requestMatchers(

                                        "/api/dashboard/**"

                                )

                                .authenticated()


                                // =================================================
                                // SUBSCRIPTION APIs
                                // =================================================
                                //
                                // Examples:
                                //
                                // GET
                                // /api/subscriptions
                                //
                                // GET
                                // /api/subscriptions/{id}
                                //
                                // POST
                                // /api/subscriptions
                                //
                                // PUT
                                // /api/subscriptions/{id}
                                //
                                // DELETE
                                // /api/subscriptions/{id}
                                //
                                // =================================================

                                .requestMatchers(

                                        "/api/subscriptions/**"

                                )

                                .authenticated()


                                // =================================================
                                // ANALYTICS APIs
                                // =================================================

                                .requestMatchers(

                                        "/api/analytics/**"

                                )

                                .authenticated()


                                // =================================================
                                // CSV / BANK STATEMENT UPLOAD
                                // =================================================
                                //
                                // Examples:
                                //
                                // POST
                                // /api/statements/upload
                                //
                                // GET
                                // /api/statements
                                //
                                // These endpoints require a logged-in user
                                // so uploaded transactions are associated
                                // with the correct Retainly user.
                                //
                                // =================================================

                                .requestMatchers(

                                        "/api/statements/**"

                                )

                                .authenticated()


                                // =================================================
                                // GMAIL PROTECTED ENDPOINTS
                                // =================================================
                                //
                                // These require the user to already be
                                // logged into Retainly.
                                //
                                //
                                // GET
                                // /api/gmail/connect
                                //
                                // Creates Google Gmail authorization URL.
                                //
                                //
                                // GET
                                // /api/gmail/status
                                //
                                // Checks Gmail connection.
                                //
                                //
                                // POST
                                // /api/gmail/scan
                                //
                                // Scans Gmail for subscription emails.
                                //
                                //
                                // DELETE
                                // /api/gmail/disconnect
                                //
                                // Disconnects Gmail.
                                //
                                //
                                // NOTE:
                                //
                                // /api/gmail/callback was already declared
                                // permitAll() ABOVE this matcher.
                                //
                                // =================================================

                                .requestMatchers(

                                        "/api/gmail/connect",

                                        "/api/gmail/status",

                                        "/api/gmail/scan",

                                        "/api/gmail/disconnect"

                                )

                                .authenticated()


                                // =================================================
                                // OPTIONAL FUTURE GMAIL ENDPOINTS
                                // =================================================
                                //
                                // Any additional Gmail API endpoints should
                                // require authentication.
                                //
                                // Because /callback was already matched above,
                                // it remains public.
                                //
                                // =================================================

                                .requestMatchers(

                                        "/api/gmail/**"

                                )

                                .authenticated()


                                // =================================================
                                // EVERYTHING ELSE
                                // =================================================
                                //
                                // During development:
                                //
                                // Allow endpoints that haven't yet been
                                // explicitly configured.
                                //
                                // For a stricter production backend,
                                // consider changing this later to:
                                //
                                // .anyRequest().authenticated()
                                //
                                // after explicitly allowing every public
                                // endpoint.
                                //
                                // =================================================

                                .anyRequest()

                                .permitAll()

                )


                // =================================================
                // API AUTH ENTRY POINT
                // =================================================
                //
                // PROBLEM THIS FIXES:
                //
                // With oauth2Login() configured, Spring Security's
                // default unauthenticated entry point redirects
                // EVERY unauthenticated request on an .authenticated()
                // route - including plain JSON API calls like
                // GET /api/auth/me and GET /api/subscriptions - with
                // a 302 to /oauth2/authorization/google.
                //
                // fetch() follows that redirect, which eventually
                // chains into accounts.google.com. The browser blocks
                // that cross-origin hop for a fetch() (it isn't a
                // full page navigation), so the request fails with a
                // generic network error instead of a clean 401. React's
                // ProtectedRoute (and any other authenticated fetch)
                // then sees "Unable to connect to the server" instead
                // of a normal 401, which is indistinguishable from the
                // backend actually being down.
                //
                // FIX:
                //
                // For any request under /api/**, always respond with
                // a plain 401 instead of redirecting to Google. The
                // OAuth2 redirect entry point stays the default for
                // everything else (e.g. the real "Continue with
                // Google" flow, which is a full browser navigation).
                //
                // =================================================

                .exceptionHandling(

                        exceptionHandling ->

                                exceptionHandling
                                        .defaultAuthenticationEntryPointFor(

                                                (request, response, authException) ->

                                                        response.sendError(

                                                                HttpServletResponse
                                                                        .SC_UNAUTHORIZED

                                                        ),

                                                request ->

                                                        request.getServletPath()
                                                                .startsWith("/api/")

                                        )

                )


                // =================================================
                // GOOGLE SIGN-IN
                // =================================================
                //
                // This handles your EXISTING:
                //
                // "Continue with Google"
                //
                // authentication flow.
                //
                // After successful Google authentication:
                //
                // GoogleOAuth2SuccessHandler
                //
                // should:
                //
                // 1. Check whether user is allowed
                // 2. Generate JWT
                // 3. Create retainly_token HttpOnly cookie
                // 4. Redirect React to dashboard
                //
                //
                // IMPORTANT:
                //
                // Gmail connection does NOT use this success
                // handler.
                //
                // Gmail has its own:
                //
                // /api/gmail/callback
                //
                // =================================================

                .oauth2Login(

                        oauth ->

                                oauth

                                        .successHandler(

                                                googleOAuth2SuccessHandler

                                        )

                )


                // =================================================
                // JWT AUTHENTICATION FILTER
                // =================================================
                //
                // Browser request:
                //
                // Cookie:
                //
                // retainly_token=eyJhbGci...
                //
                //          ↓
                //
                // JwtAuthenticationFilter
                //
                //          ↓
                //
                // Read JWT from cookie
                //
                //          ↓
                //
                // Validate signature + expiration
                //
                //          ↓
                //
                // Extract email
                //
                //          ↓
                //
                // UserRepository.findByEmail()
                //
                //          ↓
                //
                // UsernamePasswordAuthenticationToken
                //
                //          ↓
                //
                // SecurityContextHolder
                //
                //          ↓
                //
                // Protected API allowed
                //
                // =================================================

                .addFilterBefore(

                        jwtAuthenticationFilter,

                        UsernamePasswordAuthenticationFilter
                                .class

                );


        return http.build();
    }


    // =========================================================
    // CORS CONFIGURATION
    // =========================================================

    @Bean
    public CorsConfigurationSource
    corsConfigurationSource() {


        CorsConfiguration config =

                new CorsConfiguration();


        // =================================================
        // ALLOWED REACT FRONTEND
        // =================================================
        //
        // Vite:
        //
        // http://localhost:5173
        //
        // Do NOT use:
        //
        // http://localhost:5173/
        //
        // Origin does not contain trailing slash.
        //
        // =================================================

        config.setAllowedOrigins(

                List.of(

                        "http://localhost:5173"

                )

        );


        // =================================================
        // HTTP METHODS
        // =================================================

        config.setAllowedMethods(

                List.of(

                        "GET",

                        "POST",

                        "PUT",

                        "PATCH",

                        "DELETE",

                        "OPTIONS"

                )

        );


        // =================================================
        // REQUEST HEADERS
        // =================================================

        config.setAllowedHeaders(

                List.of("*")

        );


        // =================================================
        // RESPONSE HEADERS AVAILABLE TO REACT
        // =================================================
        //
        // Note:
        //
        // JavaScript cannot directly read Set-Cookie
        // for an HttpOnly cookie.
        //
        // The browser manages HttpOnly cookies
        // automatically.
        //
        // =================================================

        config.setExposedHeaders(

                List.of(

                        "Location"

                )

        );


        // =================================================
        // ALLOW COOKIES
        // =================================================
        //
        // Required for:
        //
        // retainly_token
        //
        // JSESSIONID during OAuth
        //
        //
        // React must call:
        //
        // fetch(url, {
        //
        //     credentials: "include"
        //
        // })
        //
        // =================================================

        config.setAllowCredentials(
                true
        );


        // =================================================
        // PREFLIGHT CACHE
        // =================================================
        //
        // Cache OPTIONS response for:
        //
        // 3600 seconds = 1 hour
        //
        // =================================================

        config.setMaxAge(
                3600L
        );


        // =================================================
        // REGISTER CORS FOR ALL BACKEND ENDPOINTS
        // =================================================

        UrlBasedCorsConfigurationSource source =

                new UrlBasedCorsConfigurationSource();


        source.registerCorsConfiguration(

                "/**",

                config

        );


        return source;
    }
}