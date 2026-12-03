package com.mrperfectsolutions.care.security;

import com.mrperfectsolutions.care.exception.TooManyRequestsException;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RateLimitService {

    private final Map<String, Deque<Long>> windows = new ConcurrentHashMap<>();

    public void checkLimit(String bucketKey, int maxPerMinute, String errorMessage) {
        long nowMs = Instant.now().toEpochMilli();
        long cutoffMs = nowMs - 60_000L;

        Deque<Long> timestamps = windows.computeIfAbsent(bucketKey, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() < cutoffMs) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxPerMinute) {
                throw new TooManyRequestsException(errorMessage);
            }
            timestamps.addLast(nowMs);
        }
    }
}
