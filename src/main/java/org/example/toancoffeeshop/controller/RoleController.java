package org.example.toancoffeeshop.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.toancoffeeshop.dto.request.AssignPermissionRequest;
import org.example.toancoffeeshop.dto.request.AssignRoleRequest;
import org.example.toancoffeeshop.dto.request.PermissionRequest;
import org.example.toancoffeeshop.dto.request.RoleRequest;
import org.example.toancoffeeshop.dto.response.ApiResponse;
import org.example.toancoffeeshop.dto.response.PermissionResponse;
import org.example.toancoffeeshop.dto.response.RoleResponse;
import org.example.toancoffeeshop.dto.response.UserResponse;
import org.example.toancoffeeshop.service.RoleService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class RoleController {

    private final RoleService roleService;

    // ════════════════════════════════════════════════════
    //  ROLE MANAGEMENT  →  /api/roles
    // ════════════════════════════════════════════════════

    /** POST /api/roles — Tạo role mới */
    @PostMapping("/api/roles")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<RoleResponse>> createRole(
            @Valid @RequestBody RoleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo role thành công", roleService.createRole(request)));
    }

    /** GET /api/roles — Lấy danh sách tất cả roles */
    @GetMapping("/api/roles")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<List<RoleResponse>>> getAllRoles() {
        return ResponseEntity.ok(ApiResponse.success("Danh sách roles", roleService.getAllRoles()));
    }

    /** GET /api/roles/{id} — Chi tiết role */
    @GetMapping("/api/roles/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<RoleResponse>> getRoleById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Thông tin role", roleService.getRoleById(id)));
    }

    /** PUT /api/roles/{id} — Cập nhật role */
    @PutMapping("/api/roles/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<RoleResponse>> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody RoleRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật role thành công", roleService.updateRole(id, request)));
    }

    /** DELETE /api/roles/{id} — Xóa role */
    @DeleteMapping("/api/roles/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteRole(@PathVariable Long id) {
        roleService.deleteRole(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa role thành công"));
    }

    /** POST /api/roles/{id}/assign-permissions — Gán permissions cho role */
    @PostMapping("/api/roles/{id}/assign-permissions")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<RoleResponse>> assignPermissions(
            @PathVariable Long id,
            @Valid @RequestBody AssignPermissionRequest request) {
        return ResponseEntity.ok(
                ApiResponse.success("Gán permission cho role thành công",
                        roleService.assignPermissionsToRole(id, request)));
    }

    // ════════════════════════════════════════════════════
    //  PERMISSION MANAGEMENT  →  /api/permissions
    // ════════════════════════════════════════════════════

    /** POST /api/permissions — Tạo permission mới */
    @PostMapping("/api/permissions")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<PermissionResponse>> createPermission(
            @Valid @RequestBody PermissionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo permission thành công", roleService.createPermission(request)));
    }

    /** GET /api/permissions — Lấy danh sách tất cả permissions */
    @GetMapping("/api/permissions")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<List<PermissionResponse>>> getAllPermissions() {
        return ResponseEntity.ok(ApiResponse.success("Danh sách permissions", roleService.getAllPermissions()));
    }

    /** GET /api/permissions/{id} — Chi tiết permission */
    @GetMapping("/api/permissions/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<PermissionResponse>> getPermissionById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Thông tin permission", roleService.getPermissionById(id)));
    }

    /** PUT /api/permissions/{id} — Cập nhật permission */
    @PutMapping("/api/permissions/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<PermissionResponse>> updatePermission(
            @PathVariable Long id,
            @Valid @RequestBody PermissionRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật permission thành công", roleService.updatePermission(id, request)));
    }

    /** DELETE /api/permissions/{id} — Xóa permission */
    @DeleteMapping("/api/permissions/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deletePermission(@PathVariable Long id) {
        roleService.deletePermission(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa permission thành công"));
    }

    // ════════════════════════════════════════════════════
    //  USER MANAGEMENT  →  /api/users
    // ════════════════════════════════════════════════════

    /** GET /api/users — Danh sách tất cả users */
    @GetMapping("/api/users")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        return ResponseEntity.ok(ApiResponse.success("Danh sách users", roleService.getAllUsers()));
    }

    /** GET /api/users/{id} — Chi tiết user */
    @GetMapping("/api/users/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Thông tin user", roleService.getUserById(id)));
    }

    /** POST /api/users/{id}/assign-roles — Gán role cho user */
    @PostMapping("/api/users/{id}/assign-roles")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> assignRoles(
            @PathVariable Long id,
            @Valid @RequestBody AssignRoleRequest request) {
        return ResponseEntity.ok(
                ApiResponse.success("Gán role cho user thành công",
                        roleService.assignRolesToUser(id, request)));
    }

    /** PATCH /api/users/{id}/lock — Khóa tài khoản user */
    @PatchMapping("/api/users/{id}/lock")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MANAGER')")
    public ResponseEntity<ApiResponse<UserResponse>> lockUser(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Đã khóa tài khoản user", roleService.lockUser(id)));
    }

    /** PATCH /api/users/{id}/unlock — Mở khóa tài khoản user */
    @PatchMapping("/api/users/{id}/unlock")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> unlockUser(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Đã mở khóa tài khoản user", roleService.unlockUser(id)));
    }
}
