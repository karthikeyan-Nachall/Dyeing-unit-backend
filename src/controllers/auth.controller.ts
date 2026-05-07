import {inject} from '@loopback/core';
import {
  post,
  requestBody,
  HttpErrors,
  get,
  patch,
} from '@loopback/rest';
import {
  TokenServiceBindings,
  UserServiceBindings,
} from '@loopback/authentication-jwt';
import { TokenService } from '@loopback/authentication';
import {authenticate, AuthenticationBindings} from '@loopback/authentication';
import {UserProfile, securityId} from '@loopback/security';
import {CustomUserService} from '../services';

export class AuthController {
  constructor(
    @inject(TokenServiceBindings.TOKEN_SERVICE)
    public jwtService: TokenService,
    @inject(UserServiceBindings.USER_SERVICE)
    public userService: CustomUserService,
  ) {}

  @post('/api/auth/login', {
    responses: {
      '200': {
        description: 'Token',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                success: {type: 'boolean'},
                data: {
                  type: 'object',
                  properties: {
                    user: {type: 'object'},
                    token: {type: 'string'},
                  },
                },
              },
            },
          },
        },
      },
    },
  })
  async login(
    @requestBody() credentials: any,
  ): Promise<any> {
    const user = await this.userService.verifyCredentials(credentials);
    const userProfile = this.userService.convertToUserProfile(user);
    const token = await this.jwtService.generateToken(userProfile);

    const permissions = await this.userService.getRolePermissions(user.role || '');

    return {
      success: true,
      data: {
        user: {
          id: user.id?.toString(),
          username: user.username,
          email: user.email,
          role: user.role,
          permissions,
          createdAt: user.createdAt,
        },
        token,
      },
    };
  }

  @authenticate('jwt')
  @get('/api/auth/me', {
    responses: {
      '200': {
        description: 'The current user',
        content: {
          'application/json': {
            schema: {
              type: 'object',
            },
          },
        },
      },
    },
  })
  async getCurrentUser(
    @inject(AuthenticationBindings.CURRENT_USER)
    currentUserProfile: UserProfile,
  ): Promise<any> {
    const userId = currentUserProfile[securityId];
    const user = await this.userService.userRepository.findById(Number(userId));
    if (!user) {
      throw new HttpErrors.NotFound('User not found');
    }
    const permissions = await this.userService.getRolePermissions(user.role || '');

    return {
      success: true,
      data: {
        id: user.id?.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
        permissions,
        createdAt: user.createdAt,
      },
    };
  }
}
