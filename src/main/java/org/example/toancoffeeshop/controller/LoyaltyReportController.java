package org.example.toancoffeeshop.controller;

import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.LoyaltyOverviewResponse;
import org.example.toancoffeeshop.dto.response.TierDistributionResponse;
import org.example.toancoffeeshop.dto.response.LoyaltyEngagementResponse;
import org.example.toancoffeeshop.service.LoyaltyReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Controller for loyalty program reports (Story 25)
 */
@RestController
@RequestMapping("/api/loyalty/reports")
@RequiredArgsConstructor
public class LoyaltyReportController {

    private final LoyaltyReportService loyaltyReportService;

    // ════════════════════════════════════ Story 25 AC 25.1: Overview Dashboard ════════════════════════════════════

    /**
     * AC 25.1: Get loyalty overview dashboard
     * GET /loyalty/reports/overview → 200 OK
     * 
     * Metrics:
     * - total_members ✓
     * - active_members ✓
     * - total_points_issued ✓
     * - total_points_redeemed ✓
     * - total_points_expired ✓
     * 
     * AC 25.6 - Authorization:
     * - Chỉ user có permission LOYALTY:REPORT
     */
    @GetMapping("/overview")
    @PreAuthorize("hasAuthority('LOYALTY:REPORT')")
    public ResponseEntity<ApiResponse<LoyaltyOverviewResponse>> getOverview() {
        LoyaltyOverviewResponse response = loyaltyReportService.getOverview();
        return ResponseEntity.ok(
                ApiResponse.success("Loyalty program overview", response)
        );
    }

    // ════════════════════════════════════ Story 25 AC 25.2: Tier Distribution ════════════════════════════════════

    /**
     * AC 25.2: Get tier distribution report
     * GET /loyalty/reports/tier-distribution → 200 OK
     * 
     * Response: [{ tier: "GOLD", count: 150, percentage: 15.5 }] ✓
     */
    @GetMapping("/tier-distribution")
    @PreAuthorize("hasAuthority('LOYALTY:REPORT')")
    public ResponseEntity<ApiResponse<List<TierDistributionResponse>>> getTierDistribution() {
        List<TierDistributionResponse> response = loyaltyReportService.getTierDistribution();
        return ResponseEntity.ok(
                ApiResponse.success("Tier distribution report", response)
        );
    }

    // ════════════════════════════════════ Story 25 AC 25.3: Points Activity Report ════════════════════════════════════

    /**
     * AC 25.3: Get points activity report
     * GET /loyalty/reports/points-activity?from=2026-01-01&to=2026-03-31
     * 
     * Breakdown by: EARNED, REDEEMED, EXPIRED, ADJUSTED ✓
     * Group by: day, week, month ✓
     */
    @GetMapping("/points-activity")
    @PreAuthorize("hasAuthority('LOYALTY:REPORT')")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getPointsActivity(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "day") String groupBy) {

        Map<String, Long> response = loyaltyReportService.getPointsActivity(from, to, groupBy);
        return ResponseEntity.ok(
                ApiResponse.success("Points activity report for period " + from + " to " + to, response)
        );
    }

    // ════════════════════════════════════ Story 25 AC 25.4: Customer Engagement ════════════════════════════════════

    /**
     * AC 25.4: Get loyalty engagement metrics
     * GET /loyalty/reports/engagement → 200 OK
     * 
     * Metrics:
     * - avg_points_per_customer ✓
     * - redemption_rate ✓
     * - tier_upgrade_rate ✓
     * - tier_downgrade_rate ✓
     */
    @GetMapping("/engagement")
    @PreAuthorize("hasAuthority('LOYALTY:REPORT')")
    public ResponseEntity<ApiResponse<LoyaltyEngagementResponse>> getEngagementMetrics() {
        LoyaltyEngagementResponse response = loyaltyReportService.getEngagementMetrics();
        return ResponseEntity.ok(
                ApiResponse.success("Loyalty engagement metrics", response)
        );
    }

    // ════════════════════════════════════ Story 25 AC 25.5: Export ════════════════════════════════════

    /**
     * AC 25.5: Export report in CSV or Excel format
     * GET /loyalty/reports/export?format=csv&type=overview
     * 
     * Support export: ?format=csv or ?format=excel ✓
     */
    @GetMapping("/export")
    @PreAuthorize("hasAuthority('LOYALTY:REPORT')")
    public ResponseEntity<String> exportReport(
            @RequestParam(defaultValue = "csv") String format,
            @RequestParam(defaultValue = "overview") String type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {

        if ("csv".equalsIgnoreCase(format)) {
            LocalDate fromDate = from != null ? from : LocalDate.now().minusMonths(1);
            LocalDate toDate = to != null ? to : LocalDate.now();

            String csvContent = loyaltyReportService.exportToCsv(type, fromDate, toDate);

            return ResponseEntity.ok()
                    .contentType(MediaType.TEXT_PLAIN)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"loyalty_report_" + type + ".csv\"")
                    .body(csvContent);
        } else if ("excel".equalsIgnoreCase(format)) {
            LocalDate fromDate = from != null ? from : LocalDate.now().minusMonths(1);
            LocalDate toDate = to != null ? to : LocalDate.now();

            byte[] excelContent = loyaltyReportService.exportToExcel(type, fromDate, toDate);

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"loyalty_report_" + type + ".xlsx\"")
                    .body(new String(excelContent));
        } else {
            return ResponseEntity.badRequest()
                    .body("Unsupported format: " + format);
        }
    }
}
