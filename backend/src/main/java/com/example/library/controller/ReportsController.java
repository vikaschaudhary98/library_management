 package com.example.library.controller;

import com.example.library.model.Book;
import com.example.library.model.Loan;
import com.example.library.model.User;
import com.example.library.repository.BookRepository;
import com.example.library.repository.LoanRepository;
import com.example.library.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ReportsController {

    private final LoanRepository loanRepo;
    private final BookRepository bookRepo;
    private final UserRepository userRepo;

    @Autowired
    public ReportsController(LoanRepository loanRepo, BookRepository bookRepo, UserRepository userRepo) {
        this.loanRepo = loanRepo;
        this.bookRepo = bookRepo;
        this.userRepo = userRepo;
    }

    @GetMapping("/reports/overdue")
    public List<Map<String,Object>> overdue() {
        LocalDate today = LocalDate.now();
        List<Loan> loans = loanRepo.findAll();
        List<Map<String,Object>> out = new ArrayList<>();

        for (Loan l : loans) {
            try {
                LocalDate returnDate = l.getReturnDate();
                if (returnDate == null) continue;
                if (!returnDate.isBefore(today)) continue;

                long daysOverdue = ChronoUnit.DAYS.between(returnDate, today);

                Map<String,Object> m = new HashMap<>();
                m.put("id", l.getId());
                m.put("borrowDate", l.getBorrowDate());
                m.put("returnDate", returnDate);
                m.put("daysOverdue", daysOverdue);

                if (l.getBook() != null) {
                    Map<String,Object> bk = new HashMap<>();
                    bk.put("id", l.getBook().getId());
                    bk.put("title", l.getBook().getTitle());
                    m.put("book", bk);
                } else {
                    m.put("book", Collections.emptyMap());
                }

                if (l.getUser() != null) {
                    Map<String,Object> us = new HashMap<>();
                    us.put("id", l.getUser().getId());
                    us.put("name", l.getUser().getName());
                    m.put("user", us);
                } else {
                    m.put("user", Collections.emptyMap());
                }

                out.add(m);
            } catch (Exception ex) {
                // skip problematic record and continue
            }
        }
        return out;
    }

    @GetMapping("/reports/inventory")
    public List<Map<String,Object>> inventory() {
        List<Book> books = bookRepo.findAll();
        return books.stream().map(b -> {
            Map<String,Object> m = new HashMap<>();
            m.put("id", b.getId());
            m.put("title", b.getTitle());
            m.put("author", b.getAuthor());
            m.put("totalCopies", b.getTotalCopies());
            m.put("availableCopies", b.getAvailableCopies());
            return m;
        }).collect(Collectors.toList());
    }

    @GetMapping("/reports/fines")
    public Map<String,Object> finesSummary() {
        double totalOutstanding = 0.0;
        double totalCollected = 0.0;

        List<Loan> loans = loanRepo.findAll();
        for (Loan l : loans) {
            try {
                // defensive: call getFineAmount() only if present in your model
                Double fine = null;
                try { fine = l.getFineAmount(); } catch (Throwable t) { /* method might not exist */ }
                if (fine == null) continue;
                if (fine > 0) totalOutstanding += fine;
            } catch (Throwable t) {
                // ignore problematic loan
            }
        }

        Map<String,Object> res = new HashMap<>();
        res.put("totalOutstanding", totalOutstanding);
        res.put("totalCollected", totalCollected);
        return res;
    }

    // ---------- NEW: transactions endpoint under reports ----------
    @GetMapping("/reports/transactions")
    public List<Map<String,Object>> reportsTransactions() {
        List<Loan> loans = loanRepo.findAll();
        List<Map<String,Object>> out = new ArrayList<>();

        for (Loan l : loans) {
            try {
                Map<String,Object> m = new HashMap<>();
                m.put("id", l.getId());

                if (l.getBook() != null) {
                    Map<String,Object> bk = new HashMap<>();
                    bk.put("id", l.getBook().getId());
                    bk.put("title", l.getBook().getTitle());
                    m.put("book", bk);
                } else {
                    m.put("book", Collections.emptyMap());
                }

                if (l.getUser() != null) {
                    Map<String,Object> us = new HashMap<>();
                    us.put("id", l.getUser().getId());
                    us.put("name", l.getUser().getName());
                    m.put("user", us);
                } else {
                    m.put("user", Collections.emptyMap());
                }

                // status: try to read safely
                try { m.put("status", l.getStatus()); } catch(Throwable t) { m.put("status",""); }

                out.add(m);
            } catch (Exception ex) {
                // ignore single record failure
            }
        }
        return out;
    }
}
