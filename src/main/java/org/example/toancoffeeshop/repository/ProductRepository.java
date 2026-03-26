package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ProductRepository extends JpaRepository<Product, String> {
		boolean existsBySku(String sku);

		long countByCategoryIdAndDeletedAtIsNull(String categoryId);

		@Query("""
						SELECT p FROM Product p
						WHERE p.deletedAt IS NULL
							AND (
										LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
								 OR LOWER(COALESCE(p.description, '')) LIKE LOWER(CONCAT('%', :search, '%'))
							)
						""")
		Page<Product> searchByNameOrDescription(@Param("search") String search, Pageable pageable);

		@Query("""
						SELECT p FROM Product p
						WHERE p.deletedAt IS NULL
							AND (:categoryId IS NULL OR p.category.id = :categoryId)
							AND (:isAvailable IS NULL OR p.isAvailable = :isAvailable)
							AND (:priceMin IS NULL OR p.price >= :priceMin)
							AND (:priceMax IS NULL OR p.price <= :priceMax)
						""")
		Page<Product> findWithFilters(@Param("categoryId") String categoryId,
																	@Param("isAvailable") Boolean isAvailable,
																	@Param("priceMin") Double priceMin,
																	@Param("priceMax") Double priceMax,
																	Pageable pageable);
}
