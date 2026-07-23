package com.Retainly.controller;

import com.Retainly.entity.Subscription;
import com.Retainly.entity.User;

import com.Retainly.repository.SubscriptionRepository;
import com.Retainly.repository.UserRepository;

import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

import java.security.Principal;

import java.util.*;


@RestController

@RequestMapping("/api/analytics")

public class AnalyticsController {


    private final SubscriptionRepository
            subscriptionRepository;

    private final UserRepository
            userRepository;


    public AnalyticsController(

            SubscriptionRepository
                    subscriptionRepository,

            UserRepository
                    userRepository) {


        this.subscriptionRepository =
                subscriptionRepository;

        this.userRepository =
                userRepository;
    }


    @GetMapping

    public ResponseEntity<?> analytics(

            Principal principal) {


        User user =

                userRepository
                        .findByEmail(
                                principal.getName()
                        )

                        .orElseThrow();


        List<Subscription> subscriptions =

                subscriptionRepository
                        .findByUserOrderByAmountDesc(
                                user
                        );


        Map<String, BigDecimal> totals =
                new LinkedHashMap<>();


        for (Subscription subscription
                : subscriptions) {


            /*
             * Subscription.amount is nullable in the schema,
             * but a subscription with no known price is not
             * useful to show or count here - it would either
             * NPE inside Map.merge() (its value argument can
             * never be null) or, if defaulted to zero, make a
             * category look artificially small or appear with
             * a misleading ₹0 total.
             *
             * New Gmail detections can no longer produce a
             * priceless subscription (see GmailService), but
             * older rows saved before that fix may still have
             * a null amount here - skip them.
             */

            if (subscription.getAmount() == null) {

                continue;
            }


            String category =

                    subscription.getCategory()
                            == null

                            ? "Other"

                            : subscription
                            .getCategory();


            totals.merge(

                    category,

                    subscription.getAmount(),

                    BigDecimal::add

            );
        }


        String[] colors = {

                "#8D6DF0",

                "#CFF23A",

                "#15161A",

                "#DCDAD3",

                "#B8A7F0"

        };


        List<Map<String, Object>>
                categories =

                new ArrayList<>();


        int index = 0;


        for (

                Map.Entry<
                        String,
                        BigDecimal
                        > entry

                : totals.entrySet()

        ) {


            categories.add(

                    Map.of(

                            "label",
                            entry.getKey(),

                            "value",
                            entry.getValue(),

                            "color",

                            colors[
                                    index
                                            %
                                            colors.length
                                    ]

                    )

            );


            index++;
        }


        return ResponseEntity.ok(

                Map.of(

                        "categories",
                        categories

                )

        );
    }
}