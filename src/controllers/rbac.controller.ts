import {repository} from '@loopback/repository';
import {
  post,
  param,
  get,
  put,
  del,
  requestBody,
} from '@loopback/rest';
import {RoleRepository, PermissionRepository, RolePermissionRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';
import {inject} from '@loopback/core';
import {SfDataSource} from '../datasources';

@authenticate('jwt')
export class RbacController {
  constructor(
    @repository(RoleRepository)
    public roleRepository: RoleRepository,
    @repository(PermissionRepository)
    public permissionRepository: PermissionRepository,
    @repository(RolePermissionRepository)
    public rolePermissionRepository: RolePermissionRepository,
    @inject('datasources.sf')
    public dataSource: SfDataSource,
  ) {}

  // ─── 1. Create Role ────────────────────────────────────────
  @post('/api/roles')
  async createRole(
    @requestBody() body: {name: string; description?: string},
  ): Promise<any> {
    try {
      const {name, description} = body;

      if (!name || !name.trim()) {
        return {
          success: false,
          message: 'Role name is required',
          statusCode: 400,
        };
      }

      // Check for duplicate role name
      const existing = await this.roleRepository.findOne({
        where: {name: name.trim()},
      });
      if (existing) {
        return {
          success: false,
          message: `Role "${name}" already exists`,
          statusCode: 409,
        };
      }

      const role = await this.roleRepository.create({
        name: name.trim(),
        description: description || '',
      });

      return {
        success: true,
        message: 'Role created successfully',
        data: role,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to create role',
        error: error.message,
      };
    }
  }

  // ─── 2. Get All Roles ──────────────────────────────────────
  @get('/api/roles')
  async getAllRoles(): Promise<any> {
    try {
      const roles = await this.roleRepository.find({
        order: ['createdAt ASC'],
      });

      return {
        success: true,
        data: roles,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch roles',
        error: error.message,
      };
    }
  }

  // ─── 3. Get Role Permissions (module-wise grouped) ─────────
  @get('/api/roles/{id}/permissions')
  async getRolePermissions(
    @param.path.number('id') id: number,
  ): Promise<any> {
    try {
      // Auto-seed if missing
      await this.ensureRequiredPermissions();
      
      // Verify role exists
      let role;
      try {
        role = await this.roleRepository.findById(id);
      } catch (e) {
        return {success: false, message: 'Role not found', statusCode: 404};
      }

      // Get all permissions and the ones assigned to this role
      const allPermissions = await this.permissionRepository.find({
        order: ['moduleName ASC', 'permissionType ASC'],
      });

      const assignedPermissions = await this.rolePermissionRepository.find({
        where: {roleId: id},
      });

      const assignedPermissionIds = new Set(
        assignedPermissions.map(rp => rp.permissionId),
      );

      // Group by module
      const moduleMap: Record<string, Record<string, boolean>> = {};

      for (const perm of allPermissions) {
        if (!moduleMap[perm.moduleName]) {
          moduleMap[perm.moduleName] = {};
        }
        moduleMap[perm.moduleName][perm.permissionType] =
          assignedPermissionIds.has(perm.id!);
      }

      const modules = Object.entries(moduleMap).map(([moduleName, permissions]) => ({
        module: moduleName,
        permissions,
      }));

      return {
        success: true,
        data: {
          role: role.name,
          roleId: role.id,
          description: role.description,
          modules,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch role permissions',
        error: error.message,
      };
    }
  }

  // ─── 4. Update Role Permissions (toggle-based) ─────────────
  @put('/api/roles/{id}/permissions')
  async updateRolePermissions(
    @param.path.number('id') id: number,
    @requestBody()
    body: {
      modules: Array<{
        module: string;
        permissions: Record<string, boolean>;
      }>;
    },
  ): Promise<any> {
    try {
      // Verify role exists
      let role;
      try {
        role = await this.roleRepository.findById(id);
      } catch (e) {
        return {success: false, message: 'Role not found', statusCode: 404};
      }

      const {modules} = body;
      if (!modules || !Array.isArray(modules)) {
        return {
          success: false,
          message: 'Invalid request body. "modules" array is required.',
          statusCode: 400,
        };
      }

      // Process each module's permissions inside a transaction
      await this.dataSource.execute('BEGIN');

      try {
        for (const mod of modules) {
          const {module: moduleName, permissions} = mod;

          if (!moduleName || !permissions) continue;

          for (const [permType, enabled] of Object.entries(permissions)) {
            // Find the permission record
            const perm = await this.permissionRepository.findOne({
              where: {moduleName, permissionType: permType},
            });

            if (!perm) continue; // Skip unknown permissions

            if (enabled) {
              // Toggle ON → ensure permission exists (upsert)
              const existing = await this.rolePermissionRepository.findOne({
                where: {roleId: id, permissionId: perm.id},
              });
              if (!existing) {
                await this.rolePermissionRepository.create({
                  roleId: id,
                  permissionId: perm.id!,
                });
              }
            } else {
              // Toggle OFF → remove permission
              await this.rolePermissionRepository.deleteAll({
                roleId: id,
                permissionId: perm.id,
              });
            }
          }
        }

        await this.dataSource.execute('COMMIT');
      } catch (txError) {
        await this.dataSource.execute('ROLLBACK');
        throw txError;
      }

      // Return updated permissions
      return this.getRolePermissions(id);
    } catch (error) {
      return {
        success: false,
        message: 'Failed to update role permissions',
        error: error.message,
      };
    }
  }

  // ─── 5. Update Role Details ────────────────────────────────
  @put('/api/roles/{id}')
  async updateRole(
    @param.path.number('id') id: number,
    @requestBody() body: {name?: string; description?: string},
  ): Promise<any> {
    try {
      let role;
      try {
        role = await this.roleRepository.findById(id);
      } catch (e) {
        return {success: false, message: 'Role not found', statusCode: 404};
      }

      const updateData: any = {};
      if (body.name !== undefined) {
        const trimmedName = body.name.trim();
        if (!trimmedName) {
          return {
            success: false,
            message: 'Role name cannot be empty',
            statusCode: 400,
          };
        }
        // Check for duplicate name (excluding current role)
        const existing = await this.roleRepository.findOne({
          where: {name: trimmedName},
        });
        if (existing && existing.id !== id) {
          return {
            success: false,
            message: `Role "${trimmedName}" already exists`,
            statusCode: 409,
          };
        }
        updateData.name = trimmedName;
      }
      if (body.description !== undefined) {
        updateData.description = body.description;
      }

      if (Object.keys(updateData).length === 0) {
        return {
          success: false,
          message: 'No fields to update',
          statusCode: 400,
        };
      }

      await this.roleRepository.updateById(id, updateData);
      const updatedRole = await this.roleRepository.findById(id);

      return {
        success: true,
        message: 'Role updated successfully',
        data: updatedRole,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to update role',
        error: error.message,
      };
    }
  }

  // ─── 6. Delete Role ────────────────────────────────────────
  @del('/api/roles/{id}')
  async deleteRole(
    @param.path.number('id') id: number,
  ): Promise<any> {
    try {
      let role;
      try {
        role = await this.roleRepository.findById(id);
      } catch (e) {
        return {success: false, message: 'Role not found', statusCode: 404};
      }

      // Prevent deleting the Admin role
      if (role.name === 'Admin') {
        return {
          success: false,
          message: 'Cannot delete the default Admin role',
          statusCode: 400,
        };
      }

      // CASCADE will handle role_permissions cleanup
      await this.roleRepository.deleteById(id);

      return {
        success: true,
        message: `Role "${role.name}" deleted successfully`,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to delete role',
        error: error.message,
      };
    }
  }

  // ─── Helper: Get All Available Modules ─────────────────────
  @get('/api/permissions/modules')
  async getModules(): Promise<any> {
    try {
      // Auto-seed if missing
      await this.ensureRequiredPermissions();

      const result = await this.dataSource.execute(
        `SELECT DISTINCT module_name FROM permissions ORDER BY module_name ASC`,
      );

      return {
        success: true,
        data: result.map((r: any) => r.module_name),
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch modules',
        error: error.message,
      };
    }
  }

  // ─── Helper: Ensure Required Permissions Exist ──────────────
  private async ensureRequiredPermissions() {
    try {
      const perms = ['read', 'create', 'update', 'delete'];
      const moduleName = 'User';
      
      for (const p of perms) {
        const existing = await this.permissionRepository.findOne({
          where: {moduleName, permissionType: p}
        });
        
        if (!existing) {
          const created = await this.permissionRepository.create({
            moduleName,
            permissionType: p,
            description: `${p.charAt(0).toUpperCase() + p.slice(1)} access for User Management`
          });
          
          // Grant to Admin role by default (case-insensitive check)
          const roles = await this.roleRepository.find();
          const adminRole = roles.find(r => r.name.toLowerCase() === 'admin');
          
          if (adminRole) {
            await this.rolePermissionRepository.create({
              roleId: adminRole.id!,
              permissionId: created.id!
            });
          }
        }
      }
    } catch (e) {
      console.error('Failed to auto-seed permissions:', e);
    }
  }
}
