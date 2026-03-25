package org.example.toancoffeeshop.service.impl;

import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.request.AssignPermissionRequest;
import org.example.toancoffeeshop.dto.request.AssignRoleRequest;
import org.example.toancoffeeshop.dto.request.PermissionRequest;
import org.example.toancoffeeshop.dto.request.RoleRequest;
import org.example.toancoffeeshop.dto.response.PermissionResponse;
import org.example.toancoffeeshop.dto.response.RoleResponse;
import org.example.toancoffeeshop.dto.response.UserResponse;
import org.example.toancoffeeshop.entity.Permission;
import org.example.toancoffeeshop.entity.Role;
import org.example.toancoffeeshop.entity.User;
import org.example.toancoffeeshop.exception.BadRequestException;
import org.example.toancoffeeshop.exception.ResourceNotFoundException;
import org.example.toancoffeeshop.repository.PermissionRepository;
import org.example.toancoffeeshop.repository.RoleRepository;
import org.example.toancoffeeshop.repository.UserRepository;
import org.example.toancoffeeshop.service.RoleService;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RoleServiceImpl implements RoleService {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PermissionRepository permissionRepository;
    private final AuthServiceImpl authService;

    // ─────────────────────────────────────────────────────────────
    // CRUD ROLE
    // ─────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public RoleResponse createRole(RoleRequest request) {
        String name = request.getName().toUpperCase();
        if (!name.startsWith("ROLE_")) name = "ROLE_" + name;

        if (roleRepository.existsByName(name)) {
            throw new BadRequestException("Role đã tồn tại: " + name);
        }

        Role role = Role.builder()
                .name(name)
                .description(request.getDescription())
                .build();

        return toResponse(roleRepository.save(role));
    }

    @Override
    public List<RoleResponse> getAllRoles() {
        return roleRepository.findAll().stream()
                .map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public RoleResponse getRoleById(Long id) {
        return toResponse(findRoleById(id));
    }

    @Override
    @Transactional
    public RoleResponse updateRole(Long id, RoleRequest request) {
        Role role = findRoleById(id);
        String name = request.getName().toUpperCase();
        if (!name.startsWith("ROLE_")) name = "ROLE_" + name;

        if (!role.getName().equals(name) && roleRepository.existsByName(name)) {
            throw new BadRequestException("Tên role đã tồn tại: " + name);
        }

        role.setName(name);
        role.setDescription(request.getDescription());
        return toResponse(roleRepository.save(role));
    }

    @Override
    @Transactional
    public void deleteRole(Long id) {
        Role role = findRoleById(id);

        // Kiểm tra có user nào đang dùng role này không
        if (role.getUsers() != null && !role.getUsers().isEmpty()) {
            throw new BadRequestException(
                    "Không thể xóa role đang được gán cho " + role.getUsers().size() + " user");
        }

        roleRepository.delete(role);
    }

    // ─────────────────────────────────────────────────────────────
    // ASSIGN PERMISSIONS TO ROLE
    // ─────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public RoleResponse assignPermissionsToRole(Long roleId, AssignPermissionRequest request) {
        Role role = findRoleById(roleId);

        Set<Permission> permissions = new HashSet<>();
        for (Long permId : request.getPermissionIds()) {
            permissions.add(permissionRepository.findById(permId)
                    .orElseThrow(() -> new ResourceNotFoundException("Permission", "id", permId)));
        }

        role.setPermissions(permissions);
        return toResponse(roleRepository.save(role));
    }

    // ─────────────────────────────────────────────────────────────
    // CRUD PERMISSION
    // ─────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public PermissionResponse createPermission(PermissionRequest request) {
        String name = request.getName().toUpperCase();
        if (permissionRepository.existsByName(name)) {
            throw new BadRequestException("Permission đã tồn tại: " + name);
        }
        Permission permission = Permission.builder()
                .name(name)
                .description(request.getDescription())
                .build();
        return toPermissionResponse(permissionRepository.save(permission));
    }

    @Override
    public List<PermissionResponse> getAllPermissions() {
        return permissionRepository.findAll().stream()
                .map(this::toPermissionResponse).collect(Collectors.toList());
    }

    @Override
    public PermissionResponse getPermissionById(Long id) {
        return toPermissionResponse(findPermissionById(id));
    }

    @Override
    @Transactional
    public PermissionResponse updatePermission(Long id, PermissionRequest request) {
        Permission permission = findPermissionById(id);
        String name = request.getName().toUpperCase();

        if (!permission.getName().equals(name) && permissionRepository.existsByName(name)) {
            throw new BadRequestException("Tên permission đã tồn tại: " + name);
        }

        permission.setName(name);
        permission.setDescription(request.getDescription());
        return toPermissionResponse(permissionRepository.save(permission));
    }

    @Override
    @Transactional
    public void deletePermission(Long id) {
        Permission permission = findPermissionById(id);
        if (permission.getRoles() != null && !permission.getRoles().isEmpty()) {
            throw new BadRequestException(
                    "Không thể xóa permission đang được gán cho " + permission.getRoles().size() + " role");
        }
        permissionRepository.delete(permission);
    }

    // ─────────────────────────────────────────────────────────────
    // ASSIGN ROLE TO USER
    // ─────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public UserResponse assignRolesToUser(Long userId, AssignRoleRequest request) {
        User user = findUserById(userId);

        Set<Role> roles = new HashSet<>();
        for (Long roleId : request.getRoleIds()) {
            roles.add(roleRepository.findById(roleId)
                    .orElseThrow(() -> new ResourceNotFoundException("Role", "id", roleId)));
        }

        user.setRoles(roles);
        return authService.toUserResponse(userRepository.save(user));
    }

    // ─────────────────────────────────────────────────────────────
    // LOCK / UNLOCK USER
    // ─────────────────────────────────────────────────────────────

    @Override
    @Transactional
    public UserResponse lockUser(Long userId) {
        User user = findUserById(userId);

        User actor = getCurrentAuthenticatedUser();
        boolean isAdminActor = hasRole(actor, "ROLE_ADMIN");
        boolean isManagerActor = hasRole(actor, "ROLE_MANAGER");

        if (isManagerActor && !isAdminActor) {
            if (actor.getId().equals(user.getId())) {
                throw new AccessDeniedException("Manager không thể tự khóa chính mình");
            }
            if (hasRole(user, "ROLE_ADMIN") || hasRole(user, "ROLE_MANAGER")) {
                throw new AccessDeniedException("Manager chỉ được khóa tài khoản user dưới quyền");
            }
        }

        if (!user.getIsActive()) {
            throw new BadRequestException("Tài khoản đã bị khóa rồi");
        }
        user.setIsActive(false);
        return authService.toUserResponse(userRepository.save(user));
    }

    @Override
    @Transactional
    public UserResponse unlockUser(Long userId) {
        User user = findUserById(userId);
        if (user.getIsActive()) {
            throw new BadRequestException("Tài khoản đang hoạt động, chưa bị khóa");
        }
        user.setIsActive(true);
        return authService.toUserResponse(userRepository.save(user));
    }

    // ─────────────────────────────────────────────────────────────
    // GET USERS (admin)
    // ─────────────────────────────────────────────────────────────

    @Override
    public List<UserResponse> getAllUsers() {
        User actor = getCurrentAuthenticatedUser();
        boolean isAdminActor = hasRole(actor, "ROLE_ADMIN");
        boolean isManagerActor = hasRole(actor, "ROLE_MANAGER");

        return userRepository.findAll().stream()
                .filter(user -> {
                    if (isManagerActor && !isAdminActor) {
                        return !hasRole(user, "ROLE_ADMIN")
                                && !hasRole(user, "ROLE_MANAGER")
                                && !actor.getId().equals(user.getId());
                    }
                    return true;
                })
                .map(authService::toUserResponse).collect(Collectors.toList());
    }

    @Override
    public UserResponse getUserById(Long userId) {
        return authService.toUserResponse(findUserById(userId));
    }

    // ─────────────────────────────────────────────────────────────
    // PRIVATE HELPERS
    // ─────────────────────────────────────────────────────────────

    private Role findRoleById(Long id) {
        return roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role", "id", id));
    }

    private User findUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
    }

    private User getCurrentAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getName() == null) {
            throw new AccessDeniedException("Không xác định được người dùng hiện tại");
        }
        return userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", authentication.getName()));
    }

    private boolean hasRole(User user, String roleName) {
        return user.getRoles() != null && user.getRoles().stream()
                .anyMatch(role -> roleName.equals(role.getName()));
    }

    private Permission findPermissionById(Long id) {
        return permissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Permission", "id", id));
    }

    private RoleResponse toResponse(Role role) {
        Set<PermissionResponse> permResponses = null;
        if (role.getPermissions() != null) {
            permResponses = role.getPermissions().stream()
                    .map(this::toPermissionResponse)
                    .collect(Collectors.toSet());
        }
        return RoleResponse.builder()
                .id(role.getId())
                .name(role.getName())
                .description(role.getDescription())
                .permissions(permResponses)
                .build();
    }

    private PermissionResponse toPermissionResponse(Permission permission) {
        return PermissionResponse.builder()
                .id(permission.getId())
                .name(permission.getName())
                .description(permission.getDescription())
                .build();
    }
}
