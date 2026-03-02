package org.example.toancoffeeshop.service;

import org.example.toancoffeeshop.dto.request.AssignRoleRequest;
import org.example.toancoffeeshop.dto.request.RoleRequest;
import org.example.toancoffeeshop.dto.response.RoleResponse;
import org.example.toancoffeeshop.dto.response.UserResponse;

import java.util.List;

public interface RoleService {
    RoleResponse createRole(RoleRequest request);
    List<RoleResponse> getAllRoles();
    RoleResponse getRoleById(Long id);
    RoleResponse updateRole(Long id, RoleRequest request);
    void deleteRole(Long id);
    // Gán role cho user
    UserResponse assignRolesToUser(Long userId, AssignRoleRequest request);
    // Lock / Unlock user
    UserResponse lockUser(Long userId);
    UserResponse unlockUser(Long userId);
    // Lấy danh sách user
    List<UserResponse> getAllUsers();
    UserResponse getUserById(Long userId);
}
