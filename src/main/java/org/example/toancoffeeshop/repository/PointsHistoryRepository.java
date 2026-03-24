package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.PointsHistory;
import org.example.toancoffeeshop.enums.PointsAdjustmentType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PointsHistoryRepository extends JpaRepository<PointsHistory, Long> {
    Page<PointsHistory> findByLoyaltyAccountId(Long loyaltyAccountId, Pageable pageable);

    Page<PointsHistory> findAllByOrderByCreatedAtDesc(Pageable pageable);
    
    List<PointsHistory> findByAdjustmentType(PointsAdjustmentType adjustmentType);
    
    Page<PointsHistory> findByCreatedAtBetween(LocalDateTime from, LocalDateTime to, Pageable pageable);
    
    @Query("SELECT p FROM PointsHistory p WHERE p.loyaltyAccount.id = ?1 ORDER BY p.createdAt DESC")
    List<PointsHistory> findLatestByLoyaltyAccountId(Long loyaltyAccountId);
    
    @Query("SELECT SUM(p.pointsAmount) FROM PointsHistory p WHERE p.adjustmentType = ?1")
    Long sumPointsByType(PointsAdjustmentType type);
}
