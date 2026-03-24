package org.example.toancoffeeshop.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.log4j.Log4j2;
import org.example.toancoffeeshop.dto.request.PointsAdjustmentRequest;
import org.example.toancoffeeshop.dto.response.PointsHistoryResponse;
import org.example.toancoffeeshop.entity.LoyaltyAccount;
import org.example.toancoffeeshop.entity.PointsHistory;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.example.toancoffeeshop.enums.PointsAdjustmentType;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.repository.CustomerRepository;
import org.example.toancoffeeshop.repository.LoyaltyAccountRepository;
import org.example.toancoffeeshop.repository.PointsHistoryRepository;
import org.example.toancoffeeshop.service.PointsAdjustmentService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Log4j2
@Transactional
public class PointsAdjustmentServiceImpl implements PointsAdjustmentService {

    private final CustomerRepository customerRepository;
    private final LoyaltyAccountRepository loyaltyAccountRepository;
    private final PointsHistoryRepository pointsHistoryRepository;

    @Override
    public PointsHistoryResponse adjustPoints(Long customerId, PointsAdjustmentRequest request, String email) {
        // AC 24.5: Validate customer exists
        customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        // Get loyalty account
        LoyaltyAccount loyaltyAccount = loyaltyAccountRepository.findByCustomerId(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Loyalty account not found"));

        int previousBalance = loyaltyAccount.getPoints();
        int newBalance = previousBalance;
        int pointsAmount = request.getAmount();
        PointsAdjustmentType adjustmentType = request.getType();

        // AC 24.1: Perform ADD operation
        if (adjustmentType == PointsAdjustmentType.ADD) {
            newBalance = previousBalance + pointsAmount;
        }
        // AC 24.2: Perform DEDUCT operation
        else if (adjustmentType == PointsAdjustmentType.DEDUCT) {
            // AC 24.2: Cannot deduct more than current points
            if (pointsAmount > previousBalance) {
                throw new BadRequestException("Insufficient points. Current balance: " + previousBalance);
            }
            newBalance = previousBalance - pointsAmount;
        } else {
            throw new BadRequestException("Invalid adjustment type");
        }

        // Update loyalty account
        loyaltyAccount.setPoints(newBalance);
        
        // Store old tier for comparison (AC 24.4)
        LoyaltyTier oldTier = loyaltyAccount.getTier();
        
        // AC 24.4: Recalculate tier after adjustment
        loyaltyAccount.recalculateTier();
        loyaltyAccountRepository.save(loyaltyAccount);

        // AC 24.3: Log in points history with adjusted_by, reason, timestamp
        PointsHistory history = PointsHistory.builder()
                .loyaltyAccount(loyaltyAccount)
                .adjustmentType(adjustmentType)
                .pointsAmount(pointsAmount)
                .previousBalance(previousBalance)
                .newBalance(newBalance)
                .reason(request.getReason())
                .adjustedBy(email)
                .build();

        PointsHistory saved = pointsHistoryRepository.save(history);
        
        // AC 24.4: Log tier change if occurred (Notify customer)
        if (!oldTier.equals(loyaltyAccount.getTier())) {
            log.info("Customer {} tier changed from {} to {} after points adjustment",
                    customerId, oldTier.getDisplayName(), loyaltyAccount.getTier().getDisplayName());
            // TODO: Send notification to customer about tier change
        }

        log.info("Points adjusted for customer {} - Type: {}, Amount: {}, New Balance: {}",
                customerId, adjustmentType, pointsAmount, newBalance);

        return mapToResponse(saved);
    }

    @Override
    public Page<PointsHistoryResponse> getPointsHistory(Long customerId, Pageable pageable) {
        // AC 24.5: Validate customer exists
        customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        // Get loyalty account from customer
        LoyaltyAccount loyaltyAccount = loyaltyAccountRepository.findByCustomerId(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Loyalty account not found"));

        Page<PointsHistory> historyPage = pointsHistoryRepository.findByLoyaltyAccountId(loyaltyAccount.getId(), pageable);

        return new PageImpl<>(
                historyPage.getContent().stream()
                        .map(this::mapToResponse)
                        .collect(Collectors.toList()),
                pageable,
                historyPage.getTotalElements()
        );
    }

        @Override
        public Page<PointsHistoryResponse> getRecentPointsHistory(Pageable pageable) {
                Page<PointsHistory> historyPage = pointsHistoryRepository.findAllByOrderByCreatedAtDesc(pageable);

                return new PageImpl<>(
                                historyPage.getContent().stream()
                                                .map(this::mapToResponse)
                                                .collect(Collectors.toList()),
                                pageable,
                                historyPage.getTotalElements()
                );
        }

        @Override
        public Page<PointsHistoryResponse> getMyPointsHistory(String email, Pageable pageable) {
                Long customerId = customerRepository.findByEmailIgnoreCase(email)
                                .orElseThrow(() -> new ResourceNotFoundException("Customer", "email", email))
                                .getId();

                return getPointsHistory(customerId, pageable);
        }

    private PointsHistoryResponse mapToResponse(PointsHistory history) {
        return PointsHistoryResponse.builder()
                .id(history.getId())
                .loyaltyAccountId(history.getLoyaltyAccount().getId())
                .adjustmentType(history.getAdjustmentType())
                .pointsAmount(history.getPointsAmount())
                .previousBalance(history.getPreviousBalance())
                .newBalance(history.getNewBalance())
                .reason(history.getReason())
                .adjustedBy(history.getAdjustedBy())
                .orderId(history.getOrderId())
                .createdAt(history.getCreatedAt())
                .build();
    }
}
