package org.example.toancoffeeshop.service.impl;

import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.CategoryResponse;
import org.example.toancoffeeshop.dto.response.ProductIngredientResponse;
import org.example.toancoffeeshop.dto.response.ProductImageResponse;
import org.example.toancoffeeshop.dto.response.ProductResponse;
import org.example.toancoffeeshop.entity.*;
import org.example.toancoffeeshop.enums.ProductStatus;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.repository.*;
import org.example.toancoffeeshop.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductIngredientRepository productIngredientRepository;
    private final ProductImageRepository productImageRepository;
    private final IngredientRepository ingredientRepository;

    @Override
    @Transactional
    public ProductResponse createProduct(CreateProductRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new BadRequestException("Product name is required");
        }
        if (request.getSku() == null || request.getSku().trim().isEmpty()) {
            throw new BadRequestException("SKU is required");
        }
        if (request.getPrice() == null || request.getPrice() < 0) {
            throw new BadRequestException("Price must be positive");
        }
        if (request.getCategoryId() == null) {
            throw new BadRequestException("Category is required");
        }

        if (productRepository.existsBySku(request.getSku())) {
            throw new BadRequestException("SKU already exists");
        }

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new BadRequestException("Category not found"));

        Product product = Product.builder()
                .id(UUID.randomUUID().toString())
                .name(request.getName())
                .sku(request.getSku())
                .description(request.getDescription())
                .price(request.getPrice())
                .category(category)
                .isAvailable(request.getIsAvailable() != null ? request.getIsAvailable() : true)
                .preparationTime(request.getPreparationTime())
                .status(ProductStatus.DRAFT)
                .build();

        productRepository.save(product);

        ProductAvailability availability = ProductAvailability.builder()
                .id(UUID.randomUUID().toString())
                .product(product)
                .isAvailable(product.getIsAvailable())
                .build();
        productRepository.save(product);

        return mapToResponse(product);
    }

    @Override
    public ProductResponse getProductById(String id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (product.getDeletedAt() != null) {
            throw new ResourceNotFoundException("Product not found");
        }

        return mapToResponse(product);
    }

    @Override
    public Page<ProductResponse> listProducts(String categoryId, Boolean isAvailable,
                                              Double priceMin, Double priceMax,
                                              String search, String sort, String order,
                                              Pageable pageable) {
        Page<Product> productPage;

        if (search != null && !search.trim().isEmpty()) {
            productPage = productRepository.searchByNameOrDescription(search, pageable);
        } else {
            productPage = productRepository.findWithFilters(categoryId, isAvailable, priceMin, priceMax, pageable);
        }

        return productPage.map(this::mapToResponse);
    }

    @Override
    @Transactional
    public ProductResponse updateProduct(String id, UpdateProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            product.setName(request.getName());
        }

        if (request.getDescription() != null) {
            product.setDescription(request.getDescription());
        }

        if (request.getPrice() != null) {
            if (request.getPrice() < 0) {
                throw new BadRequestException("Price must be positive");
            }
            product.setPrice(request.getPrice());
        }

        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new BadRequestException("Category not found"));
            product.setCategory(category);
        }

        if (request.getIsAvailable() != null) {
            product.setIsAvailable(request.getIsAvailable());
        }

        if (request.getPreparationTime() != null) {
            product.setPreparationTime(request.getPreparationTime());
        }

        if (request.getStatus() != null) {
            product.setStatus(ProductStatus.valueOf(request.getStatus()));
        }

        product.setUpdatedAt(LocalDateTime.now());
        productRepository.save(product);
        return mapToResponse(product);
    }

    @Override
    @Transactional
    public void deleteProduct(String id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        product.setDeletedAt(LocalDateTime.now());
        productRepository.save(product);
    }

    @Override
    @Transactional
    public ProductResponse duplicateProduct(String id) {
        Product original = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        String newSku = original.getSku() + "_COPY_" + UUID.randomUUID().toString().substring(0, 8);

        Product duplicate = Product.builder()
                .id(UUID.randomUUID().toString())
                .name(original.getName())
                .sku(newSku)
                .description(original.getDescription())
                .price(original.getPrice())
                .category(original.getCategory())
                .isAvailable(original.getIsAvailable())
                .preparationTime(original.getPreparationTime())
                .status(ProductStatus.DRAFT)
                .build();

        productRepository.save(duplicate);

        original.getIngredients().forEach(pi -> {
            ProductIngredient newPi = ProductIngredient.builder()
                    .id(UUID.randomUUID().toString())
                    .product(duplicate)
                    .ingredient(pi.getIngredient())
                    .quantity(pi.getQuantity())
                    .unit(pi.getUnit())
                    .build();
            productIngredientRepository.save(newPi);
        });

        return mapToResponse(duplicate);
    }

    @Override
    @Transactional
    public void assignIngredients(String productId, AssignIngredientsRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        productIngredientRepository.deleteAll(productIngredientRepository.findByProductId(productId));

        for (AssignIngredientsRequest.IngredientItem item : request.getIngredients()) {
            Ingredient ingredient = ingredientRepository.findById(item.getIngredientId())
                    .orElseThrow(() -> new BadRequestException("Ingredient not found"));

            if (item.getQuantity() == null || item.getQuantity() <= 0) {
                throw new BadRequestException("Quantity must be positive");
            }

            ProductIngredient pi = ProductIngredient.builder()
                    .id(UUID.randomUUID().toString())
                    .product(product)
                    .ingredient(ingredient)
                    .quantity(item.getQuantity())
                    .unit(item.getUnit() != null ? item.getUnit() : "g")
                    .build();

            productIngredientRepository.save(pi);
        }
    }

    @Override
    @Transactional
    public void updateIngredientQuantity(String productId, String ingredientId,
                                         UpdateIngredientQuantityRequest request) {
        ProductIngredient pi = productIngredientRepository.findByProductIdAndIngredientId(productId, ingredientId)
                .orElseThrow(() -> new ResourceNotFoundException("Ingredient not assigned to product"));

        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new BadRequestException("Quantity must be positive");
        }

        pi.setQuantity(request.getQuantity());
        if (request.getUnit() != null) {
            pi.setUnit(request.getUnit());
        }
        pi.setUpdatedAt(LocalDateTime.now());
        productIngredientRepository.save(pi);
    }

    @Override
    @Transactional
    public void removeIngredient(String productId, String ingredientId) {
        productIngredientRepository.findByProductIdAndIngredientId(productId, ingredientId)
                .orElseThrow(() -> new ResourceNotFoundException("Ingredient not assigned to product"));

        productIngredientRepository.deleteByProductIdAndIngredientId(productId, ingredientId);
    }

    @Override
    public List<ProductIngredientResponse> getProductIngredients(String productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product not found");
        }

        return productIngredientRepository.findByProductId(productId).stream()
                .map(pi -> ProductIngredientResponse.builder()
                        .ingredientId(pi.getIngredient().getId())
                        .ingredientName(pi.getIngredient().getName())
                        .quantity(pi.getQuantity())
                        .unit(pi.getUnit())
                        .costPerUnit(pi.getIngredient().getCostPerUnit())
                        .totalCost(pi.getQuantity() * pi.getIngredient().getCostPerUnit())
                        .createdAt(pi.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void assignCategory(String productId, AssignCategoryRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new BadRequestException("Category not found"));

        if (!category.getIsActive()) {
            throw new BadRequestException("Cannot assign to inactive category");
        }

        product.setCategory(category);
        product.setUpdatedAt(LocalDateTime.now());
        productRepository.save(product);
    }

    @Override
    @Transactional
    public void assignTags(String productId, AssignTagsRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        List<Category> tags = new ArrayList<>();
        for (String tagId : request.getTagIds()) {
            Category tag = categoryRepository.findById(tagId)
                    .orElseThrow(() -> new BadRequestException("Tag category not found: " + tagId));

            if (!tag.getIsActive()) {
                throw new BadRequestException("Cannot assign inactive tag: " + tagId);
            }

            tags.add(tag);
        }

        product.setTags(tags);
        product.setUpdatedAt(LocalDateTime.now());
        productRepository.save(product);
    }

    @Override
    @Transactional
    public void bulkCategorizeProducts(BulkCategorizeProductRequest request) {
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new BadRequestException("Category not found"));

        if (!category.getIsActive()) {
            throw new BadRequestException("Cannot assign to inactive category");
        }

        for (String productId : request.getProductIds()) {
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));
            product.setCategory(category);
            product.setUpdatedAt(LocalDateTime.now());
            productRepository.save(product);
        }
    }

    private ProductResponse mapToResponse(Product product) {
        double totalIngredientCost = product.getIngredients().stream()
                .mapToDouble(pi -> pi.getQuantity() * pi.getIngredient().getCostPerUnit())
                .sum();

        List<ProductIngredientResponse> ingredients = product.getIngredients().stream()
                .map(pi -> ProductIngredientResponse.builder()
                        .ingredientId(pi.getIngredient().getId())
                        .ingredientName(pi.getIngredient().getName())
                        .quantity(pi.getQuantity())
                        .unit(pi.getUnit())
                        .costPerUnit(pi.getIngredient().getCostPerUnit())
                        .totalCost(pi.getQuantity() * pi.getIngredient().getCostPerUnit())
                        .createdAt(pi.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        List<ProductImageResponse> images = product.getImages().stream()
                .map(pi -> mapImageToResponse(pi))
                .collect(Collectors.toList());

        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .sku(product.getSku())
                .description(product.getDescription())
                .price(product.getPrice())
                .category(mapCategoryToResponse(product.getCategory()))
                .isAvailable(product.getIsAvailable())
                .preparationTime(product.getPreparationTime())
                .status(product.getStatus().name())
                .totalIngredientCost(totalIngredientCost)
                .ingredients(ingredients)
                .images(images)
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }

    private CategoryResponse mapCategoryToResponse(Category category) {
        return CategoryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .slug(category.getSlug())
                .description(category.getDescription())
                .imageUrl(category.getImageUrl())
                .displayOrder(category.getDisplayOrder())
                .isActive(category.getIsActive())
                .build();
    }

    private ProductImageResponse mapImageToResponse(ProductImage image) {
        return ProductImageResponse.builder()
                .id(image.getId())
                .imageUrl(image.getImageUrl())
                .thumbnailUrl(image.getThumbnailUrl())
                .mediumUrl(image.getMediumUrl())
                .largeUrl(image.getLargeUrl())
                .imageOrder(image.getImageOrder())
                .isPrimary(image.getIsPrimary())
                .fileName(image.getFileName())
                .fileSize(image.getFileSize())
                .createdAt(image.getCreatedAt())
                .build();
    }
}
