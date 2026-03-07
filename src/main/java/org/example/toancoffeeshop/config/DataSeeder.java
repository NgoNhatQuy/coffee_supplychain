package org.example.toancoffeeshop.config;

import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.entity.Permission;
import org.example.toancoffeeshop.entity.Role;
import org.example.toancoffeeshop.repository.PermissionRepository;
import org.example.toancoffeeshop.repository.RoleRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final PermissionRepository permissionRepository;
    private final RoleRepository roleRepository;

    @Override
    public void run(String... args) throws Exception {
        seedPermissions();
        assignPermissionsToRoles();
    }

    private void seedPermissions() {
        var perms = List.of(
                new Permission(null, "PERMISSION_READ", "Quyền đọc", null),
                new Permission(null, "PERMISSION_WRITE", "Quyền ghi", null),
                new Permission(null, "PERMISSION_DELETE", "Quyền xóa", null),
                new Permission(null, "PERMISSION_ADMIN", "Quyền quản trị", null)
        );

        for (Permission p : perms) {
            if (!permissionRepository.existsByName(p.getName())) {
                permissionRepository.save(Permission.builder()
                        .name(p.getName())
                        .description(p.getDescription())
                        .build());
            }
        }
    }

    private void assignPermissionsToRoles() {
        assign("ROLE_ADMIN", Set.of("PERMISSION_READ","PERMISSION_WRITE","PERMISSION_DELETE","PERMISSION_ADMIN"));
        assign("ROLE_MANAGER", Set.of("PERMISSION_READ","PERMISSION_WRITE"));
        assign("ROLE_STAFF", Set.of("PERMISSION_READ"));
        assign("ROLE_USER", Set.of("PERMISSION_READ"));
    }

    private void assign(String roleName, Set<String> permNames) {
        roleRepository.findByName(roleName).ifPresent(role -> {
            Set<Permission> perms = new HashSet<>();
            for (String pn : permNames) {
                permissionRepository.findByName(pn).ifPresent(perms::add);
            }
            role.setPermissions(perms);
            roleRepository.save(role);
        });
    }
}
