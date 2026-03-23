package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, String> {
    Optional<Category> findBySlug(String slug);

    List<Category> findByParentIsNullAndDeletedAtIsNull();

    List<Category> findByParentIdAndDeletedAtIsNull(String parentId);

    List<Category> findByDeletedAtIsNull();

    @Query("SELECT c FROM Category c WHERE c.parent IS NULL AND c.deletedAt IS NULL ORDER BY c.displayOrder ASC")
    List<Category> findRootCategoriesOrderByDisplayOrder();

    boolean existsBySlugAndIdNot(String slug, String id);

    boolean existsBySlug(String slug);
}
