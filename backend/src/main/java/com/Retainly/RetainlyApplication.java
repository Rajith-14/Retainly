package com.Retainly;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class RetainlyApplication {

	public static void main(String[] args) {
		SpringApplication.run(RetainlyApplication.class, args);
	}

}
