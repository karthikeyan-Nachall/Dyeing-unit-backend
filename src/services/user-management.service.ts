import {UserService} from '@loopback/authentication';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {UserProfile, securityId} from '@loopback/security';
import {UserManagementRepository, RoleRepository, PermissionRepository, RolePermissionRepository} from '../repositories';
import {UserManagement} from '../models';
import {compare, hash} from 'bcrypt';

export class CustomUserService {
  constructor(
    @repository(UserManagementRepository) public userRepository: UserManagementRepository,
    @repository(RoleRepository) public roleRepository: RoleRepository,
    @repository(PermissionRepository) public permissionRepository: PermissionRepository,
    @repository(RolePermissionRepository) public rolePermissionRepository: RolePermissionRepository,
  ) {}

  async verifyCredentials(credentials: any): Promise<UserManagement> {
    const {username, password} = credentials;
    const invalidCredentialsError = 'Invalid username or password.';

    if (!username || !password) {
      throw new HttpErrors.Unauthorized('Username and password are required.');
    }
    
    const foundUser = await this.userRepository.findOne({
      where: {username: username, isActive: true},
    });

    if (!foundUser) {
      throw new HttpErrors.Unauthorized(invalidCredentialsError);
    }

    let passwordMatched = false;
    // For backward compatibility from legacy entries.js which allowed plain text initially
    if (foundUser.password?.startsWith('$2b$')) {
      passwordMatched = await compare(password, foundUser.password);
    } else {
      passwordMatched = password === foundUser.password;
      if (passwordMatched) {
        const hashedPassword = await hash(password, 10);
        await this.userRepository.updateById(foundUser.id, {password: hashedPassword});
      }
    }

    if (!passwordMatched) {
      throw new HttpErrors.Unauthorized(invalidCredentialsError);
    }
    
    return foundUser;
  }

  convertToUserProfile(user: UserManagement): UserProfile {
    return {
      [securityId]: user.id?.toString() || '',
      id: user.id,
      name: user.username,
      email: user.email,
      role: user.role,
    };
  }

  async getRolePermissions(roleName: string): Promise<Record<string, Record<string, boolean>>> {
    // 1. Find the role
    const role = await this.roleRepository.findOne({where: {name: roleName}});
    if (!role) return {};

    // 2. Get permissions assigned to this role
    const rolePermissions = await this.rolePermissionRepository.find({
      where: {roleId: role.id},
    });
    const assignedPermissionIds = new Set(rolePermissions.map(rp => rp.permissionId));

    // 3. Get all available permissions to build the full map
    const allPermissions = await this.permissionRepository.find();

    // 4. Group by module
    const permissionsMap: Record<string, Record<string, boolean>> = {};
    for (const perm of allPermissions) {
      if (!permissionsMap[perm.moduleName]) {
        permissionsMap[perm.moduleName] = {};
      }
      permissionsMap[perm.moduleName][perm.permissionType] = assignedPermissionIds.has(perm.id!);
    }

    return permissionsMap;
  }
}
