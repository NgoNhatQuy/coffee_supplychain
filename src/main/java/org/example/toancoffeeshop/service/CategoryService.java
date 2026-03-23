package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.CreateCategoryRequest;
import org.example.toancoffeeshop.dto.request.ReorderCategoryRequest;
import org.example.toancoffeeshop.dto.request.UpdateCategoryRequest;
import org.example.toancoffeeshop.dto.response.CategoryResponse;

import java.util.List;

public interface CategoryService {
    CategoryResponse createCategory(CreateCategoryRequest request);

    CategoryResponse getCategoryById(String id);

    List<CategoryResponse> listCategories(String parentId, Boolean isActive);

    CategoryResponse updateCategory(String id, UpdateCategoryRequest request);

    void deleteCategory(String id);

    void reorderCategories(List<ReorderCategoryRequest.ReorderItem> items);
}
