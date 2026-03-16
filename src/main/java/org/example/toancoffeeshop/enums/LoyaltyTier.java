package org.example.toancoffeeshop.enums;

import lombok.Getter;

@Getter
public enum LoyaltyTier {
    BRONZE  ("Đồng",   0,      999,    0.0),
    SILVER  ("Bạc",    1000,   4999,   5.0),
    GOLD    ("Vàng",   5000,   9999,   10.0),
    PLATINUM("Bạch kim",10000, Integer.MAX_VALUE, 15.0);

    private final String displayName;
    private final int minPoints;
    private final int maxPoints;
    private final double discountPercent; // % giảm giá cho tier này

    LoyaltyTier(String displayName, int minPoints, int maxPoints, double discountPercent) {
        this.displayName     = displayName;
        this.minPoints       = minPoints;
        this.maxPoints       = maxPoints;
        this.discountPercent = discountPercent;
    }

    // Xác định tier dựa theo điểm hiện tại
    public static LoyaltyTier fromPoints(int points) {
        if (points >= PLATINUM.minPoints) return PLATINUM;
        if (points >= GOLD.minPoints)     return GOLD;
        if (points >= SILVER.minPoints)   return SILVER;
        return BRONZE;
    }
}
