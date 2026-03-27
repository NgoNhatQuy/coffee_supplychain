package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.ProductResponse;
import org.example.toancoffeeshop.dto.response.ProductIngredientResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;

public interface ProductService {
    ProductResponse createProduct(CreateProductRequest request);

    ProductResponse getProductById(String id);

    Page<ProductResponse> listProducts(String categoryId, Boolean isAvailable, 
                                       Double priceMin, Double priceMax, 
                                       String search, String sort, String order, Pageable pageable);

    ProductResponse updateProduct(String id, UpdateProductRequest request);

    void deleteProduct(String id);

    ProductResponse duplicateProduct(String id);

    void assignIngredients(String productId, AssignIngredientsRequest request);

    void updateIngredientQuantity(String productId, String ingredientId, 
                                  UpdateIngredientQuantityRequest request);

    void removeIngredient(String productId, String ingredientId);

//    List<ProductIngredientResponse> getProductIngredients(String productId);

    Map<String, Object> getProductIngredients(String productId);

    void assignCategory(String productId, AssignCategoryRequest request);

    void assignTags(String productId, AssignTagsRequest request);

    void bulkCategorizeProducts(BulkCategorizeProductRequest request);
}
