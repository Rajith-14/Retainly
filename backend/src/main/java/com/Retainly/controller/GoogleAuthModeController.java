package com.Retainly.controller;


import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

import java.io.IOException;

@Controller
public class GoogleAuthModeController {


    // =========================
    // GOOGLE LOGIN
    // =========================

    @GetMapping(
            "/api/oauth2/google/login"
    )
    public void googleLogin(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException {

        request.getSession()
                .setAttribute(
                        "GOOGLE_AUTH_MODE",
                        "LOGIN"
                );

        response.sendRedirect(
                "/oauth2/authorization/google"
        );
    }


    // =========================
    // GOOGLE SIGNUP
    // =========================

    @GetMapping(
            "/api/oauth2/google/signup"
    )
    public void googleSignup(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException {

        request.getSession()
                .setAttribute(
                        "GOOGLE_AUTH_MODE",
                        "SIGNUP"
                );

        response.sendRedirect(
                "/oauth2/authorization/google"
        );
    }
}