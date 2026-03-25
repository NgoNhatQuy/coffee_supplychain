package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.BulkUpdateAvailabilityRequest;
import org.example.toancoffeeshop.dto.request.SetFranchiseAvailabilityRequest;
import org.example.toancoffeeshop.dto.request.SetProductAvailabilityRequest;
import org.example.toancoffeeshop.dto.response.ProductAvailabilityDetailsResponse;
import org.example.toancoffeeshop.dto.response.ProductAvailabilityResponse;

import java.util.List;

public interface ProductAvailabilityService {
    void setGlobalAvailability(String productId, SetProductAvailabilityRequest request);

    void setFranchiseAvailability(String productId, String franchiseId, SetFranchiseAvailabilityRequest request);

    ProductAvailabilityDetailsResponse getAvailability(String productId);

    void bulkUpdateAvailability(BulkUpdateAvailabilityRequest request);

    List<ProductAvailabilityResponse> getProductAvailabilities(String productId);
}
