package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.ProductIngredient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductIngredientRepository extends JpaRepository<ProductIngredient, String> {
    List<ProductIngredient> findByProductId(String productId);

    Optional<ProductIngredient> findByProductIdAndIngredientId(String productId, String ingredientId);

    void deleteByProductIdAndIngredientId(String productId, String ingredientId);
}
