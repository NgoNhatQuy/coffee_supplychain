package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.Permission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PermissionRepository extends JpaRepository<Permission, Long> {
    /**
     * Check if a permission exists by name
     * @param name the permission name (e.g., "LOYALTY:CONFIG")
     * @return true if permission exists, false otherwise
     */
    boolean existsByName(String name);

    /**
     * Find a permission by name
     * @param name the permission name
     * @return Optional containing the permission if found
     */
    Optional<Permission> findByName(String name);
}
