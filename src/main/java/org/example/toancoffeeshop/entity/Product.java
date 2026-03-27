    package org.example.toancoffeeshop.entity;

    import jakarta.persistence.*;
    import lombok.*;

    import java.time.LocalDateTime;
    import java.util.ArrayList;
    import java.util.List;

    import org.example.toancoffeeshop.enums.ProductStatus;

    @Entity
    @Table(name = "products", indexes = {
            @Index(name = "idx_category_id", columnList = "category_id"),
            @Index(name = "idx_status", columnList = "status"),
            @Index(name = "idx_deleted_at", columnList = "deleted_at")
    })
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public class Product {
        @Id
        private String id;

        @Column(nullable = false)
        private String name;

        @Column(nullable = false, unique = true)
        private String sku;

        @Column(columnDefinition = "TEXT")
        private String description;

        @Column(nullable = false)
        private Double price;

        @ManyToOne(fetch = FetchType.LAZY)
        @JoinColumn(name = "category_id", nullable = false)
        private Category category;

        @Column(name = "is_available")
        private Boolean isAvailable = true;

        @Column(name = "preparation_time")
        private Integer preparationTime;

        @Enumerated(EnumType.STRING)
        @Column(columnDefinition = "VARCHAR(50) DEFAULT 'DRAFT'")
        private ProductStatus status = ProductStatus.DRAFT;

        @Column(name = "created_at", nullable = false, updatable = false)
        private LocalDateTime createdAt = LocalDateTime.now();

        @Column(name = "updated_at")
        private LocalDateTime updatedAt = LocalDateTime.now();

        @Column(name = "deleted_at")
        private LocalDateTime deletedAt;

        @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
        private List<ProductIngredient> ingredients = new ArrayList<>();

        @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
        private List<ProductImage> images = new ArrayList<>();

        @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
        private List<ProductAvailability> availabilities = new ArrayList<>();

        @ManyToMany
        @JoinTable(
                name = "product_tags",
                joinColumns = @JoinColumn(name = "product_id"),
                inverseJoinColumns = @JoinColumn(name = "tag_id")
        )
        private List<Category> tags = new ArrayList<>();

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
