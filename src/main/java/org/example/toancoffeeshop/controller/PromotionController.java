package org.example.toancoffeeshop.controller;

import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.example.toancoffeeshop.dto.request.PromotionTargetRequest;
import org.example.toancoffeeshop.dto.request.PromotionRequest;
import org.example.toancoffeeshop.entity.CustomerOrder;
import org.example.toancoffeeshop.entity.Promotion;
import org.example.toancoffeeshop.repository.CouponRepository;
import org.example.toancoffeeshop.repository.CustomerOrderRepository;
import org.example.toancoffeeshop.service.PromotionService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/promotions", "/promotions"})
@RequiredArgsConstructor
public class PromotionController {

    private final PromotionService promotionService;
    private final CouponRepository couponRepository;
    private final CustomerOrderRepository customerOrderRepository;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('PROMOTION:READ','ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<Page<Promotion>> getPromotions(
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "type", required = false) String type,
            @RequestParam(value = "sort_by", defaultValue = "created_at") String sortBy,
            @RequestParam(value = "sort_dir", defaultValue = "desc") String sortDir
    ) {
        String mappedSort = mapSortField(sortBy);
        Sort sort = "asc".equalsIgnoreCase(sortDir) ? Sort.by(mappedSort).ascending() : Sort.by(mappedSort).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Promotion> result = promotionService.getAllPromotions(status, type, pageable);
        return ResponseEntity.ok(result);
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('PROMOTION:CREATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Promotion> createPromotion(@RequestBody PromotionRequest request) {
        Promotion p = new Promotion();
        p.setName(request.getName());
        p.setDiscountType(request.getDiscountType());
        p.setDiscountValue(request.getDiscountValue() != null ? request.getDiscountValue() : 0);
        p.setMaxQuantity(request.getMaxQuantity());
        p.setMinOrderAmount(request.getMinOrderAmount());
        p.setMinQuantity(request.getMinQuantity());
        p.setApplicableCategoryIds(request.getApplicableCategoryIds());
        p.setApplicableProductIds(request.getApplicableProductIds());
        p.setMaxUsesPerCustomer(request.getMaxUsesPerCustomer());
        p.setMaxDiscountAmount(request.getMaxDiscountAmount());
        p.setStartDate(request.getStartDate());
        p.setEndDate(request.getEndDate());
        p.setStatus(request.getStatus());
        Promotion created = promotionService.createPromotion(p);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('PROMOTION:READ','ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<Map<String, Object>> getPromotionById(@PathVariable Long id) {
        Promotion promotion = promotionService.getPromotionById(id);
        Map<String, Object> res = new HashMap<>();
        res.put("promotion", promotion);
        res.put("usage_stats", promotionService.getPromotionStats(id));
        return ResponseEntity.ok(res);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('PROMOTION:UPDATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Promotion> updatePromotion(@PathVariable Long id, @RequestBody PromotionRequest request) {
        Promotion updated = promotionService.updatePromotion(id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('PROMOTION:DELETE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Void> deletePromotion(@PathVariable Long id) {
        promotionService.deletePromotion(id);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/activate")
    @PreAuthorize("hasAnyAuthority('PROMOTION:UPDATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Void> activatePromotion(@PathVariable Long id) {
        promotionService.activatePromotion(id);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/deactivate")
    @PreAuthorize("hasAnyAuthority('PROMOTION:UPDATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Void> deactivatePromotion(@PathVariable Long id) {
        promotionService.deactivatePromotion(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}/stats")
    public ResponseEntity<?> getStats(@PathVariable Long id) {
        return ResponseEntity.ok(promotionService.getPromotionStats(id));
    }

    @PostMapping("/{promotionId}/segments/{segmentId}/issue-coupons")
    @PreAuthorize("hasAnyAuthority('PROMOTION:UPDATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Void> issueCouponsToSegment(@PathVariable Long promotionId, @PathVariable Long segmentId) {
        promotionService.issueCouponsToSegment(promotionId, segmentId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{promotionId}/target-segments")
    @PreAuthorize("hasAnyAuthority('PROMOTION:UPDATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Void> assignTargetSegments(@PathVariable Long promotionId, @RequestBody PromotionTargetRequest request) {
        promotionService.assignTargetSegments(promotionId, request);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{promotionId}/target-segments/{segmentId}")
    @PreAuthorize("hasAnyAuthority('PROMOTION:UPDATE','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<Void> removeTargetSegment(@PathVariable Long promotionId, @PathVariable Long segmentId) {
        promotionService.removeTargetSegment(promotionId, segmentId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{promotionId}/target-segments")
    @PreAuthorize("hasAnyAuthority('PROMOTION:READ','ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<Set<org.example.toancoffeeshop.dto.response.SegmentResponse>> getPromotionTargetSegmentsAlias(@PathVariable Long promotionId) {
        return ResponseEntity.ok(promotionService.getTargetSegments(promotionId));
    }

    @GetMapping("/{promotionId}/preview-reach")
    @PreAuthorize("hasAnyAuthority('PROMOTION:READ','ROLE_ADMIN','ROLE_MANAGER','ROLE_STAFF')")
    public ResponseEntity<org.example.toancoffeeshop.dto.response.PreviewReachResponse> previewReach(@PathVariable Long promotionId) {
        return ResponseEntity.ok(promotionService.previewReach(promotionId));
    }

    @GetMapping("/{id}/analytics")
    @PreAuthorize("hasAnyAuthority('PROMOTION:REPORT','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<?> getAnalytics(@PathVariable Long id, @RequestParam(value = "format", required = false) String format) {
        org.example.toancoffeeshop.entity.Promotion promo = promotionService.getPromotionById(id);
        List<org.example.toancoffeeshop.entity.Coupon> coupons = couponRepository.findByPromotionId(id);
        long totalUses = coupons.stream().mapToLong(c -> c.getTimesUsed() == null ? 0 : c.getTimesUsed()).sum();
        double totalDiscount = coupons.stream().mapToDouble(c -> (c.getValue() == null ? 0d : c.getValue()) * (c.getTimesUsed() == null ? 0 : c.getTimesUsed())).sum();
        List<Long> usedCustomerIds = coupons.stream()
                .filter(c -> (c.getTimesUsed() == null ? 0 : c.getTimesUsed()) > 0)
                .map(org.example.toancoffeeshop.entity.Coupon::getUserId)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .toList();
        double revenueGenerated = sumRevenueForCustomers(usedCustomerIds);
        double conversionRate = coupons.isEmpty() ? 0d : (double) totalUses * 100d / coupons.size();
        double roi = totalDiscount == 0d ? 0d : ((revenueGenerated - totalDiscount) / totalDiscount) * 100d;

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("total_uses", totalUses);
        m.put("total_discount_given", totalDiscount);
        m.put("total_revenue_generated", revenueGenerated);
        m.put("conversion_rate", conversionRate);
        m.put("roi", roi);
        if (isTabularFormat(format)) {
            m.put("_promotion_name", promo.getName());
            return asTabularResponse(m, format);
        }
        return ResponseEntity.ok(m);
    }

    @GetMapping("/{id}/analytics/usage")
    @PreAuthorize("hasAnyAuthority('PROMOTION:REPORT','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<?> getUsageOverTime(
            @PathVariable Long id,
            @RequestParam(value = "group_by", defaultValue = "day") String groupBy,
            @RequestParam(value = "format", required = false) String format
    ) {
        promotionService.getPromotionById(id);
        List<org.example.toancoffeeshop.entity.Coupon> coupons = couponRepository.findByPromotionId(id);
        List<Long> customerIds = coupons.stream()
                .filter(c -> (c.getTimesUsed() == null ? 0 : c.getTimesUsed()) > 0)
                .map(org.example.toancoffeeshop.entity.Coupon::getUserId)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .toList();

        List<CustomerOrder> orders = customerIds.isEmpty() ? java.util.Collections.emptyList() : customerOrderRepository.findByCustomerIdIn(customerIds);
        String normalizedGroupBy = groupBy == null ? "day" : groupBy.toLowerCase();
        Map<String, Long> grouped = new java.util.TreeMap<>();

        for (CustomerOrder order : orders) {
            LocalDate date = order.getCreatedAt() == null ? LocalDate.now() : order.getCreatedAt().toLocalDate();
            String key;
            if ("month".equals(normalizedGroupBy)) {
                key = date.getYear() + "-" + String.format("%02d", date.getMonthValue());
            } else if ("year".equals(normalizedGroupBy)) {
                key = String.valueOf(date.getYear());
            } else {
                key = date.toString();
            }
            grouped.merge(key, 1L, Long::sum);
        }

        List<Map<String, Object>> series = grouped.entrySet().stream().map(e -> {
            Map<String, Object> point = new LinkedHashMap<>();
            point.put("time", e.getKey());
            point.put("uses", e.getValue());
            return point;
        }).collect(Collectors.toList());

        if (isTabularFormat(format)) return asTabularResponse(series, format);
        return ResponseEntity.ok(series);
    }

    @GetMapping("/{id}/analytics/customers")
    @PreAuthorize("hasAnyAuthority('PROMOTION:REPORT','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<?> getCustomerAnalytics(@PathVariable Long id, @RequestParam(value = "format", required = false) String format) {
        promotionService.getPromotionById(id);
        List<org.example.toancoffeeshop.entity.Coupon> coupons = couponRepository.findByPromotionId(id);
        List<Long> usedCustomerIds = coupons.stream()
                .filter(c -> (c.getTimesUsed() == null ? 0 : c.getTimesUsed()) > 0)
                .map(org.example.toancoffeeshop.entity.Coupon::getUserId)
                .filter(java.util.Objects::nonNull)
                .distinct()
                .toList();
        List<CustomerOrder> orders = usedCustomerIds.isEmpty() ? java.util.Collections.emptyList() : customerOrderRepository.findByCustomerIdIn(usedCustomerIds);

        Map<Long, Long> ordersPerCustomer = orders.stream().collect(Collectors.groupingBy(o -> o.getCustomer().getId(), Collectors.counting()));
        long newCustomers = ordersPerCustomer.values().stream().filter(v -> v == 1L).count();
        long returningCustomers = ordersPerCustomer.values().stream().filter(v -> v > 1L).count();
        double avgOrderValue = orders.stream()
                .map(CustomerOrder::getTotalAmount)
                .filter(java.util.Objects::nonNull)
                .mapToDouble(BigDecimal::doubleValue)
                .average()
                .orElse(0d);

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("unique_customers", usedCustomerIds.size());
        m.put("new_customers", newCustomers);
        m.put("returning_customers", returningCustomers);
        m.put("avg_order_value", avgOrderValue);
        if (isTabularFormat(format)) return asTabularResponse(m, format);
        return ResponseEntity.ok(m);
    }

    @GetMapping("/analytics/compare")
    @PreAuthorize("hasAnyAuthority('PROMOTION:REPORT','ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<?> comparePromotions(@RequestParam("ids") String ids, @RequestParam(value = "format", required = false) String format) {
        List<Map<String, Object>> out = new java.util.ArrayList<>();
        for (String rawId : ids.split(",")) {
            Long id = Long.parseLong(rawId.trim());
            promotionService.getPromotionById(id);
            List<org.example.toancoffeeshop.entity.Coupon> coupons = couponRepository.findByPromotionId(id);
            long totalUses = coupons.stream().mapToLong(c -> c.getTimesUsed() == null ? 0 : c.getTimesUsed()).sum();
            double totalDiscount = coupons.stream().mapToDouble(c -> (c.getValue() == null ? 0d : c.getValue()) * (c.getTimesUsed() == null ? 0 : c.getTimesUsed())).sum();
            List<Long> usedCustomerIds = coupons.stream()
                    .filter(c -> (c.getTimesUsed() == null ? 0 : c.getTimesUsed()) > 0)
                    .map(org.example.toancoffeeshop.entity.Coupon::getUserId)
                    .filter(java.util.Objects::nonNull)
                    .distinct()
                    .toList();
            double revenueGenerated = sumRevenueForCustomers(usedCustomerIds);
            double roi = totalDiscount == 0d ? 0d : ((revenueGenerated - totalDiscount) / totalDiscount) * 100d;

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("promotion_id", id);
            m.put("total_uses", totalUses);
            m.put("total_discount_given", totalDiscount);
            m.put("total_revenue_generated", revenueGenerated);
            m.put("roi", roi);
            out.add(m);
        }
        if (isTabularFormat(format)) return asTabularResponse(out, format);
        return ResponseEntity.ok(out);
    }

    private static String mapSortField(String sortBy) {
        if (sortBy == null || sortBy.isBlank()) return "createdAt";
        return switch (sortBy) {
            case "start_date", "startDate" -> "startDate";
            case "end_date", "endDate" -> "endDate";
            case "created_at", "createdAt" -> "createdAt";
            default -> "createdAt";
        };
    }

    private static boolean isTabularFormat(String format) {
        return "excel".equalsIgnoreCase(format);
    }

    private ResponseEntity<?> asTabularResponse(Object body, String format) {
        String promotionNamePrefix = "";
        if (body instanceof Map<?, ?> map && map.containsKey("_promotion_name")) {
            promotionNamePrefix = (String) map.get("_promotion_name");
            map.remove("_promotion_name");
        }
        
        byte[] excelBytes = generateExcelFile(body, promotionNamePrefix);
        return ResponseEntity.ok()
                .header("Content-Disposition", "attachment; filename=analytics.xlsx")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(excelBytes);
    }

    private byte[] generateExcelFile(Object body, String promotionNamePrefix) {
        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet("Analytics");
            
            Font titleFont = workbook.createFont();
            titleFont.setFontName("Times New Roman");
            titleFont.setFontHeightInPoints((short) 12);
            titleFont.setBold(true);
            
            Font dataFont = workbook.createFont();
            dataFont.setFontName("Times New Roman");
            dataFont.setFontHeightInPoints((short) 11);
            
            CellStyle titleStyle = workbook.createCellStyle();
            titleStyle.setFont(titleFont);
            
            CellStyle dataStyle = workbook.createCellStyle();
            dataStyle.setFont(dataFont);
            
            int rowNum = 0;
            
            if (!promotionNamePrefix.isEmpty()) {
                Row titleRow = sheet.createRow(rowNum++);
                Cell titleCell = titleRow.createCell(0);
                titleCell.setCellValue("Phân tích - " + promotionNamePrefix);
                titleCell.setCellStyle(titleStyle);
                sheet.autoSizeColumn(0);
                rowNum++;
            }
            
            if (body instanceof Map<?, ?> map) {
                for (Map.Entry<?, ?> entry : map.entrySet()) {
                    Row row = sheet.createRow(rowNum++);
                    Cell labelCell = row.createCell(0);
                    labelCell.setCellValue(mapMetricLabel((String) entry.getKey()));
                    labelCell.setCellStyle(dataStyle);
                    
                    Cell valueCell = row.createCell(1);
                    valueCell.setCellValue(formatMetricValue((String) entry.getKey(), entry.getValue()));
                    valueCell.setCellStyle(dataStyle);
                }
            } else if (body instanceof List<?> list && !list.isEmpty() && list.get(0) instanceof Map<?, ?>) {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> rows = (List<Map<String, Object>>) body;
                List<String> headers = new java.util.ArrayList<>(rows.get(0).keySet());
                
                Row headerRow = sheet.createRow(rowNum++);
                for (int i = 0; i < headers.size(); i++) {
                    Cell cell = headerRow.createCell(i);
                    cell.setCellValue(mapMetricLabel(headers.get(i)));
                    cell.setCellStyle(titleStyle);
                }
                
                for (Map<String, Object> dataRow : rows) {
                    Row row = sheet.createRow(rowNum++);
                    for (int i = 0; i < headers.size(); i++) {
                        Cell cell = row.createCell(i);
                        cell.setCellValue(formatMetricValue(headers.get(i), dataRow.get(headers.get(i))));
                        cell.setCellStyle(dataStyle);
                    }
                }
                
                for (int i = 0; i < headers.size(); i++) {
                    sheet.autoSizeColumn(i);
                }
            }
            
            java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream();
            workbook.write(baos);
            return baos.toByteArray();
        } catch (java.io.IOException e) {
            throw new RuntimeException("Error generating Excel file", e);
        }
    }

    private double sumRevenueForCustomers(List<Long> customerIds) {
        if (customerIds == null || customerIds.isEmpty()) return 0d;
        return customerOrderRepository.findByCustomerIdIn(customerIds).stream()
                .map(CustomerOrder::getTotalAmount)
                .filter(java.util.Objects::nonNull)
                .mapToDouble(BigDecimal::doubleValue)
                .sum();
    }

    private static String mapMetricLabel(String metricKey) {
        return switch (metricKey) {
            case "total_uses" -> "Tổng lượt dùng";
            case "total_discount_given" -> "Tổng tiền đã giảm";
            case "total_revenue_generated" -> "Tổng doanh thu tạo ra";
            case "conversion_rate" -> "Tỷ lệ chuyển đổi";
            case "roi" -> "ROI";
            case "unique_customers" -> "Tổng khách hàng";
            case "new_customers" -> "Khách mới";
            case "returning_customers" -> "Khách quay lại";
            case "avg_order_value" -> "Giá trị đơn trung bình";
            case "time" -> "Thời gian";
            case "uses" -> "Lượt dùng";
            default -> metricKey;
        };
    }

    private static String formatMetricValue(String metricKey, Object value) {
        if (value == null) return "";
        if ("total_discount_given".equals(metricKey) || "total_revenue_generated".equals(metricKey) || "avg_order_value".equals(metricKey)) {
            double num = Double.parseDouble(value.toString());
            return String.format("₫%,.0f", num);
        }
        if ("conversion_rate".equals(metricKey) || "roi".equals(metricKey)) {
            return String.format("%.2f%%", Double.parseDouble(value.toString()));
        }
        return value.toString();
    }
}
