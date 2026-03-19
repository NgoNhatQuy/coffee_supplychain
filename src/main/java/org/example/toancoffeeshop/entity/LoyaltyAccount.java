package org.example.toancoffeeshop.entity;

import jakarta.persistence.*;
import lombok.*;
import org.example.toancoffeeshop.enums.LoyaltyTier;

import java.math.BigDecimal;

@Entity
@Table(name = "loyalty_accounts")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class LoyaltyAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "customer_id", nullable = false, unique = true)
    private Customer customer;

    // Điểm tích lũy hiện tại
    @Builder.Default
    @Column(name = "points", nullable = false)
    private Integer points = 0;

    // Tổng tiền đã chi (dùng để tính điểm: 10,000đ = 1 điểm)
    @Builder.Default
    @Column(name = "total_spent", precision = 15, scale = 2)
    private BigDecimal totalSpent = BigDecimal.ZERO;

    // Tier tự động cập nhật theo points
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "tier", nullable = false, length = 20)
    private LoyaltyTier tier = LoyaltyTier.BRONZE;

    // Cập nhật tier tự động khi points thay đổi
    public void recalculateTier() {
        this.tier = LoyaltyTier.fromPoints(this.points);
    }

    // Thêm điểm (1,000đ = 1 điểm)
    public void addPoints(BigDecimal amount) {
        // Ensure totalSpent is not null
        if (this.totalSpent == null) {
            this.totalSpent = BigDecimal.ZERO;
        }
        
        int earnedPoints = amount.divide(BigDecimal.valueOf(1000), 0, java.math.RoundingMode.DOWN).intValue();
        this.points     += earnedPoints;
        this.totalSpent  = this.totalSpent.add(amount);
        recalculateTier();
    }
}
