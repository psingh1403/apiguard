import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import axios from 'axios';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { Request } from 'express';

@Injectable()
export class ApiKeyAuthGuard implements CanActivate {
  private config = loadGatewayConfig();

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const apiKey = (request.headers['x-api-key'] as string) || (request.headers['x-api-key'] as string);

    if (!apiKey) {
      throw new UnauthorizedException('Missing X-API-Key header');
    }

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

      // Attach internal context headers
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
}
