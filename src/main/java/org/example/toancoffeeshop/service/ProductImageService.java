package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.ReorderProductImagesRequest;
import org.example.toancoffeeshop.dto.response.ProductImageResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ProductImageService {
    ProductImageResponse uploadImage(String productId, MultipartFile file);

    List<ProductImageResponse> uploadImages(String productId, List<MultipartFile> files);

    void setPrimaryImage(String productId, String imageId);

    void deleteImage(String productId, String imageId);

    void reorderImages(String productId, List<ReorderProductImagesRequest.ReorderItem> items);

    List<ProductImageResponse> getProductImages(String productId);
}
