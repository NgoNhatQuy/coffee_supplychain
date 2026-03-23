package org.example.toancoffeeshop.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.Set;

/**
 * Custom loyalty tier with configurable benefits
 */
@Entity
@Table(name = "tiers")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Tier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Tier name (BRONZE, SILVER, GOLD, PLATINUM)
    @Column(name = "name", nullable = false, unique = true, length = 50)
    private String name;

    // Minimum points to reach this tier
    @Column(name = "min_points", nullable = false)
    private Integer minPoints;

    // Maximum points for this tier
    @Column(name = "max_points", nullable = false)
    private Integer maxPoints;

    // Tier level (0=BRONZE, 1=SILVER, 2=GOLD, 3=PLATINUM)
    @Column(name = "level", nullable = false)
    private Integer level;

    // Display information
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    // Benefits associated with this tier
    @OneToMany(mappedBy = "tier", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<TierBenefit> benefits;

    // Whether to inherit benefits from lower tiers
    @Column(name = "inherit_from_lower_tiers")
    @Builder.Default
    private Boolean inheritFromLowerTiers = true;

    // Is active
    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;
}
