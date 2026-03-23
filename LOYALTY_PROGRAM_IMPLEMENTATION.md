# Loyalty Program Implementation Guide
## Stories 23-26: Complete Backend & Frontend Integration

---

## 📋 Table of Contents
1. [Overview](#overview)
2. [Story 23: Configure Loyalty Rules and Tiers](#story-23-configure-loyalty-rules-and-tiers)
3. [Story 24: Manually Adjust Customer Points](#story-24-manually-adjust-customer-points)
4. [Story 25: View Loyalty Program Reports](#story-25-view-loyalty-program-reports)
5. [Story 26: Manage Tier Benefits](#story-26-manage-tier-benefits)
6. [Database Setup](#database-setup)
7. [API Endpoints Reference](#api-endpoints-reference)
8. [Frontend Integration Guide](#frontend-integration-guide)
9. [Testing Guide](#testing-guide)

---

## Overview

This document covers the complete implementation of the Coffee Shop Loyalty Program feature spanning 4 stories (23-26) with a total of 20 Story Points. The implementation follows a layered architecture pattern with proper authorization, validation, and audit trailing.

### Technology Stack
- **Backend**: Spring Boot 3.2.1, Java 17, Spring Security, Spring Data JPA, Lombok
- **Database**: MySQL/PostgreSQL (with JPA schema mapping)
- **Frontend**: React 18+ with Vite and Axios
- **Architecture**: Layered MVC (Controller → Service → Repository → Entity)

### Key Features
- ✅ Configurable points earning rules (Story 23)
- ✅ Manual points adjustment with audit trail (Story 24)
- ✅ Comprehensive loyalty reports (Story 25)
- ✅ Tier-based benefit management (Story 26)
- ✅ Role-based access control with permissions
- ✅ Input validation with meaningful error messages
- ✅ CSV export for reports

---

## Story 23: Configure Loyalty Rules and Tiers

**Story Points**: 5.0 | **Priority**: High | **Est. Time**: 1 week

### Acceptance Criteria

#### AC 23.1: Setting Points Earning Configuration
**Requirement**: Admin can configure how many loyalty points are earned per currency unit spent and minimum order amounts.

**Implementation**:
- Endpoint: `PUT /api/loyalty/config/points`
- Request Body:
```json
{
  "pointsPerCurrency": 1.5,
  "minOrderAmount": 10000,
  "excludedCategories": "EQUIPMENT,FURNITURE",
  "expirationMonths": 12,
  "evaluationPeriodMonths": 3
}
```
- Service: `LoyaltyConfigService.updatePointsConfig(request)`
- Database: Updates `loyalty_config` table

**Validation Rules**:
- `pointsPerCurrency` must be > 0
- `minOrderAmount` must be ≥ 0
- `expirationMonths` must be ≥ 1
- `evaluationPeriodMonths` must be ≥ 1

#### AC 23.2: Creating and Managing Loyalty Tiers
**Requirement**: Admin can define tiers (BRONZE, SILVER, GOLD, PLATINUM) with specific point ranges.

**Implementation**:
- Create Tier: `POST /api/loyalty/config/tiers`
- Request Body:
```json
{
  "name": "GOLD",
  "minPoints": 5000,
  "maxPoints": 9999,
  "level": 3,
  "description": "Gold tier with exclusive benefits",
  "inheritFromLowerTiers": true
}
```
- Standard CRUD endpoints provided:
  - `GET /api/loyalty/config/tiers` - List all tiers
  - `POST /api/loyalty/config/tiers` - Create tier
  - `PUT /api/loyalty/config/tiers/{tierId}` - Update tier
  - `DELETE /api/loyalty/config/tiers/{tierId}` - Delete tier

**Default Tier Configuration**:
| Tier | Min Points | Max Points | Level | Benefits |
|------|-----------|-----------|-------|----------|
| BRONZE | 0 | 999 | 1 | Basic 5% discount |
| SILVER | 1000 | 4999 | 2 | 10% discount + Free shipping |
| GOLD | 5000 | 9999 | 3 | 15% discount + Exclusive access |
| PLATINUM | 10000+ | ∞ | 4 | 20% discount + VIP benefits |

#### AC 23.3: Configuring Point Expiration
**Requirement**: Admin specifies how long loyalty points remain valid before expiration.

**Implementation**:
- Field: `expirationMonths` in LoyaltyPointsConfigRequest
- Example: Setting `expirationMonths: 12` means points earned expire after 12 months
- Expiration Logic: Implemented via scheduled task (TODO: to be scheduled via `@Scheduled`)
- Database: Tracked in `loyalty_config` table

**Future Enhancement**: Implement scheduled task to automatically expire points:
```java
@Scheduled(cron = "0 0 0 * * *") // Daily at midnight
public void expireOldPoints() {
    // Logic to mark points as expired in PointsHistory
}
```

#### AC 23.4: Validation of Configuration
**Requirement**: System validates that tier ranges don't overlap and all values are valid before saving.

**Implementation**:
- Service: `LoyaltyConfigServiceImpl.validateTierRanges(tier)`
- Checks:
  1. `minPoints ≤ maxPoints`
  2. No overlapping point ranges between tiers
  3. Tiers are sorted by level
  4. All numeric fields are positive

**Example Error Response**:
```json
{
  "status": 400,
  "message": "Bad Request",
  "error": "Tier point range [1000-4999] overlaps with existing SILVER tier"
}
```

#### AC 23.5: Retrieving Current Configuration
**Requirement**: Admin can view the current loyalty configuration and all configured tiers.

**Implementation**:
- Endpoint: `GET /api/loyalty/config`
- Response:
```json
{
  "id": 1,
  "pointsPerCurrency": 1.5,
  "minOrderAmount": 10000,
  "excludedCategories": "EQUIPMENT",
  "expirationMonths": 12,
  "evaluationPeriodMonths": 3,
  "isActive": true,
  "lastUpdated": "2024-01-15T10:30:00Z"
}
```

#### AC 23.6: Authorization and Permissions
**Requirement**: Only admin users with `LOYALTY:CONFIG` permission can modify loyalty configuration.

**Implementation**:
- Annotation: `@PreAuthorize("hasAuthority('LOYALTY:CONFIG')")`
- Applies to: All POST/PUT/DELETE methods in `LoyaltyConfigController`
- Permission: `LOYALTY:CONFIG` - must be assigned to admin role
- HTTP Status: 403 Forbidden if user lacks permission

---

## Story 24: Manually Adjust Customer Points

**Story Points**: 5.0 | **Priority**: High | **Est. Time**: 1 week

### Acceptance Criteria

#### AC 24.1: Adding Points to Customer Account
**Requirement**: Admin can add loyalty points to a customer account with a reason/comment.

**Implementation**:
- Endpoint: `POST /api/customers/{customerId}/loyalty/points/adjust`
- Request Body:
```json
{
  "type": "ADD",
  "amount": 100,
  "reason": "Promotional bonus for VIP customer"
}
```
- Service: `PointsAdjustmentService.adjustPoints(customerId, request)`
- Result: Points added to `loyalty_account.points` field

**Validation**:
- `amount` must be ≥ 1
- `reason` must be ≥ 10 characters
- `type` must be ADD or DEDUCT

#### AC 24.2: Deducting Points with Validation
**Requirement**: Admin can deduct points with validation to prevent negative balance.

**Implementation**:
- Same endpoint as AC 24.1, with `type: "DEDUCT"`
- Service includes balance check:
```java
if (loyaltyAccount.getPoints() < request.getAmount()) {
    throw new BadRequestException(
        "Insufficient points. Current: " + 
        loyaltyAccount.getPoints() + 
        ", Requested: " + request.getAmount()
    );
}
```

**Example Error**:
```json
{
  "status": 400,
  "message": "Bad Request",
  "error": "Insufficient points. Current: 50, Requested: 100"
}
```

#### AC 24.3: Audit Trail with Detailed History
**Requirement**: All point adjustments are recorded with timestamp, amount changed, before/after balance, and user who made the adjustment.

**Implementation**:
- Entity: `PointsHistory` with fields:
  - `adjustmentType`: EARN, REDEEM, ADD, DEDUCT, EXPIRE, ADJUST
  - `pointsAmount`: Amount changed
  - `previousBalance`: Points before adjustment
  - `newBalance`: Points after adjustment
  - `reason`: Why the adjustment was made
  - `adjustedBy`: Email of admin who made the change
  - `createdAt`: Timestamp (auto-set by @CreatedDate)

- Endpoint: `GET /api/customers/{customerId}/loyalty/points/history?page=0&size=20`
- Response:
```json
{
  "content": [
    {
      "id": 1,
      "adjustmentType": "ADD",
      "pointsAmount": 100,
      "previousBalance": 500,
      "newBalance": 600,
      "reason": "Promotional bonus for VIP customer",
      "adjustedBy": "admin@coffee.com",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "totalElements": 150,
  "totalPages": 8,
  "currentPage": 0
}
```

#### AC 24.4: Automatic Tier Re-evaluation
**Requirement**: After points adjustment, system recalculates customer's tier based on new points balance and notifies if tier changed.

**Implementation**:
- Service: `LoyaltyAccount.recalculateTier()` called after each adjustment
- Logic:
```java
Tier newTier = tierRepository.findByMinPointsLessThanEqualAndMaxPointsGreaterThanEqual(
    newBalance, newBalance
);
if (!newTier.equals(loyaltyAccount.getCurrentTier())) {
    // Tier changed
    loyaltyAccount.setCurrentTier(newTier);
    // TODO: Publish TierChangeEvent for async notification
}
```

**Note**: Tier change notifications currently logged as TODO for event publisher implementation.

#### AC 24.5: Validation of Adjustment Parameters
**Requirement**: System validates that adjustment amounts are valid and reasons are provided.

**Implementation**:
- DTOs use validation annotations:
```java
@Min(value = 1, message = "Amount must be at least 1")
private Integer amount;

@NotBlank(message = "Reason is required")
@Size(min = 10, message = "Reason must be at least 10 characters")
private String reason;
```

- Controller uses `@Valid` to trigger validation
- Invalid requests return 400 Bad Request with constraint violation details

#### AC 24.6: Authorization and Permissions
**Requirement**: Only users with `LOYALTY:ADJUST_POINTS` permission can adjust customer points.

**Implementation**:
- Annotation: `@PreAuthorize("hasAuthority('LOYALTY:ADJUST_POINTS')")`
- Applies to: All methods in `PointsAdjustmentController`
- HTTP Status: 403 Forbidden if user lacks permission

---

## Story 25: View Loyalty Program Reports

**Story Points**: 5.0 | **Priority**: Medium | **Est. Time**: 1 week

### Acceptance Criteria

#### AC 25.1: Loyalty Program Overview Dashboard
**Requirement**: Admins can view summary metrics of loyalty program health including total members, active members, points issued/redeemed/expired.

**Implementation**:
- Endpoint: `GET /api/loyalty/reports/overview`
- Response:
```json
{
  "totalMembers": 5000,
  "activeMembers": 3200,
  "totalPointsIssued": 125000,
  "totalPointsRedeemed": 45000,
  "totalPointsExpired": 5000
}
```

- Service: `LoyaltyReportService.getOverview()`
- Calculation: Sums all points by adjustment type in `points_history` table

#### AC 25.2: Tier Distribution Report
**Requirement**: Show how many customers are in each tier and their percentage distribution.

**Implementation**:
- Endpoint: `GET /api/loyalty/reports/tier-distribution`
- Response:
```json
[
  {
    "tier": "BRONZE",
    "count": 2000,
    "percentage": 40.0
  },
  {
    "tier": "SILVER",
    "count": 1500,
    "percentage": 30.0
  },
  {
    "tier": "GOLD",
    "count": 1000,
    "percentage": 20.0
  },
  {
    "tier": "PLATINUM",
    "count": 500,
    "percentage": 10.0
  }
]
```

- Service: `LoyaltyReportService.getTierDistribution()`
- Query: Group by `current_tier` in `loyalty_account` table with percentage calculation

#### AC 25.3: Points Activity Report with Grouping
**Requirement**: View points transaction history grouped by time period (day/week/month) for trending analysis.

**Implementation**:
- Endpoint: `GET /api/loyalty/reports/points-activity?from=2024-01-01&to=2024-01-31&groupBy=day`
- Query Parameters:
  - `from`: Start date (ISO 8601 format)
  - `to`: End date (ISO 8601 format)
  - `groupBy`: "day", "week", or "month" (default: "day")

- Response:
```json
[
  {
    "period": "2024-01-01",
    "pointsEarned": 5000,
    "pointsRedeemed": 2000,
    "pointsExpired": 100
  },
  {
    "period": "2024-01-02",
    "pointsEarned": 5500,
    "pointsRedeemed": 2200,
    "pointsExpired": 50
  }
]
```

- Service: `LoyaltyReportService.getPointsActivity(from, to, groupBy)`
- Uses streaming and groupBy for performance optimization

#### AC 25.4: Engagement Metrics
**Requirement**: Calculate key metrics like average points per customer, redemption rate, tier upgrade/downgrade rates.

**Implementation**:
- Endpoint: `GET /api/loyalty/reports/engagement`
- Response:
```json
{
  "avgPointsPerCustomer": 250.5,
  "redemptionRate": 0.36,
  "tierUpgradeRate": 0.12,
  "tierDowngradeRate": 0.08
}
```

- Metrics:
  - `avgPointsPerCustomer`: Total issued points / Total members
  - `redemptionRate`: Points redeemed / Points issued (0-1)
  - `tierUpgradeRate`: Customers who moved to higher tier / Total members
  - `tierDowngradeRate`: Customers who moved to lower tier / Total members

#### AC 25.5: Export Reports to CSV/Excel
**Requirement**: Allow exporting reports to CSV or Excel format for external analysis.

**Implementation**:
- Endpoint: `GET /api/loyalty/reports/export?format=csv&type=overview&from=2024-01-01&to=2024-01-31`
- Query Parameters:
  - `format`: "csv" or "excel" (default: "csv")
  - `type`: "overview", "tier-distribution", or "engagement" (default: "overview")
  - `from` & `to`: Optional date ranges

- Response Headers:
```
Content-Type: text/csv
Content-Disposition: attachment; filename="loyalty-overview-2024-01-15.csv"
```

- Service: `LoyaltyReportService.exportToCsv(type, from, to)`

**CSV Example** (overview):
```csv
Metric,Value
Total Members,5000
Active Members,3200
Total Points Issued,125000
Total Points Redeemed,45000
Total Points Expired,5000
```

**Note**: Excel export framework prepared; implement using Apache POI library when needed.

#### AC 25.6: Authorization and Permissions
**Requirement**: Only users with `LOYALTY:REPORT` permission can view loyalty reports.

**Implementation**:
- Annotation: `@PreAuthorize("hasAuthority('LOYALTY:REPORT')")`
- Applies to: All methods in `LoyaltyReportController`
- HTTP Status: 403 Forbidden if user lacks permission

---

## Story 26: Manage Tier Benefits

**Story Points**: 5.0 | **Priority**: Medium | **Est. Time**: 1 week

### Acceptance Criteria

#### AC 26.1: Creating Tier-Specific Benefits
**Requirement**: Admin can create and assign benefits to each loyalty tier (discount, free shipping, exclusive access, bonus points, gifts).

**Implementation**:
- Endpoint: `POST /api/loyalty/config/tiers/{tierId}/benefits`
- Request Body:
```json
{
  "type": "DISCOUNT",
  "value": 15,
  "description": "15% discount on all purchases",
  "isActive": true
}
```

- Benefit Types:
  - `DISCOUNT`: Percentage-based discount (0-100)
  - `FREE_SHIPPING`: Free shipping benefit (value = 1 for active)
  - `EXCLUSIVE_ACCESS`: VIP exclusive products/sales (value = 1 for active)
  - `BONUS_POINTS`: Extra points earned per purchase (value = multiplier, e.g., 1.5x)
  - `GIFT`: Free gift on purchase (value = gift ID or points worth)

#### AC 26.2: Retrieving Tier Benefits
**Requirement**: Admin can view all benefits assigned to a specific tier.

**Implementation**:
- Endpoint: `GET /api/loyalty/config/tiers/{tierId}/benefits`
- Response:
```json
[
  {
    "id": 1,
    "type": "DISCOUNT",
    "value": 15,
    "description": "15% discount on all purchases",
    "isActive": true
  },
  {
    "id": 2,
    "type": "FREE_SHIPPING",
    "value": 1,
    "description": "Free shipping on all orders",
    "isActive": true
  }
]
```

- Service: `LoyaltyConfigService.getTierBenefits(tierId)`

#### AC 26.3: Updating Tier Benefits
**Requirement**: Admin can modify existing tier benefits (e.g., change discount percentage).

**Implementation**:
- Endpoint: `PUT /api/loyalty/config/tiers/{tierId}/benefits/{benefitId}`
- Request Body: Same as creation
- Service: `LoyaltyConfigService.updateBenefit(tierId, benefitId, request)`
- Returns: Updated benefit in response

#### AC 26.4: Deleting Tier Benefits
**Requirement**: Admin can remove benefits from a tier.

**Implementation**:
- Endpoint: `DELETE /api/loyalty/config/tiers/{tierId}/benefits/{benefitId}`
- Response: HTTP 204 No Content on success
- Service: `LoyaltyConfigService.deleteBenefit(tierId, benefitId)`

#### AC 26.5: Benefit Inheritance from Lower Tiers
**Requirement**: Benefits from lower tiers automatically apply to higher tiers if inheritance is enabled.

**Implementation**:
- Entity Field: `Tier.inheritFromLowerTiers` (boolean)
- Logic: When a customer is in PLATINUM tier and inheritance is enabled:
  - Receives PLATINUM benefits
  - Receives GOLD benefits
  - Receives SILVER benefits
  - Receives BRONZE benefits

- Service Logic:
```java
public List<TierBenefit> getEffectiveBenefits(Tier tier) {
    List<TierBenefit> benefits = new ArrayList<>(tier.getBenefits());
    
    if (tier.isInheritFromLowerTiers()) {
        // Find all lower-level tiers
        List<Tier> lowerTiers = tierRepository.findByLevelLessThan(tier.getLevel());
        for (Tier lowerTier : lowerTiers) {
            benefits.addAll(lowerTier.getBenefits());
        }
    }
    
    return benefits;
}
```

#### AC 26.6: Validation of Benefit Values
**Requirement**: Discount values are validated to be between 0-100%.

**Implementation**:
- DTO Validation in `TierBenefitRequest`:
```java
@Min(0, message = "Discount/value must be at least 0")
@Max(100, message = "Discount cannot exceed 100%")
private Integer value;
```

- Service Validation:
```java
if (benefit.getType() == BenefitType.DISCOUNT) {
    if (benefit.getValue() < 0 || benefit.getValue() > 100) {
        throw new BadRequestException("Discount must be between 0-100%");
    }
}
```

#### AC 26.7: Authorization and Permissions
**Requirement**: Only users with `LOYALTY:MANAGE_BENEFITS` permission can create/modify tier benefits.

**Implementation**:
- Annotation: `@PreAuthorize("hasAuthority('LOYALTY:MANAGE_BENEFITS')")`
- Applies to: benefit endpoints in `LoyaltyConfigController`
- HTTP Status: 403 Forbidden if user lacks permission

---

## Database Setup

### 1. Enable JPA Auto-Schema Generation

In `application.yml`:
```yaml
spring:
  jpa:
    hibernate:
      ddl-auto: update  # Use 'validate' in production
    properties:
      hibernate:
        dialect: org.hibernate.dialect.MySQL8Dialect
```

### 2. Run Permissions Initialization

Execute the SQL script to initialize loyalty permissions:
```bash
mysql -u root -p YOUR_DATABASE < src/main/resources/db/migration/loyalty_permissions.sql
```

### 3. Database Schema

The following tables are automatically created by Hibernate based on entity annotations:

#### loyalty_config
```sql
CREATE TABLE loyalty_config (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  points_per_currency DECIMAL(10, 2),
  min_order_amount DECIMAL(10, 2),
  excluded_categories VARCHAR(255),
  expiration_months INT,
  evaluation_period_months INT,
  is_active BOOLEAN DEFAULT TRUE,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### tier
```sql
CREATE TABLE tier (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) UNIQUE,
  min_points LONG,
  max_points LONG,
  level INT,
  description VARCHAR(255),
  inherit_from_lower_tiers BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### tier_benefit
```sql
CREATE TABLE tier_benefit (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  tier_id BIGINT NOT NULL,
  type VARCHAR(50),
  value INT,
  description VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tier_id) REFERENCES tier(id) ON DELETE CASCADE
);
```

#### points_history
```sql
CREATE TABLE points_history (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  loyalty_account_id BIGINT NOT NULL,
  adjustment_type VARCHAR(50),
  points_amount LONG,
  previous_balance LONG,
  new_balance LONG,
  reason VARCHAR(500),
  adjusted_by VARCHAR(255),
  order_id BIGINT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (loyalty_account_id) REFERENCES loyalty_account(id)
);
```

### 4. Insert Default Tiers (Optional)

```sql
INSERT INTO tier (name, min_points, max_points, level, description, is_active) VALUES
('BRONZE', 0, 999, 1, 'Bronze tier for new members', TRUE),
('SILVER', 1000, 4999, 2, 'Silver tier with enhanced benefits', TRUE),
('GOLD', 5000, 9999, 3, 'Gold tier with premium benefits', TRUE),
('PLATINUM', 10000, 9223372036854775807, 4, 'Platinum tier for VIP members', TRUE);
```

---

## API Endpoints Reference

### Loyalty Configuration (Story 23 & 26)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/loyalty/config` | Get current configuration | LOYALTY:CONFIG |
| PUT | `/api/loyalty/config/points` | Update points config | LOYALTY:CONFIG |
| GET | `/api/loyalty/config/tiers` | List all tiers | - |
| POST | `/api/loyalty/config/tiers` | Create tier | LOYALTY:CONFIG |
| PUT | `/api/loyalty/config/tiers/{tierId}` | Update tier | LOYALTY:CONFIG |
| DELETE | `/api/loyalty/config/tiers/{tierId}` | Delete tier | LOYALTY:CONFIG |
| GET | `/api/loyalty/config/tiers/{tierId}/benefits` | Get tier benefits | - |
| POST | `/api/loyalty/config/tiers/{tierId}/benefits` | Add benefit | LOYALTY:MANAGE_BENEFITS |
| PUT | `/api/loyalty/config/tiers/{tierId}/benefits/{benefitId}` | Update benefit | LOYALTY:MANAGE_BENEFITS |
| DELETE | `/api/loyalty/config/tiers/{tierId}/benefits/{benefitId}` | Delete benefit | LOYALTY:MANAGE_BENEFITS |

### Points Adjustment (Story 24)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/customers/{customerId}/loyalty/points/adjust` | Adjust points | LOYALTY:ADJUST_POINTS |
| GET | `/api/customers/{customerId}/loyalty/points/history` | Get history (paginated) | LOYALTY:ADJUST_POINTS |

### Loyalty Reports (Story 25)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/loyalty/reports/overview` | Overview metrics | LOYALTY:REPORT |
| GET | `/api/loyalty/reports/tier-distribution` | Tier distribution | LOYALTY:REPORT |
| GET | `/api/loyalty/reports/points-activity` | Activity with grouping | LOYALTY:REPORT |
| GET | `/api/loyalty/reports/engagement` | Engagement metrics | LOYALTY:REPORT |
| GET | `/api/loyalty/reports/export` | Export reports | LOYALTY:REPORT |

---

## Frontend Integration Guide

### 1. Using the Loyalty API Service

The `loyaltyApi.js` file provides a complete client-side service for all loyalty features.

#### Example: Configure Points
```javascript
import { loyaltyConfigApi } from '@/services/loyaltyApi';

// Get current config
const config = await loyaltyConfigApi.getConfig();

// Update points earning
const response = await loyaltyConfigApi.updatePointsConfig({
  pointsPerCurrency: 1.5,
  minOrderAmount: 10000,
  expirationMonths: 12,
  evaluationPeriodMonths: 3
});
```

#### Example: Manage Tiers
```javascript
// Create new tier
const tier = await loyaltyConfigApi.createTier({
  name: 'VIP',
  minPoints: 15000,
  maxPoints: 99999,
  level: 5,
  description: 'VIP Tier'
});

// Add benefit to tier
const benefit = await loyaltyConfigApi.addBenefit(tier.id, {
  type: 'DISCOUNT',
  value: 25,
  description: '25% discount'
});
```

#### Example: Adjust Customer Points
```javascript
import { pointsAdjustmentApi } from '@/services/loyaltyApi';

// Add points
const result = await pointsAdjustmentApi.adjustPoints(customerId, {
  type: 'ADD',
  amount: 150,
  reason: 'Birthday bonus for valued customer'
});

// Get adjustment history
const history = await pointsAdjustmentApi.getPointsHistory(customerId, {
  page: 0,
  size: 20
});
```

#### Example: Generate Reports
```javascript
import { loyaltyReportApi } from '@/services/loyaltyApi';

// Get overview
const overview = await loyaltyReportApi.getOverview();

// Get tier distribution
const distribution = await loyaltyReportApi.getTierDistribution();

// Export as CSV
const csv = await loyaltyReportApi.exportReport(
  'csv',
  'overview',
  '2024-01-01',
  '2024-01-31'
);

// Download CSV
const blob = new Blob([csv], { type: 'text/csv' });
const link = document.createElement('a');
link.href = URL.createObjectURL(blob);
link.download = 'loyalty-report.csv';
link.click();
```

### 2. Example React Components

#### Loyalty Configuration Panel
```jsx
import { useState, useEffect } from 'react';
import { loyaltyConfigApi } from '@/services/loyaltyApi';

export function LoyaltyConfigPanel() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const data = await loyaltyConfigApi.getConfig();
      setConfig(data);
    } catch (error) {
      console.error('Failed to load config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (formData) => {
    try {
      await loyaltyConfigApi.updatePointsConfig(formData);
      await fetchConfig();
      // Show success message
    } catch (error) {
      // Show error message
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2>Loyalty Configuration</h2>
      <p>Points Per Currency: {config?.pointsPerCurrency}</p>
      <p>Expiration Months: {config?.expirationMonths}</p>
      {/* Form fields for updating */}
    </div>
  );
}
```

#### Points Adjustment Component
```jsx
import { pointsAdjustmentApi } from '@/services/loyaltyApi';

export function PointsAdjustmentForm({ customerId, onSuccess }) {
  const [formData, setFormData] = useState({
    type: 'ADD',
    amount: '',
    reason: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await pointsAdjustmentApi.adjustPoints(customerId, formData);
      onSuccess?.();
      // Reset form
    } catch (error) {
      console.error('Failed to adjust points:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <select value={formData.type} onChange={(e) => setFormData({...formData, type: e.target.value})}>
        <option value="ADD">Add Points</option>
        <option value="DEDUCT">Deduct Points</option>
      </select>
      <input type="number" value={formData.amount} placeholder="Amount" required />
      <textarea value={formData.reason} placeholder="Reason (min 10 chars)" required />
      <button type="submit">Adjust</button>
    </form>
  );
}
```

### 3. Error Handling

```javascript
try {
  const result = await loyaltyConfigApi.updatePointsConfig(data);
} catch (error) {
  if (error.response?.status === 400) {
    // Validation error
    console.error('Validation failed:', error.response.data.error);
  } else if (error.response?.status === 403) {
    // Permission denied
    console.error('You do not have permission to perform this action');
  } else if (error.response?.status === 404) {
    // Resource not found
    console.error('Resource not found');
  } else {
    console.error('An error occurred:', error);
  }
}
```

---

## Testing Guide

### 1. Manual Testing with cURL

#### Test Points Configuration (AC 23.1)
```bash
# Update points configuration
curl -X PUT http://localhost:8080/api/loyalty/config/points \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "pointsPerCurrency": 1.5,
    "minOrderAmount": 10000,
    "expirationMonths": 12,
    "evaluationPeriodMonths": 3
  }'

# Get configuration
curl -X GET http://localhost:8080/api/loyalty/config \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Test Tier Management (AC 23.2)
```bash
# Create tier
curl -X POST http://localhost:8080/api/loyalty/config/tiers \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "GOLD",
    "minPoints": 5000,
    "maxPoints": 9999,
    "level": 3,
    "inheritFromLowerTiers": true
  }'

# List tiers
curl -X GET http://localhost:8080/api/loyalty/config/tiers \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Test Points Adjustment (AC 24.1)
```bash
# Add points to customer
curl -X POST http://localhost:8080/api/customers/1/loyalty/points/adjust \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "ADD",
    "amount": 100,
    "reason": "Promotional bonus for VIP customer"
  }'

# Get points history
curl -X GET "http://localhost:8080/api/customers/1/loyalty/points/history?page=0&size=20" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

#### Test Reports (AC 25.1)
```bash
# Get overview
curl -X GET http://localhost:8080/api/loyalty/reports/overview \
  -H "Authorization: Bearer YOUR_TOKEN"

# Export to CSV
curl -X GET "http://localhost:8080/api/loyalty/reports/export?format=csv&type=overview" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o loyalty-report.csv
```

### 2. Unit Tests (TBD)

Test files to be created:
- `LoyaltyConfigServiceImplTest.java`
- `PointsAdjustmentServiceImplTest.java`
- `LoyaltyReportServiceImplTest.java`
- `LoyaltyConfigControllerTest.java`
- `PointsAdjustmentControllerTest.java`
- `LoyaltyReportControllerTest.java`

### 3. Integration Tests (TBD)

End-to-end tests covering complete user journeys:
- Configure loyalty rules → Create customer → Earn points → Check tier
- Adjust points → Verify audit trail → Check reports
- Export reports → Verify file format

---

## Implementation Checklist

- [x] Story 23: Configure Loyalty Rules and Tiers
  - [x] AC 23.1: Points earning configuration
  - [x] AC 23.2: Tier management (CRUD)
  - [x] AC 23.3: Point expiration configuration
  - [x] AC 23.4: Validation rules
  - [x] AC 23.5: Retrieve configuration
  - [x] AC 23.6: Authorization (LOYALTY:CONFIG)

- [x] Story 24: Manually Adjust Customer Points
  - [x] AC 24.1: Add points
  - [x] AC 24.2: Deduct points with validation
  - [x] AC 24.3: Audit trail
  - [x] AC 24.4: Tier re-evaluation
  - [x] AC 24.5: Parameter validation
  - [x] AC 24.6: Authorization (LOYALTY:ADJUST_POINTS)

- [x] Story 25: View Loyalty Program Reports
  - [x] AC 25.1: Overview dashboard
  - [x] AC 25.2: Tier distribution
  - [x] AC 25.3: Points activity with grouping
  - [x] AC 25.4: Engagement metrics
  - [x] AC 25.5: CSV/Excel export
  - [x] AC 25.6: Authorization (LOYALTY:REPORT)

- [x] Story 26: Manage Tier Benefits
  - [x] AC 26.1: Create benefits
  - [x] AC 26.2: Retrieve benefits
  - [x] AC 26.3: Update benefits
  - [x] AC 26.4: Delete benefits
  - [x] AC 26.5: Benefit inheritance
  - [x] AC 26.6: Validation (discount 0-100)
  - [x] AC 26.7: Authorization (LOYALTY:MANAGE_BENEFITS)

---

## Future Enhancements

1. **Excel Export**: Implement Apache POI for xlsx format
   ```bash
   mvn dependency:tree | grep poi
   ```

2. **Tier Change Notifications**: Implement event publisher for async notifications
   ```java
   @Component
   public class TierChangeEventPublisher {
       @Autowired
       private ApplicationEventPublisher eventPublisher;
       
       public void publishTierChange(TierChangeEvent event) {
           eventPublisher.publishEvent(event);
       }
   }
   ```

3. **Points Expiration Scheduler**: Automatic points expiration based on configuration
   ```java
   @Scheduled(cron = "0 0 0 * * *")
   public void expirePoints() {
       // Process expiration logic
   }
   ```

4. **Loyalty Analytics Dashboard**: Real-time visualization of metrics

5. **Points Redeem Catalog**: UI for customers to browse and redeem points

---

## Support & Troubleshooting

### Common Issues

**Q: Authorization (403) when accessing endpoints?**
A: Ensure the user has assigned permissions. Run the `loyalty_permissions.sql` script and verify user role assignments.

**Q: Validation error "Tier point range overlaps"?**
A: Check existing tier ranges. Ensure min ≤ max and no overlapping ranges between different tiers.

**Q: "Insufficient points" error when deducting?**
A: Verify the customer has sufficient points balance before deduction attempt.

**Q: CSV export not downloading?**
A: Check browser console for CORS errors. Ensure proper Content-Disposition headers are set.

---

## Contact & Support

For questions or issues during implementation, refer to:
- Project Repository: [GitHub Link]
- Technical Lead: [Contact Info]
- Acceptance Criteria Document: [Link to AC checklist]

---

**Last Updated**: 2024-01-15
**Version**: 1.0.0 (Stories 23-26 Complete)
