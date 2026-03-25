package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.CustomerOrder;
import org.example.toancoffeeshop.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {

    // Lấy lịch sử đơn hàng của customer (có phân trang)
    Page<CustomerOrder> findByCustomerIdOrderByCreatedAtDesc(Long customerId, Pageable pageable);

    // Lọc thêm theo status
    Page<CustomerOrder> findByCustomerIdAndStatusOrderByCreatedAtDesc(
            Long customerId, OrderStatus status, Pageable pageable);

    // Lọc theo khoảng thời gian
    Page<CustomerOrder> findByCustomerIdAndCreatedAtBetweenOrderByCreatedAtDesc(
            Long customerId, LocalDateTime from, LocalDateTime to, Pageable pageable);

    Optional<CustomerOrder> findByOrderCode(String orderCode);
    boolean existsByOrderCode(String orderCode);

    Optional<CustomerOrder> findByIdAndCustomerId(Long id, Long customerId);

        List<CustomerOrder> findByCustomerIdIn(Collection<Long> customerIds);
}
