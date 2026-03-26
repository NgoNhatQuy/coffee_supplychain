package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.Promotion;
import org.example.toancoffeeshop.enums.DiscountType;
import org.example.toancoffeeshop.enums.PromotionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface PromotionRepository extends JpaRepository<Promotion,Long> {
    @Query("SELECT p FROM Promotion p WHERE (:status IS NULL OR p.status = :status) AND (:discountType IS NULL OR p.discountType = :discountType)")
    Page<Promotion> findAllByStatusAndType(@Param("status") PromotionStatus status, @Param("discountType") DiscountType discountType, Pageable pageable);
}
