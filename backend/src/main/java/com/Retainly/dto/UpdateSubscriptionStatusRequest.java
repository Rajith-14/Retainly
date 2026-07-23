package com.Retainly.dto;

public class UpdateSubscriptionStatusRequest {

    private String status;


    public UpdateSubscriptionStatusRequest() {
    }


    public UpdateSubscriptionStatusRequest(
            String status
    ) {

        this.status = status;

    }


    public String getStatus() {

        return status;

    }


    public void setStatus(
            String status
    ) {

        this.status = status;

    }

}