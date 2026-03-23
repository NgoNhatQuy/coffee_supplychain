package org.example.toancoffeeshop.service.impl;

import org.example.toancoffeeshop.dto.request.CreateCategoryRequest;
import org.example.toancoffeeshop.dto.request.ReorderCategoryRequest;
import org.example.toancoffeeshop.dto.request.UpdateCategoryRequest;
import org.example.toancoffeeshop.dto.response.CategoryResponse;
import org.example.toancoffeeshop.entity.Category;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.repository.CategoryRepository;
import org.example.toancoffeeshop.repository.ProductRepository;
import org.example.toancoffeeshop.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    @Override
    @Transactional
    public CategoryResponse createCategory(CreateCategoryRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new BadRequestException("Category name is required");
        }
        if (request.getSlug() == null || request.getSlug().trim().isEmpty()) {
            throw new BadRequestException("Category slug is required");
        }

        if (categoryRepository.existsBySlug(request.getSlug())) {
            throw new BadRequestException("Category slug already exists");
        }

        Category parent = null;
        if (request.getParentId() != null) {
            parent = categoryRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent category not found"));
        }

        Category category = Category.builder()
                .id(UUID.randomUUID().toString())
                .name(request.getName())
                .slug(request.getSlug())
                .description(request.getDescription())
                .imageUrl(request.getImageUrl())
                .parent(parent)
                .displayOrder(request.getDisplayOrder() != null ? request.getDisplayOrder() : 0)
                .isActive(true)
                .build();

        categoryRepository.save(category);
        return mapToResponse(category);
    }

    @Override
    public CategoryResponse getCategoryById(String id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        return mapToResponse(category);
    }

    @Override
    public List<CategoryResponse> listCategories(String parentId, Boolean isActive) {
        List<Category> categories;

        if (parentId == null) {
            categories = categoryRepository.findRootCategoriesOrderByDisplayOrder();
        } else {
            categories = categoryRepository.findByParentIdAndDeletedAtIsNull(parentId);
            categories.sort(Comparator.comparing(Category::getDisplayOrder));
        }

        if (isActive != null) {
            categories = categories.stream()
                    .filter(c -> c.getIsActive().equals(isActive))
                    .collect(Collectors.toList());
        }

        return categories.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public CategoryResponse updateCategory(String id, UpdateCategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            category.setName(request.getName());
        }

        if (request.getSlug() != null && !request.getSlug().trim().isEmpty()) {
            if (categoryRepository.existsBySlugAndIdNot(request.getSlug(), id)) {
                throw new BadRequestException("Category slug already exists");
            }
            category.setSlug(request.getSlug());
        }

        if (request.getDescription() != null) {
            category.setDescription(request.getDescription());
        }

        if (request.getImageUrl() != null) {
            category.setImageUrl(request.getImageUrl());
        }

        if (request.getParentId() != null && !request.getParentId().equals(category.getId())) {
            Category parent = categoryRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent category not found"));
            category.setParent(parent);
        }

        if (request.getDisplayOrder() != null) {
            category.setDisplayOrder(request.getDisplayOrder());
        }

        if (request.getIsActive() != null) {
            category.setIsActive(request.getIsActive());
        }

        category.setUpdatedAt(LocalDateTime.now());
        categoryRepository.save(category);
        return mapToResponse(category);
    }

    @Override
    @Transactional
    public void deleteCategory(String id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));

        long productCount = productRepository.countByCategoryIdAndDeletedAtIsNull(id);
        if (productCount > 0) {
            throw new BadRequestException("Cannot delete category with products");
        }

        long subcategoryCount = categoryRepository.findByParentIdAndDeletedAtIsNull(id).size();
        if (subcategoryCount > 0) {
            throw new BadRequestException("Cannot delete category with subcategories");
        }

        category.setDeletedAt(LocalDateTime.now());
        categoryRepository.save(category);
    }

    @Override
    @Transactional
    public void reorderCategories(List<ReorderCategoryRequest.ReorderItem> items) {
        for (ReorderCategoryRequest.ReorderItem item : items) {
            Category category = categoryRepository.findById(item.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + item.getId()));
            category.setDisplayOrder(item.getDisplayOrder());
            category.setUpdatedAt(LocalDateTime.now());
            categoryRepository.save(category);
        }
    }

    private CategoryResponse mapToResponse(Category category) {
        long productCount = productRepository.countByCategoryIdAndDeletedAtIsNull(category.getId());

        List<CategoryResponse> subcategories = category.getSubcategories().stream()
                .filter(c -> c.getDeletedAt() == null)
                .sorted(Comparator.comparing(Category::getDisplayOrder))
                .map(this::mapToResponse)
                .collect(Collectors.toList());

        return CategoryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .slug(category.getSlug())
                .description(category.getDescription())
                .imageUrl(category.getImageUrl())
                .parentId(category.getParent() != null ? category.getParent().getId() : null)
                .displayOrder(category.getDisplayOrder())
                .isActive(category.getIsActive())
                .productCount(productCount)
                .createdAt(category.getCreatedAt())
                .updatedAt(category.getUpdatedAt())
                .subcategories(subcategories)
                .build();
    }
}
