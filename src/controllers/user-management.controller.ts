import {repository} from '@loopback/repository';
import {
  post,
  param,
  get,
  put,
  del,
  requestBody,
} from '@loopback/rest';
import {UserManagementRepository, RoleRepository, PermissionRepository, RolePermissionRepository} from '../repositories';
import {authenticate} from '@loopback/authentication';
import {hash} from 'bcrypt';
import {inject} from '@loopback/core';
import {SfDataSource} from '../datasources';

@authenticate('jwt')
export class UserManagementController {
  constructor(
    @repository(UserManagementRepository)
    public userRepository: UserManagementRepository,
    @repository(RoleRepository)
    public roleRepository: RoleRepository,
    @repository(PermissionRepository)
    public permissionRepository: PermissionRepository,
    @repository(RolePermissionRepository)
    public rolePermissionRepository: RolePermissionRepository,
    @inject('datasources.sf')
    public dataSource: SfDataSource,
  ) {}

  mapUserForFrontend(user: any) {
    return {
      id: user.id?.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.isActive !== undefined ? user.isActive : user.is_active,
      createdAt: user.createdAt || user.created_at,
      updatedAt: user.updatedAt || user.updated_at,
    };
  }

  @get('/api/users')
  async find(): Promise<any> {
    try {
      const users = await this.userRepository.find({
        order: ['createdAt DESC']
      });

      return {
        success: true,
        data: users.map(u => this.mapUserForFrontend(u)),
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch users',
        error: error.message,
      };
    }
  }

  @post('/api/users')
  async create(
    @requestBody() userData: any,
  ): Promise<any> {
    try {
      const { username, email, password, role } = userData;

      if (!username || !password) {
        return {
          success: false,
          message: 'Username and password are required',
          statusCode: 400
        };
      }

      if (role) {
        const roleExists = await this.roleRepository.findOne({
          where: {name: role}
        });
        if (!roleExists) {
          return {
            success: false,
            message: `Invalid role: "${role}". Role must exist in the database.`,
            statusCode: 400
          };
        }
      }

      const existingUser = await this.userRepository.findOne({
        where: { username }
      });

      if (existingUser) {
        return {
          success: false,
          message: 'Username already exists',
          statusCode: 409
        };
      }

      const hashedPassword = await hash(password, 10);

      const newUser = await this.userRepository.create({
        username,
        email,
        password: hashedPassword,
        role: role || 'data_entry',
        isActive: true,
      });

      return {
        success: true,
        message: 'User created successfully',
        data: this.mapUserForFrontend(newUser),
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to create user',
        error: error.message
      };
    }
  }

  @put('/api/users/{id}')
  async update(
    @param.path.number('id') id: number,
    @requestBody() userData: any,
  ): Promise<any> {
    try {
      const { username, email, password, role, isActive } = userData;

      let existingUser;
      try {
        existingUser = await this.userRepository.findById(id);
      } catch (e) {
        return { success: false, message: 'User not found', statusCode: 404 };
      }

      if (role) {
        const roleExists = await this.roleRepository.findOne({
          where: {name: role}
        });
        if (!roleExists) {
          return { success: false, message: `Invalid role: "${role}"`, statusCode: 400 };
        }
      }

      if (username && username !== existingUser.username) {
        const usernameCheck = await this.userRepository.findOne({
          where: { username }
        });
        if (usernameCheck && usernameCheck.id !== id) {
          return { success: false, message: 'Username already exists', statusCode: 409 };
        }
      }

      const updateData: any = {};
      if (username) updateData.username = username;
      if (email !== undefined) updateData.email = email;
      if (password) updateData.password = await hash(password, 10);
      if (role) updateData.role = role;
      if (isActive !== undefined) updateData.isActive = isActive;

      if (Object.keys(updateData).length === 0) {
        return { success: false, message: 'No fields to update', statusCode: 400 };
      }

      await this.userRepository.updateById(id, updateData);
      const updatedUser = await this.userRepository.findById(id);

      return {
        success: true,
        message: 'User updated successfully',
        data: this.mapUserForFrontend(updatedUser),
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to update user',
        error: error.message
      };
    }
  }

  @del('/api/users/{id}')
  async deleteById(@param.path.number('id') id: number): Promise<any> {
    try {
      const existingUser = await this.userRepository.findById(id);

      if (existingUser.role && existingUser.role.toLowerCase() === 'admin') {
        const adminCountResult = await this.dataSource.execute(
          `SELECT COUNT(*) as count FROM user_management WHERE LOWER(role) = 'admin' AND is_active = true`
        );
        if (parseInt(adminCountResult[0].count) <= 1) {
          return {
            success: false,
            message: 'Cannot delete the last admin user. Please create another admin first.',
            statusCode: 400
          };
        }
      }

      await this.userRepository.updateById(id, { isActive: false });

      return {
        success: true,
        message: 'User deleted successfully',
      };
    } catch (error) {
      if (error.code === 'ENTITY_NOT_FOUND') {
        return { success: false, message: 'User not found', statusCode: 404 };
      }
      return {
        success: false,
        message: 'Failed to delete user',
        error: error.message
      };
    }
  }

  @get('/api/users/assignable')
  async findAssignable(): Promise<any> {
    try {
      // Find users whose role names are associated with 'Enquiry:assign' permission
      const query = `
        SELECT u.* 
        FROM user_management u
        JOIN roles r ON LOWER(u.role) = LOWER(r.name)
        JOIN role_permissions rp ON r.id = rp.role_id
        JOIN permissions p ON rp.permission_id = p.id
        WHERE p.module_name = 'Enquiry' 
        AND p.permission_type = 'assign'
        AND u.is_active = true
      `;
      
      const result = await this.dataSource.execute(query);

      return {
        success: true,
        data: result.map((u: any) => this.mapUserForFrontend(u)),
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch assignable users',
        error: error.message,
      };
    }
  }
}
