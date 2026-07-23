package com.Retainly.repository;

import com.Retainly.entity.Transaction;
import com.Retainly.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;


public interface TransactionRepository
        extends JpaRepository<Transaction, Long> {


    List<Transaction>
    findByUserOrderByTransactionDateAsc(
            User user
    );

    void deleteByUser(User user);
}