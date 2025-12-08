 package com.example.library.repository;

import com.example.library.model.Loan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface LoanRepository extends JpaRepository<Loan, Long> {
    @Query("select l from Loan l where l.status = 'ACTIVE' or l.status = 'RETURNED'")
    List<Loan> findActiveOrReturned();

    @Query("select l from Loan l where l.returnDate is null and l.borrowDate < ?1")
    List<Loan> findBorrowedBefore(java.time.LocalDate date);
}
