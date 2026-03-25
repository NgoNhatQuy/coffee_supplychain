package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.ProductAvailability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductAvailabilityRepository extends JpaRepository<ProductAvailability, String> {
    Optional<ProductAvailability> findByProductIdAndFranchiseIdIsNull(String productId);

    List<ProductAvailability> findByProductId(String productId);

    Optional<ProductAvailability> findByProductIdAndFranchiseId(String productId, String franchiseId);
}
