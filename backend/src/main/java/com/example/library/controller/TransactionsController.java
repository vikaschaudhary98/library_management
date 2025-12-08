package com.example.library.controller;

import com.example.library.model.Loan;
import com.example.library.repository.LoanRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = "*")
public class TransactionsController {

    private final LoanRepository loanRepo;

    @Autowired
    public TransactionsController(LoanRepository loanRepo) { this.loanRepo = loanRepo; }

    // return all loans (transactions)
    @GetMapping
    public List<Loan> all() { return loanRepo.findAll(); }
}
