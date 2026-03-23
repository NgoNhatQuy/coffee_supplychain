package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, String> {
    Optional<Product> findBySku(String sku);

    boolean existsBySku(String sku);

    boolean existsBySkuAndIdNot(String sku, String id);

    List<Product> findByCategoryIdAndDeletedAtIsNull(String categoryId);

    @Query("SELECT p FROM Product p WHERE p.deletedAt IS NULL AND " +
            "(:categoryId IS NULL OR p.category.id = :categoryId) AND " +
            "(:isAvailable IS NULL OR p.isAvailable = :isAvailable) AND " +
            "(:minPrice IS NULL OR p.price >= :minPrice) AND " +
            "(:maxPrice IS NULL OR p.price <= :maxPrice)")
    Page<Product> findWithFilters(
            String categoryId,
            Boolean isAvailable,
            Double minPrice,
            Double maxPrice,
            Pageable pageable);

    @Query("SELECT p FROM Product p WHERE p.deletedAt IS NULL AND " +
            "(LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(p.description) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Product> searchByNameOrDescription(String search, Pageable pageable);

    long countByCategoryIdAndDeletedAtIsNull(String categoryId);
}
