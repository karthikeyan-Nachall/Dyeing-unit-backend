import {UserService} from '@loopback/authentication';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {UserProfile, securityId} from '@loopback/security';
import {UserManagementRepository} from '../repositories';
import {UserManagement} from '../models';
import {compare, hash} from 'bcrypt';

export class CustomUserService {
  constructor(
    @repository(UserManagementRepository) public userRepository: UserManagementRepository,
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
}
