package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.TierBenefit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TierBenefitRepository extends JpaRepository<TierBenefit, Long> {
    List<TierBenefit> findByTierId(Long tierId);
    List<TierBenefit> findByTierIdAndIsActiveTrue(Long tierId);
}
