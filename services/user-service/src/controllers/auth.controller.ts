import { Controller, Post, Body, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const result = await this.authService.register(body);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const result = await this.authService.login(body.email, body.password, ipAddress);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() body: { refreshToken: string }, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const tokens = await this.authService.refreshTokens(body.refreshToken);
    return createSuccessResponse(tokens, requestId, undefined, correlationId);
  }
}
