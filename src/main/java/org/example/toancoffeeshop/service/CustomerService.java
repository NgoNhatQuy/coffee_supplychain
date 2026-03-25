package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.*;
import org.example.toancoffeeshop.dto.response.CustomerResponse;
import org.example.toancoffeeshop.dto.response.LoyaltyResponse;
import org.example.toancoffeeshop.dto.response.OrderResponse;
import org.example.toancoffeeshop.dto.response.SegmentResponse;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.example.toancoffeeshop.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface CustomerService {

    // ── Profile ──
    CustomerResponse createCustomer(CreateCustomerRequest request);
    CustomerResponse getCustomerById(Long id);
    CustomerResponse updateCustomer(Long id, UpdateCustomerRequest request);

    // ── Search & Filter ──
        Page<CustomerResponse> searchCustomers(
            String keyword,
            LoyaltyTier tier,
            Long segmentId,
            boolean withoutTier,
            boolean withoutSegment,
            Pageable pageable);
    
    Page<CustomerResponse> searchRoleUsers(
            String keyword,
            LoyaltyTier tier,
            Long segmentId,
            boolean withoutTier,
            boolean withoutSegment,
            Pageable pageable);

    // ── Order History ──
    Page<OrderResponse> getOrderHistory(Long customerId, OrderStatus status, Pageable pageable);
    Page<OrderResponse> getMyOrderHistory(String email, OrderStatus status, Pageable pageable);
    //  order detail
    OrderResponse getOrderDetail(Long customerId, Long orderId);
    // ── Loyalty ──
    LoyaltyResponse getLoyalty(Long customerId);
    LoyaltyResponse updateLoyaltyTier(Long customerId, LoyaltyTier tier);
    LoyaltyResponse getMyLoyalty(String email);

    // ── Segment ──
    Page<SegmentResponse> getAllSegments(Pageable pageable);
    SegmentResponse createSegment(SegmentRequest request);
    SegmentResponse updateSegment(Long id, SegmentRequest request);
    void deleteSegment(Long id);
    void assignCustomersToSegment(Long segmentId, AssignSegmentRequest request);
    void removeCustomersFromSegment(Long segmentId, AssignSegmentRequest request);
    Page<CustomerResponse> getCustomersBySegment(Long segmentId, Pageable pageable);

    // ── Order Status ──
    OrderResponse updateOrderStatus(Long orderId, UpdateOrderStatusRequest request);

    // ── Customer Cancel Order ──
    OrderResponse cancelMyOrder(Long orderId, String email);
}