import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import axios from 'axios';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { Request } from 'express';

@Injectable()
export class UnifiedAuthGuard implements CanActivate {
  private config = loadGatewayConfig();

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // 1. Sanitize untrusted client headers before authentication
    delete request.headers['x-user-id'];
    delete request.headers['x-user-email'];
    delete request.headers['x-user-roles'];
    delete request.headers['x-api-key-id'];
    delete request.headers['x-scopes'];
    delete request.headers['x-auth-type'];

    const authHeader = request.headers.authorization;
    const apiKey = request.headers['x-api-key'] as string;

    // Case A: JWT Bearer Token
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      try {
        const decoded = jwt.verify(token, this.config.JWT_SECRET) as {
          sub: string;
          email: string;
          roles: string[];
          name?: string;
        };

        request.headers['x-user-id'] = decoded.sub;
        request.headers['x-user-email'] = decoded.email;
        request.headers['x-user-roles'] = (decoded.roles || []).join(',');
        request.headers['x-auth-type'] = 'jwt';

        (request as any).user = decoded;
        (request as any).authType = 'jwt';
        return true;
      } catch {
        throw new UnauthorizedException('Invalid or expired JWT token');
      }
    }

    // Case B: API Key Header
    if (apiKey) {
      try {
        const response = await axios.post(
          `${this.config.API_MANAGEMENT_SERVICE_URL}/api/v1/api-keys/validate`,
          { rawKey: apiKey },
          { timeout: 3000 }
        );

        const validation = response.data?.data;
        if (!validation?.valid || !validation?.apiKey) {
          throw new UnauthorizedException(validation?.error || 'Invalid or revoked API Key');
        }

        const { apiKey: key } = validation;

        request.headers['x-api-key-id'] = key.id;
        request.headers['x-scopes'] = (key.scopes || []).join(',');
        request.headers['x-auth-type'] = 'api-key';
        if (key.userId) {
          request.headers['x-user-id'] = key.userId;
        }

        (request as any).apiKey = key;
        (request as any).authType = 'api-key';
        return true;
      } catch (err: any) {
        if (err instanceof UnauthorizedException) throw err;
        throw new UnauthorizedException('Failed to validate API Key');
      }
    }

    throw new UnauthorizedException('Authentication required: Provide Bearer token or X-API-Key');
  }
}
