package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CouponRepository extends JpaRepository<Coupon, Long> {
    List<Coupon> findByPromotionId(Long promotionId);
}
