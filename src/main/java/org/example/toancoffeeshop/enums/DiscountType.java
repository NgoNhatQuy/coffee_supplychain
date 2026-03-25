package org.example.toancoffeeshop.enums;

public enum DiscountType {
    PERCENTAGE_DISCOUNT,
    FIXED_AMOUNT,
    // Legacy/alternate name sometimes used in DB or client payloads
    FIXED_DISCOUNT,
    BUNDLE,
    // Free shipping promotion type (alternate name used by some clients/DBs)
    FREE_SHIPPING,
    // Buy X get Y promotion type
    BUY_X_GET_Y,
    NONE
}
