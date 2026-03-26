package org.example.toancoffeeshop.enums;

public enum PromotionStatus {
    DRAFT,      // Chưa công bố
    SCHEDULED,  // Đã lên lịch, chưa bắt đầu
    ACTIVE,     // Đang chạy
    EXPIRED,    // Đã hết hạn
    INACTIVE,   // Tạm dừng
    DELETED     // Đã xóa (soft delete)
}

