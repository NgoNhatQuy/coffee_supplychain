package org.example.toancoffeeshop.service.impl;

import org.example.toancoffeeshop.dto.request.BulkUpdateAvailabilityRequest;
import org.example.toancoffeeshop.dto.request.SetFranchiseAvailabilityRequest;
import org.example.toancoffeeshop.dto.request.SetProductAvailabilityRequest;
import org.example.toancoffeeshop.dto.response.ProductAvailabilityDetailsResponse;
import org.example.toancoffeeshop.dto.response.ProductAvailabilityResponse;
import org.example.toancoffeeshop.entity.Product;
import org.example.toancoffeeshop.entity.ProductAvailability;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.repository.ProductAvailabilityRepository;
import org.example.toancoffeeshop.repository.ProductRepository;
import org.example.toancoffeeshop.service.ProductAvailabilityService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductAvailabilityServiceImpl implements ProductAvailabilityService {
    private final ProductRepository productRepository;
    private final ProductAvailabilityRepository productAvailabilityRepository;

    @Override
    @Transactional
    public void setGlobalAvailability(String productId, SetProductAvailabilityRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        ProductAvailability availability = productAvailabilityRepository.findByProductIdAndFranchiseIdIsNull(productId)
                .orElse(ProductAvailability.builder()
                        .id(UUID.randomUUID().toString())
                        .product(product)
                        .build());

        if (request.getIsAvailable() != null) {
            availability.setIsAvailable(request.getIsAvailable());
            product.setIsAvailable(request.getIsAvailable());
        }

        if (request.getAvailableFrom() != null) {
            availability.setAvailableFrom(request.getAvailableFrom());
        }

        if (request.getAvailableUntil() != null) {
            availability.setAvailableUntil(request.getAvailableUntil());
        }

        if (request.getAutoUnavailableWhenOutOfStock() != null) {
            availability.setAutoUnavailableWhenOutOfStock(request.getAutoUnavailableWhenOutOfStock());
        }

        availability.setUpdatedAt(LocalDateTime.now());
        productAvailabilityRepository.save(availability);
        productRepository.save(product);
    }

    @Override
    @Transactional
    public void setFranchiseAvailability(String productId, String franchiseId, SetFranchiseAvailabilityRequest request) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        if (franchiseId == null || franchiseId.trim().isEmpty()) {
            throw new BadRequestException("Franchise not found");
        }

        ProductAvailability availability = productAvailabilityRepository.findByProductIdAndFranchiseId(productId, franchiseId)
                .orElse(ProductAvailability.builder()
                        .id(UUID.randomUUID().toString())
                        .product(product)
                        .franchiseId(franchiseId)
                        .build());

        if (request.getIsAvailable() != null) {
            availability.setIsAvailable(request.getIsAvailable());
        }

        if (request.getPriceOverride() != null) {
            availability.setPriceOverride(request.getPriceOverride());
        }

        availability.setUpdatedAt(LocalDateTime.now());
        productAvailabilityRepository.save(availability);
    }

    @Override
    public ProductAvailabilityDetailsResponse getAvailability(String productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        List<ProductAvailability> availabilities = productAvailabilityRepository.findByProductId(productId);

        ProductAvailability globalAvailability = availabilities.stream()
                .filter(a -> a.getFranchiseId() == null)
                .findFirst()
                .orElse(null);

        Boolean isGlobalAvailable = globalAvailability != null ? globalAvailability.getIsAvailable() : product.getIsAvailable();

        List<ProductAvailabilityDetailsResponse.FranchiseAvailability> franchiseAvailabilities = availabilities.stream()
                .filter(a -> a.getFranchiseId() != null)
                .map(a -> ProductAvailabilityDetailsResponse.FranchiseAvailability.builder()
                        .franchiseId(a.getFranchiseId())
                        .isAvailable(a.getIsAvailable())
                        .priceOverride(a.getPriceOverride())
                        .build())
                .collect(Collectors.toList());

        return ProductAvailabilityDetailsResponse.builder()
                .global(isGlobalAvailable)
                .franchises(franchiseAvailabilities)
                .build();
    }

    @Override
    @Transactional
    public void bulkUpdateAvailability(BulkUpdateAvailabilityRequest request) {
        for (String productId : request.getProductIds()) {
            Product product = productRepository.findById(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));

            product.setIsAvailable(request.getIsAvailable());
            product.setUpdatedAt(LocalDateTime.now());
            productRepository.save(product);

            ProductAvailability availability = productAvailabilityRepository.findByProductIdAndFranchiseIdIsNull(productId)
                    .orElse(ProductAvailability.builder()
                            .id(UUID.randomUUID().toString())
                            .product(product)
                            .build());

            availability.setIsAvailable(request.getIsAvailable());
            availability.setUpdatedAt(LocalDateTime.now());
            productAvailabilityRepository.save(availability);
        }
    }

    @Override
    public List<ProductAvailabilityResponse> getProductAvailabilities(String productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product not found");
        }

        return productAvailabilityRepository.findByProductId(productId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private ProductAvailabilityResponse mapToResponse(ProductAvailability availability) {
        return ProductAvailabilityResponse.builder()
                .id(availability.getId())
                .productId(availability.getProduct().getId())
                .franchiseId(availability.getFranchiseId())
                .isAvailable(availability.getIsAvailable())
                .priceOverride(availability.getPriceOverride())
                .availableFrom(availability.getAvailableFrom())
                .availableUntil(availability.getAvailableUntil())
                .autoUnavailableWhenOutOfStock(availability.getAutoUnavailableWhenOutOfStock())
                .createdAt(availability.getCreatedAt())
                .updatedAt(availability.getUpdatedAt())
                .build();
    }
}
