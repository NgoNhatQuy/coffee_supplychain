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

    import java.math.BigDecimal;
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
        private final ProductAvailabilityRepository productAvailabilityRepository;

        /**
         * Tạo mới một sản phẩm.
         * Kiểm tra các điều kiện đầu vào hợp lệ và lưu sản phẩm cùng với trạng thái có sẵn.
         */
        @Override
        @Transactional
        public ProductResponse createProduct(CreateProductRequest request) {
            if (request.getName() == null || request.getName().trim().isEmpty()) {
                throw new BadRequestException("Tên sản phẩm là bắt buộc");
            }
            if (request.getSku() == null || request.getSku().trim().isEmpty()) {
                throw new BadRequestException("Mã SKU là bắt buộc");
            }
            if (request.getPrice() == null || request.getPrice() < 0) {
                throw new BadRequestException("Giá sản phẩm phải là số dương");
            }
            if (request.getCategoryId() == null) {
                throw new BadRequestException("Danh mục là bắt buộc");
            }

            if (productRepository.existsBySku(request.getSku())) {
                throw new BadRequestException("Mã SKU đã tồn tại");
            }

            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new BadRequestException("Không tìm thấy danh mục"));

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

            productAvailabilityRepository.save(availability);

            return mapToResponse(product);
        }

        /**
         * Lấy thông tin chi tiết của một sản phẩm theo ID.
         * Trả về lỗi nếu không tìm thấy hoặc sản phẩm đã bị xóa mềm.
         */
        @Override
        public ProductResponse getProductById(String id) {
            Product product = productRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));

            if (product.getDeletedAt() != null) {
                throw new ResourceNotFoundException("Không tìm thấy sản phẩm");
            }

            return mapToResponse(product);
        }

        /**
         * Lấy danh sách sản phẩm có phân trang.
         * Hỗ trợ tìm kiếm theo tên/mô tả hoặc lọc theo danh mục, trạng thái và khoảng giá.
         */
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

        /**
         * Cập nhật thông tin của một sản phẩm hiện có theo ID.
         */
        @Override
        @Transactional
        public ProductResponse updateProduct(String id, UpdateProductRequest request) {
            Product product = productRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));

            if (request.getName() != null && !request.getName().trim().isEmpty()) {
                product.setName(request.getName());
            }

            if (request.getDescription() != null) {
                product.setDescription(request.getDescription());
            }

            if (request.getPrice() != null) {
                if (request.getPrice() < 0) {
                    throw new BadRequestException("Giá sản phẩm phải là số dương");
                }
                product.setPrice(request.getPrice());
            }

            if (request.getCategoryId() != null) {
                Category category = categoryRepository.findById(request.getCategoryId())
                        .orElseThrow(() -> new BadRequestException("Không tìm thấy danh mục"));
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

        /**
         * Xóa mềm (soft delete) một sản phẩm bằng cách cập nhật trường deletedAt.
         */
        @Override
        @Transactional
        public void deleteProduct(String id) {
            Product product = productRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));

            product.setDeletedAt(LocalDateTime.now());
            productRepository.save(product);
        }

        /**
         * Nhân bản một sản phẩm (tạo bản sao), bao gồm cả việc sao chép danh sách nguyên liệu.
         */
        @Override
        @Transactional
        public ProductResponse duplicateProduct(String id) {
            Product original = productRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));

            String newSku = original.getSku() + "_BAN_SAO_" + UUID.randomUUID().toString().substring(0, 8);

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
                        .createdAt(LocalDateTime.now())
                        .build();
                productIngredientRepository.save(newPi);
            });

            return mapToResponse(duplicate);
        }

        /**
         * Gán, cập nhật hoặc xóa danh sách nguyên liệu (công thức) cho một sản phẩm.
         */
        @Override
        @Transactional
        public void assignIngredients(String productId, AssignIngredientsRequest request) {

            // Lấy sản phẩm theo ID, nếu không có thì báo lỗi
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));

            // Lấy danh sách nguyên liệu hiện tại của sản phẩm
            Map<String, ProductIngredient> existingMap =
                    productIngredientRepository.findByProductId(productId)
                            .stream()
                            .collect(Collectors.toMap(
                                    pi -> pi.getIngredient().getId(),
                                    pi -> pi
                            ));

            Set<String> requestIds = new HashSet<>();

            // Validate danh sách request
            if (request.getIngredients() == null || request.getIngredients().isEmpty()) {
                throw new BadRequestException("Danh sách nguyên liệu không được để trống");
            }

            for (AssignIngredientsRequest.IngredientItem item : request.getIngredients()) {

                // Check trùng lặp nguyên liệu
                if (!requestIds.add(item.getIngredientId())) {
                    throw new BadRequestException("Nguyên liệu bị trùng lặp: " + item.getIngredientId());
                }

                // Lấy nguyên liệu, nếu không tồn tại thì báo lỗi
                Ingredient ingredient = ingredientRepository.findById(item.getIngredientId())
                        .orElseThrow(() -> new BadRequestException("Không tìm thấy nguyên liệu"));

                // Kiểm tra trạng thái hoạt động của nguyên liệu
                if (ingredient.getIsActive() != null && !ingredient.getIsActive()) {
                    throw new BadRequestException("Nguyên liệu '" + ingredient.getName() + "' đã ngừng hoạt động hoặc hết hạn, không thể dùng cho công thức.");
                }

                // Validate quantity
                if (item.getQuantity() == null || item.getQuantity() <= 0) {
                    throw new BadRequestException("Số lượng phải là số dương");
                }

                // Validate đơn vị đo lường
                String unit = item.getUnit() != null ? item.getUnit().toLowerCase() : "g";
                List<String> allowedUnits = List.of("g", "kg", "ml", "l");
                if (!allowedUnits.contains(unit)) {
                    throw new BadRequestException("Đơn vị không hợp lệ: " + unit);
                }

                ProductIngredient existing = existingMap.get(item.getIngredientId());

                if (existing != null) {
                    // CẬP NHẬT nguyên liệu đã tồn tại
                    existing.setQuantity(item.getQuantity());
                    existing.setUnit(unit);
                    existing.setUpdatedAt(LocalDateTime.now());
                    productIngredientRepository.save(existing);
                } else {
                    // THÊM MỚI nguyên liệu
                    ProductIngredient pi = ProductIngredient.builder()
                            .id(UUID.randomUUID().toString())
                            .product(product)
                            .ingredient(ingredient)
                            .quantity(item.getQuantity())
                            .unit(unit)
                            .createdAt(LocalDateTime.now())
                            .build();

                    productIngredientRepository.save(pi);
                }
            }

            // XÓA những nguyên liệu không còn trong danh sách request
            for (ProductIngredient pi : existingMap.values()) {
                if (!requestIds.contains(pi.getIngredient().getId())) {
                    productIngredientRepository.delete(pi);
                }
            }
        }

        /**
         * Cập nhật số lượng và đơn vị của một nguyên liệu cụ thể cấu thành nên sản phẩm.
         */
        @Override
        @Transactional
        public void updateIngredientQuantity(String productId, String ingredientId,
                                             UpdateIngredientQuantityRequest request) {

            if (!productRepository.existsById(productId)) {
                throw new ResourceNotFoundException("Không tìm thấy sản phẩm");
            }

            ProductIngredient pi = productIngredientRepository
                    .findByProductIdAndIngredientId(productId, ingredientId)
                    .orElseThrow(() -> new ResourceNotFoundException("Nguyên liệu chưa được gán cho sản phẩm"));

            if (request.getQuantity() == null || request.getQuantity() <= 0) {
                throw new BadRequestException("Số lượng phải là số dương");
            }

            pi.setQuantity(request.getQuantity());

            if (request.getUnit() != null) {
                String unit = request.getUnit().toLowerCase();
                List<String> allowed = List.of("g", "kg", "ml", "l");

                if (!allowed.contains(unit)) {
                    throw new BadRequestException("Đơn vị không hợp lệ: " + unit);
                }

                pi.setUnit(unit);
            }

            pi.setUpdatedAt(LocalDateTime.now());

            productIngredientRepository.save(pi);
        }

        /**
         * Xóa một nguyên liệu khỏi danh sách nguyên liệu của sản phẩm.
         */
        @Override
        @Transactional
        public void removeIngredient(String productId, String ingredientId) {
            productIngredientRepository.findByProductIdAndIngredientId(productId, ingredientId)
                    .orElseThrow(() -> new ResourceNotFoundException("Nguyên liệu chưa được gán cho sản phẩm"));

            productIngredientRepository.deleteByProductIdAndIngredientId(productId, ingredientId);
        }

        /**
         * Helper method: Hàm quy đổi đơn vị và tính toán chi phí thực tế.
         * Giả định: Giá nguyên liệu trong kho (costPerUnit) luôn tính theo đơn vị lớn (kg, l).
         * Công thức (recipe) thường dùng đơn vị nhỏ (g, ml).
         */
        private BigDecimal calculateActualCost(BigDecimal costPerUnit, Double recipeQuantity, String recipeUnit) {
            if (costPerUnit == null) return BigDecimal.ZERO;

            String unit = recipeUnit != null ? recipeUnit.toLowerCase() : "";
            BigDecimal quantity = BigDecimal.valueOf(recipeQuantity);

            // Nếu công thức dùng Gram (g) hoặc Milliliter (ml) thì chia cho 1000
            if (unit.equals("g") || unit.equals("ml")) {
                // (cost / 1000) * quantity
                return costPerUnit.divide(BigDecimal.valueOf(1000), 4, java.math.RoundingMode.HALF_UP)
                        .multiply(quantity);
            }

            // Nếu cùng hệ đơn vị kg, l hoặc các đơn vị đếm (cái, hộp, quả)
            return costPerUnit.multiply(quantity);
        }

        /**
         * Lấy danh sách chi tiết các nguyên liệu cấu thành sản phẩm cùng với tổng chi phí ước tính.
         */
        @Override
        public Map<String, Object> getProductIngredients(String productId) {
            if (!productRepository.existsById(productId)) {
                throw new ResourceNotFoundException("Không tìm thấy sản phẩm");
            }

            List<ProductIngredient> piList = productIngredientRepository.findByProductId(productId);

            List<ProductIngredientResponse> ingredients = piList.stream()
                    .map(pi -> {
                        BigDecimal cost = Optional.ofNullable(pi.getIngredient().getCostPerUnit())
                                .orElse(BigDecimal.ZERO);
                        return ProductIngredientResponse.builder()
                                .ingredientId(pi.getIngredient().getId())
                                .ingredientName(pi.getIngredient().getName())
                                .quantity(pi.getQuantity())
                                .unit(pi.getUnit())
                                .costPerUnit(cost)
                                .createdAt(pi.getCreatedAt())
                                .build();
                    })
                    .collect(Collectors.toList());

            BigDecimal totalIngredientCost = piList.stream()
                    .map(pi -> calculateActualCost(
                            Optional.ofNullable(pi.getIngredient().getCostPerUnit()).orElse(BigDecimal.ZERO),
                            pi.getQuantity(),
                            pi.getUnit()))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            return Map.of(
                    "ingredients", ingredients,
                    "total_ingredient_cost", totalIngredientCost
            );
        }

        /**
         * Thay đổi danh mục (category) chính cho một sản phẩm.
         */
        @Override
        @Transactional
        public void assignCategory(String productId, AssignCategoryRequest request) {
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));

            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new BadRequestException("Không tìm thấy danh mục"));

            if (!category.getIsActive()) {
                throw new BadRequestException("Không thể gán vào danh mục không hoạt động");
            }

            product.setCategory(category);
            product.setUpdatedAt(LocalDateTime.now());
            productRepository.save(product);
        }

        /**
         * Gán nhiều thẻ (tags/categories phụ) cho sản phẩm.
         */
        @Override
        @Transactional
        public void assignTags(String productId, AssignTagsRequest request) {
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));

            List<Category> tags = new ArrayList<>();
            for (String tagId : request.getTagIds()) {
                Category tag = categoryRepository.findById(tagId)
                        .orElseThrow(() -> new BadRequestException("Không tìm thấy thẻ phân loại (tag): " + tagId));

                if (!tag.getIsActive()) {
                    throw new BadRequestException("Không thể gán thẻ không hoạt động: " + tagId);
                }

                tags.add(tag);
            }

            product.setTags(tags);
            product.setUpdatedAt(LocalDateTime.now());
            productRepository.save(product);
        }

        /**
         * Cập nhật danh mục hàng loạt cho nhiều sản phẩm cùng lúc.
         */
        @Override
        @Transactional
        public void bulkCategorizeProducts(BulkCategorizeProductRequest request) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new BadRequestException("Không tìm thấy danh mục"));

            if (!category.getIsActive()) {
                throw new BadRequestException("Không thể gán vào danh mục không hoạt động");
            }

            for (String productId : request.getProductIds()) {
                Product product = productRepository.findById(productId)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm: " + productId));
                product.setCategory(category);
                product.setUpdatedAt(LocalDateTime.now());
                productRepository.save(product);
            }
        }

        /**
         * Helper method: Chuyển đổi entity Product sang DTO ProductResponse.
         * Quá trình này bao gồm cả việc tính toán tổng chi phí nguyên liệu và map các quan hệ liên quan.
         */
        private ProductResponse mapToResponse(Product product) {

            // 1. Tạo danh sách ProductIngredientResponse trước (Tính toán cost ở đây)
            List<ProductIngredientResponse> ingredients = product.getIngredients().stream()
                    .map(pi -> {
                        BigDecimal cost = Optional.ofNullable(pi.getIngredient().getCostPerUnit())
                                .orElse(BigDecimal.ZERO);

                        BigDecimal totalCost = calculateActualCost(cost, pi.getQuantity(), pi.getUnit());

                        return ProductIngredientResponse.builder()
                                .ingredientId(pi.getIngredient().getId())
                                .ingredientName(pi.getIngredient().getName())
                                .quantity(pi.getQuantity())
                                .unit(pi.getUnit())
                                .costPerUnit(cost)
                                .totalCost(totalCost) // Gán giá trị đã tính
                                .createdAt(pi.getCreatedAt())
                                .build();
                    })
                    .collect(Collectors.toList());

            // 2. Tính tổng giá vốn nguyên liệu từ danh sách vừa tạo (Tránh tính lại 2 lần)
            BigDecimal totalIngredientCost = ingredients.stream()
                    .map(ProductIngredientResponse::getTotalCost)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            // 3. Map hình ảnh
            List<ProductImageResponse> images = product.getImages().stream()
                    .map(this::mapImageToResponse)
                    .collect(Collectors.toList());

            // 4. Build ProductResponse
            return ProductResponse.builder()
                    .id(product.getId())
                    .name(product.getName())
                    .sku(product.getSku())                               // Đã khôi phục
                    .description(product.getDescription())               // Đã khôi phục
                    .price(product.getPrice())                           // Đã khôi phục
                    .category(mapCategoryToResponse(product.getCategory())) // Đã khôi phục
                    .isAvailable(product.getIsAvailable())               // Đã khôi phục
                    .preparationTime(product.getPreparationTime())       // Đã khôi phục
                    .status(product.getStatus().name())
                    .totalIngredientCost(totalIngredientCost)            // Gán tổng cost
                    .ingredients(ingredients)                            // Gán danh sách
                    .images(images)
                    .createdAt(product.getCreatedAt())
                    .updatedAt(product.getUpdatedAt())
                    .build();
        }

        /**
         * Helper method: Chuyển đổi entity Category sang DTO CategoryResponse.
         */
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

        /**
         * Helper method: Chuyển đổi entity ProductImage sang DTO ProductImageResponse.
         */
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