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
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SegmentRepository extends JpaRepository<Segment, Long> {

    boolean existsByName(String name);
    List<Segment> findByType(SegmentType type);
    Optional<Segment> findByLoyaltyTier(LoyaltyTier tier);

    // Lấy danh sách customer trong 1 segment (có phân trang)
    @Query("SELECT c FROM Customer c JOIN c.segments s WHERE s.id = :segmentId AND c.isActive = true")
    Page<Customer> findCustomersBySegmentId(@Param("segmentId") Long segmentId, Pageable pageable);
}
