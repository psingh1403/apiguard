import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { loadUserServiceConfig } from '@apiguard/shared-config';
import { UserRepository } from '../repositories/user.repository';

export interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
  name?: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private config = loadUserServiceConfig();

  constructor(private readonly userRepo: UserRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    let userId: string | null = null;
    let userEmail = '';
    let userRoles: string[] = ['user'];
    let userName: string | undefined;

    // 1. Direct Bearer token validation
    if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7).trim();

      if (!token) {
        throw new UnauthorizedException('Access token is missing from Bearer header');
      }

      try {
        const decoded = jwt.verify(token, this.config.JWT_SECRET) as jwt.JwtPayload;

        userId = decoded.sub as string;
        userEmail = decoded.email as string;
        userRoles = (decoded.roles as string[]) || ['user'];
        userName = decoded.name as string;
      } catch (err: any) {
        if (err instanceof jwt.TokenExpiredError) {
          throw new UnauthorizedException('Access token has expired. Please refresh your session.');
        }
        if (err instanceof jwt.JsonWebTokenError) {
          throw new UnauthorizedException('Invalid access token signature or payload');
        }
        throw new UnauthorizedException('Access token validation failed');
      }
    } else {
      // 2. Gateway Proxy header fallback (if trusted gateway already authenticated user)
      const gatewayUserId = request.headers['x-user-id'] as string;
      if (gatewayUserId) {
        userId = gatewayUserId;
        userEmail = (request.headers['x-user-email'] as string) || '';
        userRoles = (request.headers['x-user-roles'] as string)
          ? (request.headers['x-user-roles'] as string).split(',')
          : ['user'];
      }
    }

    if (!userId) {
      throw new UnauthorizedException(
        'Authorization required: Please provide a valid Bearer access token in the Authorization header'
      );
    }

    // 3. Check live database user record and ensure account is currently active
    const dbUser = await this.userRepo.findById(userId);
    if (!dbUser) {
      throw new UnauthorizedException('User account no longer exists');
    }

    if (dbUser.status !== 'active') {
      if (dbUser.status === 'locked' && dbUser.locked_until && new Date(dbUser.locked_until) > new Date()) {
        throw new UnauthorizedException(
          `Account is temporarily locked until ${new Date(dbUser.locked_until).toLocaleTimeString()}. Access revoked.`
        );
      }
      throw new UnauthorizedException(
        `Account status is ${dbUser.status.toUpperCase()}. Your account is not active. Access revoked.`
      );
    }

    request.user = {
      id: dbUser.id,
      email: dbUser.email,
      roles: dbUser.roles || userRoles,
      name: userName || `${dbUser.first_name} ${dbUser.last_name}`.trim(),
    };

    return true;
  }
}
