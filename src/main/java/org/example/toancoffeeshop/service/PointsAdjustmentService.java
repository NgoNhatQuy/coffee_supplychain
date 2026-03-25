package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.PointsAdjustmentRequest;
import org.example.toancoffeeshop.dto.response.PointsHistoryResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service for managing points adjustments (Story 24)
 */
public interface PointsAdjustmentService {

    // ── Points Adjustment ──
    PointsHistoryResponse adjustPoints(Long customerId, PointsAdjustmentRequest request, String email);
    
    // ── Points History ──
    Page<PointsHistoryResponse> getPointsHistory(Long customerId, Pageable pageable);

    // ── Recent Activity Feed (admin dashboard) ──
    Page<PointsHistoryResponse> getRecentPointsHistory(Pageable pageable);

    // ── Customer self points history ──
    Page<PointsHistoryResponse> getMyPointsHistory(String email, Pageable pageable);
}
