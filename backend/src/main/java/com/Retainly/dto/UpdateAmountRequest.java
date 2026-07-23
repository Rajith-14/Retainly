package com.Retainly.dto;


import java.math.BigDecimal;


public class UpdateAmountRequest {


    private BigDecimal amount;


    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

}