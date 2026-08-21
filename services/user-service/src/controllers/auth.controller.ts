import { Controller, Post, Get, Body, Req, HttpCode, HttpStatus, BadRequestException, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../guards/jwt-auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { LoginDto, RegisterDto, RefreshTokenDto } from '../dto/auth.dto';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Authentication')
@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService
  ) {}

  @Post('register')
  @ApiOperation({
    summary: 'Register a new user',
    description: 'Creates a new user record in user_db, hashes password with bcrypt (10 rounds), and publishes UserCreatedEvent to RabbitMQ',
  })
  @ApiBody({ type: RegisterDto })
  @SwaggerResponse({ status: 201, description: 'User successfully created with JWT access and refresh tokens' })
  @SwaggerResponse({ status: 400, description: 'Validation failure: missing required registration fields' })
  @SwaggerResponse({ status: 409, description: 'Email address is already registered' })
  async register(@Body() body: RegisterDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;

    if (!body || !body.email || !body.password || !body.firstName || !body.lastName) {
      throw new BadRequestException('Email, password, firstName, and lastName are required fields');
    }

    const result = await this.authService.register(body);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'User login',
    description: 'Authenticates user credentials against bcrypt hash, records login attempt in user_db, and issues JWT access token + secure refresh token',
  })
  @ApiBody({ type: LoginDto })
  @SwaggerResponse({ status: 200, description: 'Login successful: returns User profile and AuthTokens' })
  @SwaggerResponse({ status: 400, description: 'Missing email or password in request body' })
  @SwaggerResponse({ status: 401, description: 'Invalid email or password / Account suspended' })
  async login(@Body() body: LoginDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;

    if (!body || !body.email || !body.password) {
      throw new BadRequestException('Email and password are required in the request body');
    }

    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const result = await this.authService.login(body.email, body.password, ipAddress);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Refresh authentication tokens',
    description: 'Exchange valid SHA-256 hashed refresh token for a fresh JWT access token with token rotation',
  })
  @ApiBody({ type: RefreshTokenDto })
  @SwaggerResponse({ status: 200, description: 'Tokens successfully refreshed' })
  @SwaggerResponse({ status: 400, description: 'Missing refreshToken in request body' })
  @SwaggerResponse({ status: 401, description: 'Refresh token invalid, revoked, or expired' })
  async refresh(@Body() body: RefreshTokenDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;

    if (!body || !body.refreshToken) {
      throw new BadRequestException('refreshToken is required in the request body');
    }

    const tokens = await this.authService.refreshTokens(body.refreshToken);
    return createSuccessResponse(tokens, requestId, undefined, correlationId);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'User sign out',
    description: 'Revokes the supplied refresh token in user_db and clears active user session',
  })
  @SwaggerResponse({ status: 200, description: 'User signed out successfully' })
  async logout(@Body() body: { refreshToken?: string }, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;

    const result = await this.authService.logout(body?.refreshToken);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary: 'Get current authenticated user profile',
    description: 'Validates accessToken Bearer token and returns authenticated user profile',
  })
  @SwaggerResponse({ status: 200, description: 'Authenticated user profile' })
  @SwaggerResponse({ status: 401, description: 'Unauthorized: Missing, invalid, or expired accessToken' })
  async getMe(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;

    const profile = await this.userService.getUserById(user.id);
    return createSuccessResponse(profile, requestId, undefined, correlationId);
  }
}
