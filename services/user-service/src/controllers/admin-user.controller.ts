import {
  Controller,
  Get,
  Post,
  Patch,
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
import { AdminUserService } from '../services/admin-user.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../guards/jwt-auth.guard';
import { RbacGuard } from '../guards/rbac.guard';
import { Roles } from '../decorators/roles.decorator';
import { CurrentUser } from '../decorators/current-user.decorator';
import {
  AdminUserQueryDto,
  AdminCreateUserDto,
  AdminUpdateUserDto,
  AdminUpdateStatusDto,
  AdminUpdateRoleDto,
  AdminApproveDto,
  AdminRejectDto,
  AdminResetPasswordDto,
} from '../dto/admin-user.dto';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Admin User Management')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@UseGuards(JwtAuthGuard, RbacGuard)
@Roles('admin', 'operator')
@Controller('api/v1/admin/users')
export class AdminUserController {
  constructor(private readonly adminUserService: AdminUserService) {}

  @Get()
  @ApiOperation({
    summary: 'List users with filtering, sorting, and pagination',
    description: 'Returns paginated users with role and status filtering, searching by name or email',
  })
  @SwaggerResponse({ status: 200, description: 'Paginated user list' })
  @SwaggerResponse({ status: 403, description: 'Forbidden: Requires admin or operator role' })
  async getUsers(@Query() query: AdminUserQueryDto, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const result = await this.adminUserService.getUsers(query);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Get('stats')
  @ApiOperation({
    summary: 'Get platform user statistics',
    description: 'Returns aggregate count of total, active, pending, locked, and suspended users with role distribution',
  })
  @SwaggerResponse({ status: 200, description: 'User statistics' })
  async getUserStats(@Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const stats = await this.adminUserService.getUserStats();
    return createSuccessResponse(stats, requestId, undefined, correlationId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get user details by ID',
    description: 'Returns comprehensive user profile, assigned roles, active session counts, recent login attempts, and activity history',
  })
  @SwaggerResponse({ status: 200, description: 'User details' })
  @SwaggerResponse({ status: 404, description: 'User not found' })
  async getUserById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const detail = await this.adminUserService.getUserById(id);
    return createSuccessResponse(detail, requestId, undefined, correlationId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a user directly as an administrator',
    description: 'Creates a new user record with pre-configured role, verified status, and temporary password',
  })
  @ApiBody({ type: AdminCreateUserDto })
  @SwaggerResponse({ status: 201, description: 'User successfully created' })
  @SwaggerResponse({ status: 400, description: 'Validation error' })
  @SwaggerResponse({ status: 409, description: 'Email already registered' })
  async createUser(
    @CurrentUser() admin: AuthenticatedUser,
    @Body() body: AdminCreateUserDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = (req.headers['user-agent'] as string) || 'APIGuard Admin Console';

    const created = await this.adminUserService.createUser(body, admin.id, ipAddress, userAgent);
    return createSuccessResponse(created, requestId, undefined, correlationId);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update user profile details',
    description: 'Update first name, last name, phone, or avatar of a user account',
  })
  @ApiBody({ type: AdminUpdateUserDto })
  @SwaggerResponse({ status: 200, description: 'User profile updated' })
  @SwaggerResponse({ status: 404, description: 'User not found' })
  async updateUser(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: AdminUpdateUserDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = (req.headers['user-agent'] as string) || 'APIGuard Admin Console';

    const updated = await this.adminUserService.updateUser(id, body, admin.id, ipAddress, userAgent);
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Change account lifecycle status',
    description: 'Transition user account status (active, suspended, inactive, locked, pending) and revoke sessions if deactivated',
  })
  @ApiBody({ type: AdminUpdateStatusDto })
  @SwaggerResponse({ status: 200, description: 'Account status updated' })
  async updateStatus(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: AdminUpdateStatusDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = (req.headers['user-agent'] as string) || 'APIGuard Admin Console';

    const updated = await this.adminUserService.updateStatus(
      id,
      body.status,
      body.reason,
      admin.id,
      ipAddress,
      userAgent
    );
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  @Patch(':id/role')
  @Roles('admin') // Only super administrators can assign/modify roles
  @ApiOperation({
    summary: 'Assign or update platform roles',
    description: 'Update the list of assigned RBAC roles for a user account (Admin only)',
  })
  @ApiBody({ type: AdminUpdateRoleDto })
  @SwaggerResponse({ status: 200, description: 'Roles updated successfully' })
  async updateRoles(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: AdminUpdateRoleDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = (req.headers['user-agent'] as string) || 'APIGuard Admin Console';

    const updated = await this.adminUserService.updateRoles(
      id,
      body.roles,
      body.reason,
      admin.id,
      ipAddress,
      userAgent
    );
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Approve pending access request',
    description: 'Approves a newly registered user in pending state, assigns approved role, and activates the account',
  })
  @ApiBody({ type: AdminApproveDto })
  @SwaggerResponse({ status: 200, description: 'User access request approved and account activated' })
  async approveUser(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: AdminApproveDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = (req.headers['user-agent'] as string) || 'APIGuard Admin Console';

    const approved = await this.adminUserService.approveUser(
      id,
      body.assignedRole,
      body.reason,
      admin.id,
      ipAddress,
      userAgent
    );
    return createSuccessResponse(approved, requestId, undefined, correlationId);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reject pending access request',
    description: 'Rejects a pending registration request, setting user status to inactive',
  })
  @ApiBody({ type: AdminRejectDto })
  @SwaggerResponse({ status: 200, description: 'User access request rejected' })
  async rejectUser(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: AdminRejectDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = (req.headers['user-agent'] as string) || 'APIGuard Admin Console';

    const rejected = await this.adminUserService.rejectUser(
      id,
      body.reason,
      admin.id,
      ipAddress,
      userAgent
    );
    return createSuccessResponse(rejected, requestId, undefined, correlationId);
  }

  @Post(':id/unlock')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Unlock a locked user account',
    description: 'Manually clears brute-force account lockout timestamp and restores active account status',
  })
  @SwaggerResponse({ status: 200, description: 'Account successfully unlocked' })
  async unlockUser(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = (req.headers['user-agent'] as string) || 'APIGuard Admin Console';

    const unlocked = await this.adminUserService.unlockUser(id, admin.id, ipAddress, userAgent);
    return createSuccessResponse(unlocked, requestId, undefined, correlationId);
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.OK)
  @Roles('admin')
  @ApiOperation({
    summary: 'Admin password reset',
    description: 'Directly resets a user password and invalidates all active sessions across devices (Admin only)',
  })
  @ApiBody({ type: AdminResetPasswordDto })
  @SwaggerResponse({ status: 200, description: 'Password reset and sessions revoked' })
  async resetPassword(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: AdminResetPasswordDto,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = (req.headers['user-agent'] as string) || 'APIGuard Admin Console';

    const result = await this.adminUserService.resetPassword(
      id,
      body.newPassword,
      admin.id,
      ipAddress,
      userAgent
    );
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Get(':id/sessions')
  @ApiOperation({
    summary: 'View user active sessions',
    description: 'Inspect active device sessions and refresh tokens for a specific user',
  })
  @SwaggerResponse({ status: 200, description: 'List of active user sessions' })
  async getUserSessions(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const sessions = await this.adminUserService.getUserSessions(id);
    return createSuccessResponse(sessions, requestId, undefined, correlationId);
  }

  @Delete(':id/sessions/:sessionId')
  @ApiOperation({
    summary: 'Revoke user session',
    description: 'Admin forcibly terminates a specific session token for a user',
  })
  @SwaggerResponse({ status: 200, description: 'Session revoked' })
  async revokeUserSession(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Param('sessionId') sessionId: string,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = (req.headers['user-agent'] as string) || 'APIGuard Admin Console';

    const result = await this.adminUserService.revokeUserSession(
      id,
      sessionId,
      admin.id,
      ipAddress,
      userAgent
    );
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Get(':id/activity')
  @ApiOperation({
    summary: 'View user security audit activity',
    description: 'Chronological timeline of security operations and events for a user',
  })
  @SwaggerResponse({ status: 200, description: 'List of user activity logs' })
  async getUserActivity(
    @Param('id') id: string,
    @Query('limit') limit = '50',
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const activity = await this.adminUserService.getUserActivity(id, parseInt(limit, 10));
    return createSuccessResponse(activity, requestId, undefined, correlationId);
  }

  @Get(':id/login-attempts')
  @ApiOperation({
    summary: 'View user login attempts history',
    description: 'Recent successful and failed login attempts for a user with IP and timestamps',
  })
  @SwaggerResponse({ status: 200, description: 'List of login attempts' })
  async getUserLoginAttempts(
    @Param('id') id: string,
    @Query('limit') limit = '50',
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const attempts = await this.adminUserService.getUserLoginAttempts(id, parseInt(limit, 10));
    return createSuccessResponse(attempts, requestId, undefined, correlationId);
  }
}
