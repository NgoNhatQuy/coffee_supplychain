package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.ProductImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductImageRepository extends JpaRepository<ProductImage, String> {
    List<ProductImage> findByProductIdOrderByImageOrder(String productId);

    long countByProductId(String productId);

    ProductImage findFirstByProductIdAndIsPrimaryTrue(String productId);
}
