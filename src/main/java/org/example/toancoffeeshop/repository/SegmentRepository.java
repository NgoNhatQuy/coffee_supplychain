package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.Customer;
import org.example.toancoffeeshop.entity.Segment;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.example.toancoffeeshop.enums.SegmentType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;


public interface SegmentRepository extends JpaRepository<Segment, Long> {

    boolean existsByName(String name);

    List<Segment> findByType(SegmentType type);

    List<Segment> findByLoyaltyTier(LoyaltyTier tier);

    boolean existsByLoyaltyTier(LoyaltyTier tier);

    @Query("""
        SELECT c 
        FROM Customer c 
        JOIN c.segments s 
        WHERE s.id = :segmentId 
        AND c.isActive = true
    """)
    Page<Customer> findCustomersBySegmentId(
            @Param("segmentId") Long segmentId,
            Pageable pageable
    );
}