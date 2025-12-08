 package com.example.library.controller;

import com.example.library.model.Loan;
import com.example.library.repository.LoanRepository;
import com.example.library.service.LoanService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/loans")
@CrossOrigin(origins = "*")
public class LoanController {

    private final LoanService loanService;
    private final LoanRepository loanRepo;

    @Autowired
    public LoanController(LoanService loanService, LoanRepository loanRepo) {
        this.loanService = loanService;
        this.loanRepo = loanRepo;
    }

    @GetMapping
    public List<Loan> all() { return loanRepo.findAll(); }

    @PostMapping("/issue")
    public ResponseEntity<?> issue(@RequestParam Long bookId,
                                   @RequestParam Long userId,
                                   @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate returnDate) {
        try {
            Loan loan = loanService.issueBook(bookId, userId, returnDate);
            return ResponseEntity.ok(loan);
        } catch (IllegalStateException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PostMapping("/return")
    public ResponseEntity<?> returnBook(@RequestParam Long loanId,
                                        @RequestParam String serialNo,
                                        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate returnDate) {
        try {
            Loan loan = loanService.returnBook(loanId, serialNo, returnDate);
            return ResponseEntity.ok(loan);
        } catch (IllegalStateException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PostMapping("/{id}/payFine")
    public ResponseEntity<?> payFine(@PathVariable Long id) {
        try {
            Loan loan = loanService.payFine(id);
            return ResponseEntity.ok(loan);
        } catch (IllegalStateException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }
}
