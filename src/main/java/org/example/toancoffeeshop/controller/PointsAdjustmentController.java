package org.example.toancoffeeshop.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.request.PointsAdjustmentRequest;
import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.PointsHistoryResponse;
import org.example.toancoffeeshop.service.PointsAdjustmentService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Controller for manually adjusting customer points (Story 24)
 */
@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class PointsAdjustmentController {

    private final PointsAdjustmentService pointsAdjustmentService;

    // ════════════════════════════════════ Story 24 AC 24.1-24.2: Points Adjustment ════════════════════════════════════

    /**
     * AC 24.1 & AC 24.2: Adjust customer points (add or deduct)
     * POST /customers/:id/loyalty/points/adjust → 200 OK
     * 
     * Body: { "type": "ADD|DEDUCT", "amount": 500, "reason": "Compensation for late delivery" }
     * 
     * AC 24.1 - Add Points:
     * - Points được cộng vào current_points ✓
     * 
     * AC 24.2 - Deduct Points:
     * - Cannot deduct more than current_points → 400 Bad Request: "Insufficient points" ✓
     * 
     * AC 24.3 - Audit Trail:
     * - Mọi adjustment được log vào points_history với adjusted_by, reason, timestamp ✓
     * - Required: reason (min 10 characters) ✓
     * 
     * AC 24.4 - Tier Re-evaluation:
     * - Sau khi adjust, check nếu cần upgrade/downgrade tier ✓
     * - Notify customer nếu tier thay đổi ✓
     * 
     * AC 24.5 - Validation:
     * - Amount phải > 0 → 400 Bad Request: "Amount must be positive" ✓
     * - Reason rỗng → 400 Bad Request: "Reason is required" ✓
     * - Customer không tồn tại → 404 Not Found ✓
     * 
     * AC 24.6 - Authorization:
     * - Chỉ user có permission LOYALTY:ADJUST_POINTS
     */
    @PostMapping("/{id}/loyalty/points/adjust")
    @PreAuthorize("hasAuthority('LOYALTY:ADJUST_POINTS')")
    public ResponseEntity<ApiResponse<PointsHistoryResponse>> adjustPoints(
            @PathVariable Long id,
            @Valid @RequestBody PointsAdjustmentRequest request,
            Authentication authentication) {

        String email = authentication != null ? authentication.getName() : "SYSTEM";
        PointsHistoryResponse response = pointsAdjustmentService.adjustPoints(id, request, email);

        return ResponseEntity.ok(
                ApiResponse.success("Điểm được điều chỉnh thành công", response)
        );
    }

    /**
     * Get points adjustment history for a loyalty account
     */
    @GetMapping("/{id}/loyalty/points/history")
    @PreAuthorize("hasAuthority('LOYALTY:ADJUST_POINTS')")
    public ResponseEntity<ApiResponse<Page<PointsHistoryResponse>>> getPointsHistory(
            @PathVariable Long id,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {

        Page<PointsHistoryResponse> response = pointsAdjustmentService.getPointsHistory(id, pageable);

        return ResponseEntity.ok(
                ApiResponse.success("Lịch sử điều chỉnh điểm", response)
        );
    }

        /**
         * Admin dashboard: lấy hoạt động điều chỉnh điểm gần đây toàn hệ thống
         */
        @GetMapping("/loyalty/points/history/recent")
        @PreAuthorize("hasAuthority('LOYALTY:ADJUST_POINTS')")
        public ResponseEntity<ApiResponse<Page<PointsHistoryResponse>>> getRecentPointsHistory(
                        @PageableDefault(size = 6, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {

                Page<PointsHistoryResponse> response = pointsAdjustmentService.getRecentPointsHistory(pageable);

                return ResponseEntity.ok(
                                ApiResponse.success("Hoạt động điều chỉnh điểm gần đây", response)
                );
        }

    /**
     * Customer tự xem lịch sử điều chỉnh điểm của chính mình
     */
    @GetMapping("/me/loyalty/points/history")
    @PreAuthorize("hasAnyAuthority('ROLE_CUSTOMER','ROLE_USER')")
    public ResponseEntity<ApiResponse<Page<PointsHistoryResponse>>> getMyPointsHistory(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            Authentication authentication) {

        String email = authentication.getName();
        Page<PointsHistoryResponse> response = pointsAdjustmentService.getMyPointsHistory(email, pageable);

        return ResponseEntity.ok(
                ApiResponse.success("Lịch sử điều chỉnh điểm của bạn", response)
        );
    }
}
