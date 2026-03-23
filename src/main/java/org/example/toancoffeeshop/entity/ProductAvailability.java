package org.example.toancoffeeshop.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "product_availability", indexes = {
        @Index(name = "idx_franchise_id", columnList = "franchise_id"),
        @Index(name = "idx_available_from", columnList = "available_from"),
        @Index(name = "idx_available_until", columnList = "available_until")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductAvailability {
    @Id
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    private String franchiseId;

    @Column(name = "is_available")
    private Boolean isAvailable = true;

    @Column(name = "price_override")
    private Double priceOverride;

    @Column(name = "available_from")
    private LocalDateTime availableFrom;

    @Column(name = "available_until")
    private LocalDateTime availableUntil;

    @Column(name = "auto_unavailable_when_out_of_stock")
    private Boolean autoUnavailableWhenOutOfStock = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
