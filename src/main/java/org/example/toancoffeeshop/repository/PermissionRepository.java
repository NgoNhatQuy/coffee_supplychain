package org.example.toancoffeeshop.repository;

import org.example.toancoffeeshop.entity.Permission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PermissionRepository extends JpaRepository<Permission, Long> {
    boolean existsByName(String name);
    java.util.Optional<Permission> findByName(String name);
}
