package com.Retainly.controller;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/home")
@CrossOrigin(origins = "http://localhost:5173")
public class HomeController {

    @GetMapping
    public String home() {
        return "Backend connected successfully";
    }
}
