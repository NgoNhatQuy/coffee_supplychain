package org.example.toancoffeeshop.entity;

import jakarta.persistence.*;
import lombok.*;
import org.example.toancoffeeshop.enums.BenefitType;

/**
 * Benefits associated with each tier (Story 26)
 */
@Entity
@Table(name = "tier_benefits")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class TierBenefit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tier_id", nullable = false)
    private Tier tier;

    // Benefit type: DISCOUNT, FREE_SHIPPING, EXCLUSIVE_ACCESS, BONUS_POINTS, GIFT (AC 26.1)
    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false)
    private BenefitType type;

    // Benefit value (e.g., 10 for 10% discount)
    @Column(name = "value", nullable = false)
    private Double value;

    // Description of the benefit
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    // Is active
    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;
}
