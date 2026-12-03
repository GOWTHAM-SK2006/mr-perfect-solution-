package com.mrperfectsolutions.care.repository;

import com.mrperfectsolutions.care.domain.entity.TicketSequence;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface TicketSequenceRepository extends JpaRepository<TicketSequence, Integer> {

    @Modifying
    @Query(value = "INSERT INTO ticket_sequences (year_val, last_seq) VALUES (:yearVal, 0) ON CONFLICT (year_val) DO NOTHING", nativeQuery = true)
    void initYearIfAbsent(@Param("yearVal") int yearVal);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM TicketSequence t WHERE t.yearVal = :yearVal")
    Optional<TicketSequence> findByYearForUpdate(@Param("yearVal") int yearVal);
}
