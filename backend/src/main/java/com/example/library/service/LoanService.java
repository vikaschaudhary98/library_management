 package com.example.library.service;

import com.example.library.model.Book;
import com.example.library.model.Loan;
import com.example.library.model.User;
import com.example.library.repository.BookRepository;
import com.example.library.repository.LoanRepository;
import com.example.library.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

@Service
public class LoanService {

    private final LoanRepository loanRepo;
    private final BookRepository bookRepo;
    private final UserRepository userRepo;

    @Autowired
    public LoanService(LoanRepository loanRepo, BookRepository bookRepo, UserRepository userRepo) {
        this.loanRepo = loanRepo;
        this.bookRepo = bookRepo;
        this.userRepo = userRepo;
    }


    public Loan issueBook(Long bookId, Long userId, LocalDate requestedReturnDate) {
        Book book = bookRepo.findById(bookId).orElseThrow(() -> new IllegalStateException("Book not found"));
        User user = userRepo.findById(userId).orElseThrow(() -> new IllegalStateException("User not found"));

        if (book.getAvailableCopies() == null || book.getAvailableCopies() <= 0) {
            throw new IllegalStateException("No copies available");
        }

        LocalDate today = LocalDate.now();
        if (requestedReturnDate == null) requestedReturnDate = today.plusDays(15);
        if (requestedReturnDate.isBefore(today)) throw new IllegalStateException("Return date cannot be before today");
        long diff = ChronoUnit.DAYS.between(today, requestedReturnDate);
        if (diff > 15) throw new IllegalStateException("Return date cannot be more than 15 days from issue");

     
        book.setAvailableCopies(book.getAvailableCopies() - 1);
        bookRepo.save(book);

        Loan loan = new Loan();
        loan.setBook(book);
        loan.setUser(user);
        loan.setBorrowDate(today);
        loan.setReturnDate(null);
        loan.setSerialNo("SN" + System.currentTimeMillis());
        loan.setFineAmount(0.0);
        loan.setFinePaid(false);
        loan.setStatus("ACTIVE");

        return loanRepo.save(loan);
    }

   
    public Loan returnBook(Long loanId, String serialNo, LocalDate returnDate) {
        Loan loan = loanRepo.findById(loanId).orElseThrow(() -> new IllegalStateException("Loan not found"));
        if (loan.getReturnDate() != null) throw new IllegalStateException("Book already returned");
        if (loan.getSerialNo() == null || !loan.getSerialNo().equals(serialNo)) {
            throw new IllegalStateException("Invalid serial number");
        }

        loan.setReturnDate(returnDate != null ? returnDate : LocalDate.now());

        LocalDate expected = loan.getBorrowDate().plusDays(15);
        if (loan.getReturnDate().isAfter(expected)) {
            long daysLate = ChronoUnit.DAYS.between(expected, loan.getReturnDate());
            double fine = daysLate * 10.0;
            loan.setFineAmount(fine);
            loan.setFinePaid(false);
        } else {
            loan.setFineAmount(0.0);
            loan.setFinePaid(true);
        }

        loan.setStatus("RETURNED");
        return loanRepo.save(loan);
    }

 
    public Loan payFine(Long loanId) {
        Loan loan = loanRepo.findById(loanId).orElseThrow(() -> new IllegalStateException("Loan not found"));
        if (!"RETURNED".equals(loan.getStatus())) {
            
        }
        loan.setFinePaid(true);
        loan.setStatus("COMPLETED");

        Book book = loan.getBook();
        if (book != null) {
            Integer avail = book.getAvailableCopies() == null ? 0 : book.getAvailableCopies();
            book.setAvailableCopies(avail + 1);
            bookRepo.save(book);
        }

        return loanRepo.save(loan);
    }
}
