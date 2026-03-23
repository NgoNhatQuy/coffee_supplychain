package org.example.toancoffeeshop.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.log4j.Log4j2;
import org.example.toancoffeeshop.dto.response.LoyaltyOverviewResponse;
import org.example.toancoffeeshop.dto.response.TierDistributionResponse;
import org.example.toancoffeeshop.dto.response.LoyaltyEngagementResponse;
import org.example.toancoffeeshop.entity.LoyaltyAccount;
import org.example.toancoffeeshop.entity.PointsHistory;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.example.toancoffeeshop.enums.PointsAdjustmentType;
import org.example.toancoffeeshop.repository.LoyaltyAccountRepository;
import org.example.toancoffeeshop.repository.PointsHistoryRepository;
import org.example.toancoffeeshop.service.LoyaltyReportService;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Log4j2
@Transactional(readOnly = true)
public class LoyaltyReportServiceImpl implements LoyaltyReportService {

    private final LoyaltyAccountRepository loyaltyAccountRepository;
    private final PointsHistoryRepository pointsHistoryRepository;

    // AC 25.1: Overview Dashboard
    @Override
    public LoyaltyOverviewResponse getOverview() {
        List<LoyaltyAccount> allAccounts = loyaltyAccountRepository.findAll();
        List<PointsHistory> allHistory = pointsHistoryRepository.findAll();

        long totalMembers = allAccounts.size();
        
        // Count active members (with points > 0)
        long activeMembers = allAccounts.stream()
                .filter(acc -> acc.getPoints() > 0)
                .count();

        // Sum points by type
        long totalPointsIssued = allHistory.stream()
                .filter(h -> h.getAdjustmentType() == PointsAdjustmentType.EARN ||
                        h.getAdjustmentType() == PointsAdjustmentType.ADD)
                .mapToLong(PointsHistory::getPointsAmount)
                .sum();

        long totalPointsRedeemed = allHistory.stream()
                .filter(h -> h.getAdjustmentType() == PointsAdjustmentType.REDEEM)
                .mapToLong(PointsHistory::getPointsAmount)
                .sum();

        long totalPointsExpired = allHistory.stream()
                .filter(h -> h.getAdjustmentType() == PointsAdjustmentType.EXPIRE)
                .mapToLong(PointsHistory::getPointsAmount)
                .sum();

        return LoyaltyOverviewResponse.builder()
                .totalMembers(totalMembers)
                .activeMembers(activeMembers)
                .totalPointsIssued(totalPointsIssued)
                .totalPointsRedeemed(totalPointsRedeemed)
                .totalPointsExpired(totalPointsExpired)
                .build();
    }

    // AC 25.2: Tier Distribution
    @Override
    public List<TierDistributionResponse> getTierDistribution() {
        List<LoyaltyAccount> allAccounts = loyaltyAccountRepository.findAll();
        long totalMembers = allAccounts.size();

        // Group by tier and count
        Map<LoyaltyTier, Long> tierCounts = allAccounts.stream()
                .collect(Collectors.groupingBy(LoyaltyAccount::getTier, Collectors.counting()));

        // Build response
        List<TierDistributionResponse> response = new ArrayList<>();
        for (LoyaltyTier tier : LoyaltyTier.values()) {
            long count = tierCounts.getOrDefault(tier, 0L);
            double percentage = totalMembers > 0 ? (count * 100.0 / totalMembers) : 0;

            response.add(TierDistributionResponse.builder()
                    .tier(tier.getDisplayName())
                    .count(count)
                    .percentage(Math.round(percentage * 100.0) / 100.0) // Round to 2 decimals
                    .build());
        }

        return response;
    }

    // AC 25.3: Points Activity Report
    @Override
    public Map<String, Long> getPointsActivity(LocalDate from, LocalDate to, String groupBy) {
        LocalDateTime fromDateTime = from.atStartOfDay();
        LocalDateTime toDateTime = to.atTime(23, 59, 59);

        List<PointsHistory> history = pointsHistoryRepository.findByCreatedAtBetween(fromDateTime, toDateTime, 
                PageRequest.of(0, Integer.MAX_VALUE)).getContent();

        Map<String, Long> activity = new LinkedHashMap<>();

        if ("day".equalsIgnoreCase(groupBy)) {
            // Group by day
            activity = history.stream()
                    .collect(Collectors.groupingBy(
                            h -> h.getCreatedAt().toLocalDate().toString(),
                            LinkedHashMap::new,
                            Collectors.summingLong(PointsHistory::getPointsAmount)
                    ));
        } else if ("week".equalsIgnoreCase(groupBy)) {
            // Group by week
            activity = history.stream()
                    .collect(Collectors.groupingBy(
                            h -> {
                                LocalDate date = h.getCreatedAt().toLocalDate();
                                int weekOfYear = date.getDayOfYear() / 7;
                                return date.getYear() + "-W" + weekOfYear;
                            },
                            LinkedHashMap::new,
                            Collectors.summingLong(PointsHistory::getPointsAmount)
                    ));
        } else if ("month".equalsIgnoreCase(groupBy)) {
            // Group by month
            activity = history.stream()
                    .collect(Collectors.groupingBy(
                            h -> {
                                LocalDate date = h.getCreatedAt().toLocalDate();
                                return YearMonth.of(date.getYear(), date.getMonth()).toString();
                            },
                            LinkedHashMap::new,
                            Collectors.summingLong(PointsHistory::getPointsAmount)
                    ));
        }

        log.info("Points activity report generated for period {} to {} grouped by {}", from, to, groupBy);
        return activity;
    }

