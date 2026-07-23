package com.Retainly.controller;


import com.Retainly.dto.BudgetRequest;

import com.Retainly.entity.User;
import com.Retainly.entity.UserBudget;

import com.Retainly.repository.UserBudgetRepository;
import com.Retainly.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

import java.security.Principal;

import java.util.LinkedHashMap;
import java.util.Map;


// =====================================================
// GET  /api/profile/budget   -> current monthly budget
// PUT  /api/profile/budget   -> create/update it
//
// Mirrors the shape the frontend already expects, once
// the localStorage-based budget in Insights.jsx is
// swapped for a real API call:
//
//   { "budget": 3000 }        (or "budget": null if unset)
// =====================================================
@RestController
@RequestMapping("/api/profile/budget")
public class BudgetController {


    private final UserBudgetRepository
            userBudgetRepository;

    private final UserRepository
            userRepository;


    public BudgetController(

            UserBudgetRepository
                    userBudgetRepository,

            UserRepository
                    userRepository) {


        this.userBudgetRepository =
                userBudgetRepository;

        this.userRepository =
                userRepository;
    }


    // =====================================================
    // GET CURRENT BUDGET
    // =====================================================

    @GetMapping
    public ResponseEntity<?> getBudget(

            Principal principal) {


        User user =
                getAuthenticatedUser(
                        principal
                );


        BigDecimal amount =

                userBudgetRepository

                        .findByUser(
                                user
                        )

                        .map(
                                UserBudget::getAmount
                        )

                        .orElse(null);


        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put(
                "budget",
                amount
        );

        return ResponseEntity.ok(
                response
        );
    }


    // =====================================================
    // CREATE / UPDATE BUDGET
    // =====================================================

    @PutMapping
    public ResponseEntity<?> updateBudget(

            @RequestBody
            BudgetRequest request,

            Principal principal) {


        User user =
                getAuthenticatedUser(
                        principal
                );


        if (request == null ||

                request.getAmount() == null ||

                request.getAmount()
                        .compareTo(BigDecimal.ZERO) <= 0) {


            return ResponseEntity

                    .badRequest()

                    .body(

                            Map.of(

                                    "message",

                                    "Budget must be a positive amount"

                            )

                    );
        }


        UserBudget budget =

                userBudgetRepository

                        .findByUser(
                                user
                        )

                        .orElseGet(
                                UserBudget::new
                        );


        budget.setUser(user);

        budget.setAmount(
                request.getAmount()
        );


        userBudgetRepository.save(
                budget
        );


        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put(
                "budget",
                budget.getAmount()
        );

        response.put(
                "message",
                "Budget saved"
        );

        return ResponseEntity.ok(
                response
        );
    }


    // =====================================================
    // DELETE BUDGET (reset back to "not set")
    // =====================================================

    @DeleteMapping
    public ResponseEntity<?> deleteBudget(

            Principal principal) {


        User user =
                getAuthenticatedUser(
                        principal
                );


        userBudgetRepository

                .findByUser(
                        user
                )

                .ifPresent(

                        userBudgetRepository::delete

                );


        return ResponseEntity.ok(

                Map.of(
                        "message",
                        "Budget cleared"
                )

        );
    }


    // =====================================================
    // GET AUTHENTICATED USER
    //
    // Same pattern as SubscriptionController — kept local
    // rather than shared, to match the existing codebase.
    // =====================================================

    private User getAuthenticatedUser(

            Principal principal) {


        if (principal == null) {

            throw new UnauthorizedException(

                    "Not authenticated"

            );
        }


        String email =
                principal.getName();


        if (email == null ||
                email.isBlank()) {

            throw new UnauthorizedException(

                    "Authenticated user email is missing"

            );
        }


        email =
                email
                        .trim()
                        .toLowerCase();


        return userRepository
                .findByEmail(
                        email
                )

                .orElseThrow(

                        () ->

                                new UnauthorizedException(

                                        "Authenticated user not found"

                                )

                );
    }


    // =====================================================
    // HANDLE 401 AUTHENTICATION ERRORS
    // =====================================================

    @ExceptionHandler(
            UnauthorizedException.class
    )
    public ResponseEntity<?>
    handleUnauthorized(

            UnauthorizedException exception) {


        return ResponseEntity
                .status(
                        HttpStatus.UNAUTHORIZED
                )

                .body(

                        Map.of(

                                "success",
                                false,

                                "message",
                                exception.getMessage()

                        )

                );
    }


    // =====================================================
    // LOCAL EXCEPTION CLASS
    // =====================================================

    private static class UnauthorizedException
            extends RuntimeException {


        public UnauthorizedException(

                String message) {

            super(message);
        }
    }
}