package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.response.LoyaltyOverviewResponse;
import org.example.toancoffeeshop.dto.response.TierDistributionResponse;
import org.example.toancoffeeshop.dto.response.LoyaltyEngagementResponse;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Service for generating loyalty reports (Story 25)
 */
public interface LoyaltyReportService {

    // ── Overview ──
    LoyaltyOverviewResponse getOverview();

    // ── Tier Distribution ──
    List<TierDistributionResponse> getTierDistribution();

    // ── Points Activity ──
    Map<String, Long> getPointsActivity(LocalDate from, LocalDate to, String groupBy);

    // ── Engagement Metrics ──
    LoyaltyEngagementResponse getEngagementMetrics();

    // ── Export ──
    String exportToCsv(String reportType, LocalDate from, LocalDate to);
    byte[] exportToExcel(String reportType, LocalDate from, LocalDate to);
}
