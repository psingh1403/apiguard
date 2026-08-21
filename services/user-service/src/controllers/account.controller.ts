import {
  Controller,
  Get,
  Patch,
  Post,
  Delete,
  Param,
  Body,
  Query,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse as SwaggerResponse,
  ApiBearerAuth,
  ApiSecurity,
  ApiBody,
} from '@nestjs/swagger';
import { AccountService } from '../services/account.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../guards/jwt-auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import {
  UpdateProfileDto,
  AvatarUploadDto,
  ChangePasswordDto,
  EmailVerifyDto,
  UpdatePreferencesDto,
  UpdateNotificationPreferencesDto,
} from '../dto/account.dto';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Account & Security Center')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  // -------------------------------------------------------------
  // Profile Management
  // -------------------------------------------------------------
  @Get('users/me')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get own profile',
    description: 'Returns the currently authenticated user profile and assigned roles derived from JWT sub claim',
  })
  @SwaggerResponse({ status: 200, description: 'User profile retrieved successfully' })
  @SwaggerResponse({ status: 401, description: 'Unauthorized' })
  async getMyProfile(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const profile = await this.accountService.getProfile(user.id);
    return createSuccessResponse(profile, requestId, undefined, correlationId);
  }

  @Patch('users/me')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Update own profile',
    description: 'Update firstName, lastName, phone or avatar for the currently authenticated user. Never trusts client user_id in body',
  })
  @ApiBody({ type: UpdateProfileDto })
  @SwaggerResponse({ status: 200, description: 'Profile updated successfully' })
  @SwaggerResponse({ status: 400, description: 'Validation error' })
  @SwaggerResponse({ status: 401, description: 'Unauthorized' })
  async updateMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateProfileDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'];

    const updated = await this.accountService.updateProfile(user.id, body, ip, userAgent);
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  @Post('users/me/avatar')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Upload or update profile avatar image',
    description: 'Upload a base64 encoded photo or asset URL to update user profile avatar',
  })
  @ApiBody({ type: AvatarUploadDto })
  @SwaggerResponse({ status: 200, description: 'Avatar updated successfully' })
  async uploadAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: AvatarUploadDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'];

    const updated = await this.accountService.uploadAvatar(user.id, body.avatar, ip, userAgent);
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  @Delete('users/me/avatar')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Remove profile avatar image',
    description: 'Removes the existing custom avatar and resets to default initials',
  })
  @SwaggerResponse({ status: 200, description: 'Avatar removed successfully' })
  async removeAvatar(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'];

    const updated = await this.accountService.removeAvatar(user.id, ip, userAgent);
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  // -------------------------------------------------------------
  // Password & Security
  // -------------------------------------------------------------
  @Post('auth/change-password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Change account password',
    description: 'Verifies current password, enforces 8+ char complexity (upper, lower, number, special), hashes with bcrypt, and logs security event',
  })
  @ApiBody({ type: ChangePasswordDto })
  @SwaggerResponse({ status: 200, description: 'Password changed successfully' })
  @SwaggerResponse({ status: 400, description: 'Password strength requirement failed or confirmation mismatch' })
  @SwaggerResponse({ status: 401, description: 'Current password incorrect' })
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ChangePasswordDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'];

    await this.accountService.changePassword(user.id, body, ip, userAgent);
    return createSuccessResponse({ message: 'Password successfully changed' }, requestId, undefined, correlationId);
  }

  // -------------------------------------------------------------
  // Email Verification
  // -------------------------------------------------------------
  @Post('auth/email/resend')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Resend email verification token',
    description: 'Generates secure cryptographic verification token for the authenticated user and registers audit event',
  })
  @SwaggerResponse({ status: 200, description: 'Verification email sent' })
  async resendVerificationEmail(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'];

    const result = await this.accountService.resendVerificationEmail(user.id, ip, userAgent);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Post('auth/email/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify email address',
    description: 'Validates SHA-256 email verification token and sets email_verified = true in user_db',
  })
  @ApiBody({ type: EmailVerifyDto })
  @SwaggerResponse({ status: 200, description: 'Email verified successfully' })
  @SwaggerResponse({ status: 400, description: 'Invalid or expired verification token' })
  async verifyEmail(@Body() body: EmailVerifyDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'];

    const result = await this.accountService.verifyEmail(body.token, ip, userAgent);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  // -------------------------------------------------------------
  // Active Sessions & Revocation
  // -------------------------------------------------------------
  @Get('auth/sessions')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'List active sessions',
    description: 'Lists all unrevoked, non-expired sessions for the authenticated user with device, IP, and activity timestamps',
  })
  @SwaggerResponse({ status: 200, description: 'List of active user sessions' })
  async getSessions(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const sessions = await this.accountService.getSessions(user.id);
    return createSuccessResponse(sessions, requestId, undefined, correlationId);
  }

  @Delete('auth/sessions/:sessionId')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Revoke individual session',
    description: 'Instantly invalidates a specific session refresh token',
  })
  @SwaggerResponse({ status: 200, description: 'Session revoked successfully' })
  @SwaggerResponse({ status: 404, description: 'Session not found or already revoked' })
  async revokeSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('sessionId') sessionId: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'];

    const result = await this.accountService.revokeSession(user.id, sessionId, ip, userAgent);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Post('auth/sessions/revoke-all')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sign out of all other sessions',
    description: 'Revokes all active sessions for the user across all other devices while preserving the current session',
  })
  @SwaggerResponse({ status: 200, description: 'All other sessions revoked' })
  async revokeAllOtherSessions(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'];

    const result = await this.accountService.revokeAllOtherSessions(user.id, undefined, ip, userAgent);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  // -------------------------------------------------------------
  // Activity & Login History
  // -------------------------------------------------------------
  @Get('users/me/activity')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get account activity timeline',
    description: 'Returns chronological security events (logins, password changes, session revocations, profile edits)',
  })
  @SwaggerResponse({ status: 200, description: 'List of account activity events' })
  async getActivity(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit') limit = '50',
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const activity = await this.accountService.getActivityTimeline(user.id, parseInt(limit, 10));
    return createSuccessResponse(activity, requestId, undefined, correlationId);
  }

  @Get('users/me/login-attempts')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get recent login history',
    description: 'Returns recent successful and failed login attempts with IP and timestamp',
  })
  @SwaggerResponse({ status: 200, description: 'List of login attempts' })
  async getLoginAttempts(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit') limit = '50',
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const attempts = await this.accountService.getLoginAttempts(user.id, parseInt(limit, 10));
    return createSuccessResponse(attempts, requestId, undefined, correlationId);
  }

  // -------------------------------------------------------------
  // User Preferences
  // -------------------------------------------------------------
  @Get('users/me/preferences')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get user preferences',
    description: 'Returns theme, timezone, and language preferences',
  })
  @SwaggerResponse({ status: 200, description: 'User preferences' })
  async getPreferences(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const prefs = await this.accountService.getPreferences(user.id);
    return createSuccessResponse(prefs, requestId, undefined, correlationId);
  }

  @Patch('users/me/preferences')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Update user preferences',
    description: 'Updates theme, timezone, or language in user_db',
  })
  @ApiBody({ type: UpdatePreferencesDto })
  @SwaggerResponse({ status: 200, description: 'Updated preferences' })
  async updatePreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdatePreferencesDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const updated = await this.accountService.updatePreferences(user.id, body);
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  // -------------------------------------------------------------
  // Notification Preferences
  // -------------------------------------------------------------
  @Get('users/me/notifications')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Get notification preferences',
    description: 'Returns security and platform notification toggles',
  })
  @SwaggerResponse({ status: 200, description: 'Notification preferences' })
  async getNotificationPreferences(@CurrentUser() user: AuthenticatedUser, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const prefs = await this.accountService.getNotificationPreferences(user.id);
    return createSuccessResponse(prefs, requestId, undefined, correlationId);
  }

  @Patch('users/me/notifications')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'Update notification preferences',
    description: 'Updates security and platform notification toggles in user_db',
  })
  @ApiBody({ type: UpdateNotificationPreferencesDto })
  @SwaggerResponse({ status: 200, description: 'Updated notification preferences' })
  async updateNotificationPreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateNotificationPreferencesDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const updated = await this.accountService.updateNotificationPreferences(user.id, body);
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }
}
