package org.example.toancoffeeshop.enums;

/**
 * Enum for Loyalty Program Permissions
 * Stories: 23, 24, 25, 26
 * 
 * This enum defines all permission types required for the loyalty program feature,
 * used in conjunction with @PreAuthorize annotations for role-based access control.
 */
public enum LoyaltyPermission {
    /**
     * Story 23 (AC 23.6): Configure loyalty points rules, tiers, and expiration settings
     * - Create/Update/Delete loyalty tiers
     * - Configure points earning rules
     * - Set point expiration periods
     */
    CONFIG("LOYALTY:CONFIG", "Configure loyalty points rules, tiers, and expiration settings"),

    /**
     * Story 24 (AC 24.6): Manually adjust customer loyalty points
     * - Add points to customer account
     * - Deduct points from customer account
     * - View points adjustment history
     */
    ADJUST_POINTS("LOYALTY:ADJUST_POINTS", "Manually adjust customer loyalty points"),

    /**
     * Story 25 (AC 25.6): View loyalty program reports and metrics
     * - View overview dashboard
     * - View tier distribution
     * - View points activity
     * - View engagement metrics
     * - Export reports to CSV/Excel
     */
    REPORT("LOYALTY:REPORT", "View loyalty program reports and metrics"),

    /**
     * Story 26 (AC 26.7): Create and manage tier benefits
     * - Create/Update/Delete tier benefits
     * - Manage benefit types and values
     * - Configure benefit inheritance
     */
    MANAGE_BENEFITS("LOYALTY:MANAGE_BENEFITS", "Create and manage tier benefits");

    private final String code;
    private final String description;

    LoyaltyPermission(String code, String description) {
        this.code = code;
        this.description = description;
    }

    public String getCode() {
        return code;
    }

    public String getDescription() {
        return description;
    }

    /**
     * Get permission by code (useful for database lookups)
     * @param code the permission code (e.g., "LOYALTY:CONFIG")
     * @return the matching LoyaltyPermission, or null if not found
     */
    public static LoyaltyPermission fromCode(String code) {
        for (LoyaltyPermission permission : values()) {
            if (permission.code.equals(code)) {
                return permission;
            }
        }
        return null;
    }

    @Override
    public String toString() {
        return code;
    }
}
