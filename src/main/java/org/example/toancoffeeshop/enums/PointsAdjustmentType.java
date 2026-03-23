package org.example.toancoffeeshop.enums;

/**
 * Types of points adjustments in history
 */
public enum PointsAdjustmentType {
    EARN,       // Earned from purchase
    REDEEM,     // Used for redemption
    ADD,        // Manually added by admin
    DEDUCT,     // Manually deducted by admin
    EXPIRE,     // Points expired
    ADJUST      // General adjustment
}
