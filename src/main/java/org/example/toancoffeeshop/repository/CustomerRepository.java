package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.Customer;
import org.example.toancoffeeshop.enums.LoyaltyTier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findByUserId(Long userId);

    boolean existsByEmail(String email);
    boolean existsByPhone(String phone);

    Optional<Customer> findByEmail(String email);
    Optional<Customer> findByPhone(String phone);
    Optional<Customer> findByEmailIgnoreCase(String email);

    // ======================================================
    // SEARCH CUSTOMER
    // ======================================================

    @Query("""
        SELECT DISTINCT c
        FROM Customer c
        LEFT JOIN c.loyaltyAccount la
        LEFT JOIN c.segments s
        WHERE c.isActive = true

        AND (:keyword IS NULL OR
             LOWER(c.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
             LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
             c.phone LIKE CONCAT('%', :keyword, '%'))

        AND (
              (:tier IS NULL AND :withoutTier = false)
              OR la.tier = :tier
              OR (:withoutTier = true AND la IS NULL)
            )

        AND (
              (:segmentId IS NULL AND :withoutSegment = false)
              OR s.id = :segmentId
              OR (:withoutSegment = true AND c.segments IS EMPTY)
            )
        """)
    Page<Customer> searchCustomers(
            @Param("keyword") String keyword,
            @Param("tier") LoyaltyTier tier,
            @Param("segmentId") Long segmentId,
            @Param("withoutTier") boolean withoutTier,
            @Param("withoutSegment") boolean withoutSegment,
            Pageable pageable
    );

    // ======================================================
    // SEARCH ROLE_USER CUSTOMERS ONLY
    // ======================================================
    
    @Query("""
        SELECT DISTINCT c
        FROM Customer c
        LEFT JOIN c.loyaltyAccount la
        LEFT JOIN c.segments s
        LEFT JOIN c.user u
        LEFT JOIN u.roles r
        WHERE c.isActive = true
        AND u IS NOT NULL
        AND r.name = 'ROLE_USER'
        
        AND (:keyword IS NULL OR
             LOWER(c.fullName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
             LOWER(c.email) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
             c.phone LIKE CONCAT('%', :keyword, '%'))
        
        AND (
              (:tier IS NULL AND :withoutTier = false)
              OR la.tier = :tier
              OR (:withoutTier = true AND la IS NULL)
            )
        
        AND (
              (:segmentId IS NULL AND :withoutSegment = false)
              OR s.id = :segmentId
              OR (:withoutSegment = true AND c.segments IS EMPTY)
            )
        """)
    Page<Customer> searchRoleUsers(
            @Param("keyword") String keyword,
            @Param("tier") LoyaltyTier tier,
            @Param("segmentId") Long segmentId,
            @Param("withoutTier") boolean withoutTier,
            @Param("withoutSegment") boolean withoutSegment,
            Pageable pageable
    );

    // ======================================================
    // AUTO SEGMENT SUPPORT
    // ======================================================

    @Query("""
        SELECT COUNT(c)
        FROM Customer c
        JOIN c.loyaltyAccount la
        WHERE la.tier = :tier
        AND c.isActive = true
    """)
    long countByTier(@Param("tier") LoyaltyTier tier);

    @Query("""
        SELECT c
        FROM Customer c
        JOIN c.loyaltyAccount la
        WHERE la.tier = :tier
        AND c.isActive = true
    """)
    Page<Customer> findByLoyaltyTier(
            @Param("tier") LoyaltyTier tier,
            Pageable pageable
    );
}