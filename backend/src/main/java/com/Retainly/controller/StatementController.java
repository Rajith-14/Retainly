package com.Retainly.controller;

import com.Retainly.service.StatementService;

import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import org.springframework.web.multipart.MultipartFile;

import java.security.Principal;

import java.util.Map;


@RestController

@RequestMapping("/api/statements")

public class StatementController {


    private final StatementService
            statementService;


    public StatementController(

            StatementService
                    statementService) {

        this.statementService =
                statementService;
    }


    @PostMapping("/upload")

    public ResponseEntity<?> upload(

            @RequestParam("file")
            MultipartFile file,

            Principal principal) {


        try {


            if (principal == null) {

                return ResponseEntity
                        .status(401)
                        .body(

                                Map.of(

                                        "message",

                                        "Not authenticated"

                                )

                        );
            }


            if (file == null ||
                    file.isEmpty()) {

                return ResponseEntity
                        .badRequest()
                        .body(

                                Map.of(

                                        "message",

                                        "Please select a CSV file"

                                )

                        );
            }


            String filename =
                    file.getOriginalFilename();


            if (filename == null ||

                    !filename
                            .toLowerCase()
                            .endsWith(".csv")) {


                return ResponseEntity
                        .badRequest()
                        .body(

                                Map.of(

                                        "message",

                                        "Only CSV files are currently supported"

                                )

                        );
            }


            int imported =

                    statementService
                            .processCsv(

                                    file,

                                    principal

                            );


            return ResponseEntity.ok(

                    Map.of(

                            "message",

                            "Statement processed successfully",

                            "transactionsImported",

                            imported

                    )

            );


        } catch (Exception exception) {


            exception.printStackTrace();


            return ResponseEntity
                    .badRequest()
                    .body(

                            Map.of(

                                    "message",

                                    exception
                                            .getMessage()

                            )

                    );
        }
    }
}
