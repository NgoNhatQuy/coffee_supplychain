package org.example.toancoffeeshop.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

/**
 * Global loyalty configuration for point rules and expiration
 */
@Entity
@Table(name = "loyalty_config")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class LoyaltyConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Points earning rule: 1 point per X VND (e.g., 10000 VND = 1 point)
    @Column(name = "points_per_currency", nullable = false)
    @Builder.Default
    private Integer pointsPerCurrency = 10000;

    // Minimum order amount to earn points
    @Column(name = "min_order_amount", nullable = false)
    @Builder.Default
    private Integer minOrderAmount = 0;

    // Excluded categories (JSON format: category IDs separated by comma)
    @Column(name = "excluded_categories", columnDefinition = "TEXT")
    private String excludedCategories;

    // Points expiration: default 12 months
    @Column(name = "expiration_months", nullable = false)
    @Builder.Default
    private Integer expirationMonths = 12;

    // Tier evaluation period: default 12 months
    @Column(name = "evaluation_period_months", nullable = false)
    @Builder.Default
    private Integer evaluationPeriodMonths = 12;

    // Enable/disable loyalty program
    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @LastModifiedDate
    @Column(name = "last_updated")
    private LocalDateTime lastUpdated;
}
