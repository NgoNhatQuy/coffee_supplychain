package org.example.toancoffeeshop.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.toancoffeeshop.enums.LoyaltyPermission;
import org.example.toancoffeeshop.entity.Permission;
import org.example.toancoffeeshop.repository.PermissionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Database Initializer for Loyalty Program Permissions
 * 
 * Automatically inserts loyalty permissions into the database on application startup
 * if they don't already exist. This ensures all required permissions are available
 * for role-based access control without manual SQL execution.
 * 
 * Stories: 23, 24, 25, 26
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class LoyaltyPermissionInitializer implements CommandLineRunner {

    private final PermissionRepository permissionRepository;

    @Override
    public void run(String... args) throws Exception {
        initializeLoyaltyPermissions();
    }

    /**
     * Initialize all loyalty permissions from the LoyaltyPermission enum.
     * Each permission is created if it doesn't already exist in the database.
     */
    private void initializeLoyaltyPermissions() {
        try {
            log.info("Initializing loyalty program permissions...");
            int created = 0;
            int existing = 0;
            
            for (LoyaltyPermission loyaltyPermission : LoyaltyPermission.values()) {
                String permissionCode = loyaltyPermission.getCode();
                
                // Check if permission already exists
                boolean existsPermission = permissionRepository.existsByName(permissionCode);
                
                if (!existsPermission) {
                    Permission permission = new Permission();
                    permission.setName(permissionCode);
                    permission.setDescription(loyaltyPermission.getDescription());
                    
                    permissionRepository.save(permission);
                    log.debug("✓ Created permission: {}", permissionCode);
                    created++;
                } else {
                    log.debug("→ Permission already exists: {}", permissionCode);
                    existing++;
                }
            }
            
            log.info("Loyalty permissions initialization completed. Created: {}, Existing: {}", created, existing);
        } catch (Exception e) {
            log.error("Error initializing loyalty permissions", e);
            throw new RuntimeException("Failed to initialize loyalty permissions", e);
        }
    }
}
