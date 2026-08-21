import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { Request } from 'express';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private config = loadGatewayConfig();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header');
    }

    const token = authHeader.substring(7);
    try {
      const decoded = jwt.verify(token, this.config.JWT_SECRET) as {
        sub: string;
        email: string;
        roles: string[];
        name?: string;
      };

      // Set internal context headers for downstream microservices
      request.headers['x-user-id'] = decoded.sub;
      request.headers['x-user-email'] = decoded.email;
      request.headers['x-user-roles'] = (decoded.roles || []).join(',');

      (request as any).user = decoded;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }
  }
}
