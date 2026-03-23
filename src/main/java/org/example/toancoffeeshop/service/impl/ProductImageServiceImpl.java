package org.example.toancoffeeshop.service.impl;

import org.example.toancoffeeshop.dto.request.ReorderProductImagesRequest;
import org.example.toancoffeeshop.dto.response.ProductImageResponse;
import org.example.toancoffeeshop.entity.Product;
import org.example.toancoffeeshop.entity.ProductImage;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.repository.ProductImageRepository;
import org.example.toancoffeeshop.repository.ProductRepository;
import org.example.toancoffeeshop.service.ProductImageService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductImageServiceImpl implements ProductImageService {
    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;

    @Value("${upload.dir:uploads/products}")
    private String uploadDir;

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;
    private static final Set<String> ALLOWED_FORMATS = Set.of("jpeg", "jpg", "png", "webp");

    @Override
    @Transactional
    public ProductImageResponse uploadImage(String productId, MultipartFile file) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        validateFile(file);

        long imageCount = productImageRepository.countByProductId(productId);
        if (imageCount >= 10) {
            throw new BadRequestException("Maximum 10 images allowed");
        }

        try {
            String fileName = saveImageFile(productId, file);
            String imagePath = "/uploads/products/" + productId + "/" + fileName;

            ProductImage image = ProductImage.builder()
                    .id(UUID.randomUUID().toString())
                    .product(product)
                    .imageUrl(imagePath)
                    .fileName(file.getOriginalFilename())
                    .fileSize((int) file.getSize())
                    .imageOrder((int) imageCount)
                    .isPrimary(imageCount == 0)
                    .build();

            processImageVariants(productId, imagePath, file);

            productImageRepository.save(image);
            return mapToResponse(image);
        } catch (IOException e) {
            throw new BadRequestException("Error uploading image: " + e.getMessage());
        }
    }

    @Override
    @Transactional
    public List<ProductImageResponse> uploadImages(String productId, List<MultipartFile> files) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        long imageCount = productImageRepository.countByProductId(productId);
        if (imageCount + files.size() > 10) {
            throw new BadRequestException("Maximum 10 images allowed");
        }

        List<ProductImageResponse> responses = new ArrayList<>();
        for (MultipartFile file : files) {
            responses.add(uploadImage(productId, file));
        }
        return responses;
    }

    @Override
    @Transactional
    public void setPrimaryImage(String productId, String imageId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        ProductImage image = productImageRepository.findById(imageId)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found"));

        if (!image.getProduct().getId().equals(productId)) {
            throw new BadRequestException("Image does not belong to this product");
        }

        ProductImage currentPrimary = productImageRepository.findFirstByProductIdAndIsPrimaryTrue(productId);
        if (currentPrimary != null) {
            currentPrimary.setIsPrimary(false);
            currentPrimary.setUpdatedAt(LocalDateTime.now());
            productImageRepository.save(currentPrimary);
        }

        image.setIsPrimary(true);
        image.setUpdatedAt(LocalDateTime.now());
        productImageRepository.save(image);
    }

    @Override
    @Transactional
    public void deleteImage(String productId, String imageId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        ProductImage image = productImageRepository.findById(imageId)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found"));

        if (!image.getProduct().getId().equals(productId)) {
            throw new BadRequestException("Image does not belong to this product");
        }

        long imageCount = productImageRepository.countByProductId(productId);
        if (imageCount == 1 && product.getIsAvailable()) {
            throw new BadRequestException("Cannot delete last image when product is available");
        }

        try {
            deleteImageFiles(image);
        } catch (IOException e) {
            throw new BadRequestException("Error deleting image files: " + e.getMessage());
        }

        productImageRepository.delete(image);
    }

    @Override
    @Transactional
    public void reorderImages(String productId, List<ReorderProductImagesRequest.ReorderItem> items) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));

        for (ReorderProductImagesRequest.ReorderItem item : items) {
            ProductImage image = productImageRepository.findById(item.getImageId())
                    .orElseThrow(() -> new ResourceNotFoundException("Image not found: " + item.getImageId()));

            if (!image.getProduct().getId().equals(productId)) {
                throw new BadRequestException("Image does not belong to this product");
            }

            image.setImageOrder(item.getOrder());
            image.setUpdatedAt(LocalDateTime.now());
            productImageRepository.save(image);
        }
    }

    @Override
    public List<ProductImageResponse> getProductImages(String productId) {
        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Product not found");
        }

        return productImageRepository.findByProductIdOrderByImageOrder(productId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private void validateFile(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BadRequestException("File is empty");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BadRequestException("File size exceeds 5MB limit");
        }

        String contentType = file.getContentType();
        if (contentType == null || !isAllowedFormat(contentType)) {
            throw new BadRequestException("Unsupported file format");
        }
    }

    private boolean isAllowedFormat(String contentType) {
        return ALLOWED_FORMATS.stream()
                .anyMatch(format -> contentType.toLowerCase().contains(format));
    }

    private String saveImageFile(String productId, MultipartFile file) throws IOException {
        Path dir = Paths.get(uploadDir, productId);
        Files.createDirectories(dir);

        String fileName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
        Path filePath = dir.resolve(fileName);

        Files.write(filePath, file.getBytes());
        return fileName;
    }

    private void processImageVariants(String productId, String imagePath, MultipartFile file) throws IOException {
        try {
            BufferedImage originalImage = ImageIO.read(file.getInputStream());
            if (originalImage == null) return;

            Path dir = Paths.get(uploadDir, productId);
            String baseName = imagePath.substring(imagePath.lastIndexOf("/") + 1).split("\\.")[0];

            BufferedImage thumbnail = resizeImage(originalImage, 150, 150);
            ImageIO.write(thumbnail, "jpg", dir.resolve(baseName + "_thumb.jpg").toFile());

            BufferedImage medium = resizeImage(originalImage, 500, 500);
            ImageIO.write(medium, "jpg", dir.resolve(baseName + "_medium.jpg").toFile());

            BufferedImage large = resizeImage(originalImage, 1000, 1000);
            ImageIO.write(large, "jpg", dir.resolve(baseName + "_large.jpg").toFile());
        } catch (Exception e) {
        }
    }

    private BufferedImage resizeImage(BufferedImage originalImage, int width, int height) {
        BufferedImage resizedImage = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        resizedImage.getGraphics().drawImage(
                originalImage.getScaledInstance(width, height, java.awt.Image.SCALE_SMOOTH),
                0, 0, null);
        return resizedImage;
    }

    private void deleteImageFiles(ProductImage image) throws IOException {
        String fileName = image.getFileName();
        Path dir = Paths.get(uploadDir, image.getProduct().getId());

        String baseName = fileName.substring(0, fileName.lastIndexOf("."));

        Path[] filesToDelete = {
                dir.resolve(fileName),
                dir.resolve(baseName + "_thumb.jpg"),
                dir.resolve(baseName + "_medium.jpg"),
                dir.resolve(baseName + "_large.jpg")
        };

        for (Path path : filesToDelete) {
            try {
                Files.deleteIfExists(path);
            } catch (IOException ignored) {
            }
        }
    }

    private ProductImageResponse mapToResponse(ProductImage image) {
        String baseName = image.getFileName() != null ?
                image.getFileName().substring(0, image.getFileName().lastIndexOf(".")) : "";

        return ProductImageResponse.builder()
                .id(image.getId())
                .imageUrl(image.getImageUrl())
                .thumbnailUrl("/uploads/products/" + image.getProduct().getId() + "/" + baseName + "_thumb.jpg")
                .mediumUrl("/uploads/products/" + image.getProduct().getId() + "/" + baseName + "_medium.jpg")
                .largeUrl("/uploads/products/" + image.getProduct().getId() + "/" + baseName + "_large.jpg")
                .imageOrder(image.getImageOrder())
                .isPrimary(image.getIsPrimary())
                .fileName(image.getFileName())
                .fileSize(image.getFileSize())
                .createdAt(image.getCreatedAt())
                .build();
    }
}
