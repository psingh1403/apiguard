import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { loadUserServiceConfig } from '@apiguard/shared-config';

export interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
  name?: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private config = loadUserServiceConfig();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    // 1. Direct Bearer token validation
    if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7).trim();

      if (!token) {
        throw new UnauthorizedException('Access token is missing from Bearer header');
      }

      try {
        const decoded = jwt.verify(token, this.config.JWT_SECRET) as jwt.JwtPayload;

        request.user = {
          id: decoded.sub as string,
          email: decoded.email as string,
          roles: (decoded.roles as string[]) || ['user'],
          name: decoded.name as string,
        };

        return true;
      } catch (err: any) {
        if (err instanceof jwt.TokenExpiredError) {
          throw new UnauthorizedException('Access token has expired. Please refresh your session.');
        }
        if (err instanceof jwt.JsonWebTokenError) {
          throw new UnauthorizedException('Invalid access token signature or payload');
        }
        throw new UnauthorizedException('Access token validation failed');
      }
    }

    // 2. Gateway Proxy header fallback (if trusted gateway already authenticated user)
    const gatewayUserId = request.headers['x-user-id'] as string;
    if (gatewayUserId) {
      const gatewayRoles = (request.headers['x-user-roles'] as string)
        ? (request.headers['x-user-roles'] as string).split(',')
        : ['user'];

      request.user = {
        id: gatewayUserId,
        email: (request.headers['x-user-email'] as string) || '',
        roles: gatewayRoles,
      };

      return true;
    }

    // 3. No token and no gateway identity
    throw new UnauthorizedException(
      'Authorization required: Please provide a valid Bearer access token in the Authorization header'
    );
  }
}
