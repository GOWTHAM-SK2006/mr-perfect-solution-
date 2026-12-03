package com.mrperfectsolutions.care.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "ticket_sequences")
public class TicketSequence {

    @Id
    @Column(name = "year_val", nullable = false)
    private Integer yearVal;

    @Column(name = "last_seq", nullable = false)
    private Long lastSeq = 0L;

    public TicketSequence() {}

    public TicketSequence(Integer yearVal, Long lastSeq) {
        this.yearVal = yearVal;
        this.lastSeq = lastSeq;
    }

    public Integer getYearVal() { return yearVal; }
    public void setYearVal(Integer yearVal) { this.yearVal = yearVal; }
    public Long getLastSeq() { return lastSeq; }
    public void setLastSeq(Long lastSeq) { this.lastSeq = lastSeq; }
}
