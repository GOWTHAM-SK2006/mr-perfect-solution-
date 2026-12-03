package com.mrperfectsolutions.care.service;

import com.mrperfectsolutions.care.domain.entity.TicketSequence;
import com.mrperfectsolutions.care.repository.TicketSequenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;
import java.time.ZoneId;

@Service
public class TicketNumberService {

    private final TicketSequenceRepository ticketSequenceRepository;

    public TicketNumberService(TicketSequenceRepository ticketSequenceRepository) {
        this.ticketSequenceRepository = ticketSequenceRepository;
    }

    @Transactional
    public String generateNextTicketId() {
        int currentYear = Year.now(ZoneId.of("Asia/Kolkata")).getValue();
        ticketSequenceRepository.initYearIfAbsent(currentYear);
        TicketSequence seq = ticketSequenceRepository.findByYearForUpdate(currentYear)
                .orElseThrow(() -> new IllegalStateException("Ticket sequence row missing for year " + currentYear));
        long next = seq.getLastSeq() + 1;
        seq.setLastSeq(next);
        ticketSequenceRepository.save(seq);
        return String.format("MPS-%d-%05d", currentYear, next);
    }
}
