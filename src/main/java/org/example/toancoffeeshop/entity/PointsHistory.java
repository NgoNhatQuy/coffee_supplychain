package org.example.toancoffeeshop.entity;

import jakarta.persistence.*;
import lombok.*;
import org.example.toancoffeeshop.enums.PointsAdjustmentType;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

/**
 * Audit trail for all points adjustments (Story 24 AC 24.3)
 */
@Entity
@Table(name = "points_history")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
@EntityListeners(AuditingEntityListener.class)
public class PointsHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "loyalty_account_id", nullable = false)
    private LoyaltyAccount loyaltyAccount;

    // Type of adjustment: ADD, DEDUCT, EARN, REDEEM, EXPIRE (AC 24.1, 24.2)
    @Enumerated(EnumType.STRING)
    @Column(name = "adjustment_type", nullable = false)
    private PointsAdjustmentType adjustmentType;

    // Points amount changed
    @Column(name = "points_amount", nullable = false)
    private Integer pointsAmount;

    // Previous points balance
    @Column(name = "previous_balance", nullable = false)
    private Integer previousBalance;

    // New points balance after adjustment
    @Column(name = "new_balance", nullable = false)
    private Integer newBalance;

    // Reason for adjustment (AC 24.3 - min 10 characters)
    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    // User who made the adjustment (AC 24.3)
    @Column(name = "adjusted_by", length = 100)
    private String adjustedBy;

    // Related order ID (if applicable)
    @Column(name = "order_id")
    private Long orderId;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