    // AC 25.4: Customer Engagement
    @Override
    public LoyaltyEngagementResponse getEngagementMetrics() {
        List<LoyaltyAccount> allAccounts = loyaltyAccountRepository.findAll();
        List<PointsHistory> allHistory = pointsHistoryRepository.findAll();

        // Calculate average points per customer
        double avgPointsPerCustomer = allAccounts.isEmpty() ? 0 :
                allAccounts.stream()
                        .mapToInt(LoyaltyAccount::getPoints)
                        .average()
                        .orElse(0);

        // Calculate redemption rate
        long totalPointsIssued = allHistory.stream()
                .filter(h -> h.getAdjustmentType() == PointsAdjustmentType.EARN ||
                        h.getAdjustmentType() == PointsAdjustmentType.ADD)
                .mapToLong(PointsHistory::getPointsAmount)
                .sum();

        long totalPointsRedeemed = allHistory.stream()
                .filter(h -> h.getAdjustmentType() == PointsAdjustmentType.REDEEM)
                .mapToLong(PointsHistory::getPointsAmount)
                .sum();

        double redemptionRate = totalPointsIssued > 0 ?
                (totalPointsRedeemed * 100.0 / totalPointsIssued) : 0;

        // For now, tier upgrade/downgrade rates are 0 (would need tier change history tracking)
        double tierUpgradeRate = 0;
        double tierDowngradeRate = 0;

        return LoyaltyEngagementResponse.builder()
                .avgPointsPerCustomer(Math.round(avgPointsPerCustomer * 100.0) / 100.0)
                .redemptionRate(Math.round(redemptionRate * 100.0) / 100.0)
                .tierUpgradeRate(tierUpgradeRate)
                .tierDowngradeRate(tierDowngradeRate)
                .build();
    }

    // AC 25.5: Export to CSV
    @Override
    public String exportToCsv(String reportType, LocalDate from, LocalDate to) {
        StringBuilder csv = new StringBuilder();

        if ("overview".equalsIgnoreCase(reportType)) {
            LoyaltyOverviewResponse overview = getOverview();
            csv.append("Loyalty Program Overview Report\n");
            csv.append("Generated: ").append(LocalDateTime.now()).append("\n\n");
            csv.append("Metric,Value\n");
            csv.append("Total Members,").append(overview.getTotalMembers()).append("\n");
            csv.append("Active Members,").append(overview.getActiveMembers()).append("\n");
            csv.append("Total Points Issued,").append(overview.getTotalPointsIssued()).append("\n");
            csv.append("Total Points Redeemed,").append(overview.getTotalPointsRedeemed()).append("\n");
            csv.append("Total Points Expired,").append(overview.getTotalPointsExpired()).append("\n");

        } else if ("tier-distribution".equalsIgnoreCase(reportType)) {
            List<TierDistributionResponse> distribution = getTierDistribution();
            csv.append("Tier Distribution Report\n");
            csv.append("Generated: ").append(LocalDateTime.now()).append("\n\n");
            csv.append("Tier,Count,Percentage\n");
            for (TierDistributionResponse tier : distribution) {
                csv.append(tier.getTier()).append(",")
                        .append(tier.getCount()).append(",")
                        .append(tier.getPercentage()).append("%\n");
            }

        } else if ("engagement".equalsIgnoreCase(reportType)) {
            LoyaltyEngagementResponse engagement = getEngagementMetrics();
            csv.append("Loyalty Engagement Report\n");
            csv.append("Generated: ").append(LocalDateTime.now()).append("\n\n");
            csv.append("Metric,Value\n");
            csv.append("Avg Points Per Customer,").append(engagement.getAvgPointsPerCustomer()).append("\n");
            csv.append("Redemption Rate,").append(engagement.getRedemptionRate()).append("%\n");
            csv.append("Tier Upgrade Rate,").append(engagement.getTierUpgradeRate()).append("%\n");
            csv.append("Tier Downgrade Rate,").append(engagement.getTierDowngradeRate()).append("%\n");
        }

        return csv.toString();
    }

    // AC 25.5: Export to Excel (stub for future implementation)
    @Override
    public byte[] exportToExcel(String reportType, LocalDate from, LocalDate to) {
        // TODO: Implement Excel export using Apache POI or similar library
        log.warn("Excel export not yet implemented");
        return new byte[0];
    }
}
