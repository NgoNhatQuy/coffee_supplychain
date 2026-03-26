package org.example.toancoffeeshop.entity;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import lombok.*;
import org.example.toancoffeeshop.enums.DiscountType;
import org.example.toancoffeeshop.enums.PromotionStatus;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "promotion")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Promotion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "promo_discount_type", length = 32)
    private DiscountType discountType;

    private double discountValue;

    private Integer maxQuantity; // This can be mapped to maxUsesTotal

    private Integer currentQuantity = 0; // This can be mapped to usageCount

    private Double minOrderAmount;
    private Integer minQuantity;
    
    @Column(columnDefinition = "TEXT")
    private String applicableProductIds; // Comma separated IDs
    
    @Column(columnDefinition = "TEXT")
    private String applicableCategoryIds; // Comma separated IDs
    private Integer maxUsesPerCustomer;
    private Double maxDiscountAmount;

    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime startDate;
    private LocalDateTime endDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 32)
    private PromotionStatus status;

    @OneToMany(mappedBy = "promotion", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonManagedReference
    private List<Coupon> coupons;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "promotion_segments",
        joinColumns = @JoinColumn(name = "promotion_id"),
        inverseJoinColumns = @JoinColumn(name = "segment_id")
    )
    private java.util.Set<org.example.toancoffeeshop.entity.Segment> targetSegments = new java.util.HashSet<>();

    private String targetingMode;
}
