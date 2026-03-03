package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.AssignPermissionRequest;
import org.example.toancoffeeshop.dto.request.AssignRoleRequest;
import org.example.toancoffeeshop.dto.request.PermissionRequest;
import org.example.toancoffeeshop.dto.request.RoleRequest;
import org.example.toancoffeeshop.dto.response.PermissionResponse;
import org.example.toancoffeeshop.dto.response.RoleResponse;
import org.example.toancoffeeshop.dto.response.UserResponse;

import java.util.List;

public interface RoleService {
    // CRUD Role
    RoleResponse createRole(RoleRequest request);
    List<RoleResponse> getAllRoles();
    RoleResponse getRoleById(Long id);
    RoleResponse updateRole(Long id, RoleRequest request);
    void deleteRole(Long id);

    // Assign Permission to Role
    RoleResponse assignPermissionsToRole(Long roleId, AssignPermissionRequest request);

    // CRUD Permission
    PermissionResponse createPermission(PermissionRequest request);
    List<PermissionResponse> getAllPermissions();
    PermissionResponse getPermissionById(Long id);
    PermissionResponse updatePermission(Long id, PermissionRequest request);
    void deletePermission(Long id);

    // Gán role cho user
    UserResponse assignRolesToUser(Long userId, AssignRoleRequest request);
    // Lock / Unlock user
    UserResponse lockUser(Long userId);
    UserResponse unlockUser(Long userId);
    // Lấy danh sách user
    List<UserResponse> getAllUsers();
    UserResponse getUserById(Long userId);
}
