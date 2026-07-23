package com.Retainly.repository;


import com.Retainly.entity.User;
import com.Retainly.entity.UserBudget;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;


public interface UserBudgetRepository
        extends JpaRepository<UserBudget, Long> {


    Optional<UserBudget>
    findByUser(

            User user

    );

}