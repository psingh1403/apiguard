import { Controller, Get, Patch, Delete, Param, Body, Query, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { UserService } from '../services/user.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Users Management')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@UseGuards(JwtAuthGuard)
@Controller('api/v1/users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({
    summary: 'List users',
    description: 'Retrieve paginated list of users from user_db (Requires valid Bearer accessToken)',
  })
  @SwaggerResponse({ status: 200, description: 'List of users' })
  @SwaggerResponse({ status: 401, description: 'Unauthorized: Missing, invalid, or expired accessToken' })
  async getUsers(
    @Query('limit') limit = '50',
    @Query('offset') offset = '0',
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const users = await this.userService.getAllUsers(parseInt(limit, 10), parseInt(offset, 10));
    return createSuccessResponse(users, requestId, undefined, correlationId);
  }

  @Get('me')
  @ApiOperation({
    summary: 'Get own user profile',
    description: 'Retrieve authenticated user profile based on JWT sub claim',
  })
  @SwaggerResponse({ status: 200, description: 'Own user profile' })
  async getMeProfile(@CurrentUser() user: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const profile = await this.userService.getUserById(user?.id || (req as any).user?.id);
    return createSuccessResponse(profile, requestId, undefined, correlationId);
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update own user profile',
    description: 'Update firstName, lastName, phone for authenticated user',
  })
  @SwaggerResponse({ status: 200, description: 'Updated own user profile' })
  async updateMeProfile(@CurrentUser() user: any, @Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const userId = user?.id || (req as any).user?.id;
    const updated = await this.userService.updateUser(userId, {
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone,
    });
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get user by ID',
    description: 'Retrieve single user profile and roles (Requires valid Bearer accessToken)',
  })
  @SwaggerResponse({ status: 200, description: 'User profile' })
  @SwaggerResponse({ status: 401, description: 'Unauthorized: Missing, invalid, or expired accessToken' })
  @SwaggerResponse({ status: 404, description: 'User not found' })
  async getUserById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const user = await this.userService.getUserById(id);
    return createSuccessResponse(user, requestId, undefined, correlationId);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update user profile',
    description: 'Update profile details or status of a user (Requires valid Bearer accessToken)',
  })
  @SwaggerResponse({ status: 200, description: 'Updated user profile' })
  @SwaggerResponse({ status: 401, description: 'Unauthorized: Missing, invalid, or expired accessToken' })
  async updateUser(
    @Param('id') id: string,
    @Body() body: any,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const updated = await this.userService.updateUser(id, body);
    return createSuccessResponse(updated, requestId, undefined, correlationId);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Deactivate user',
    description: 'Soft deactivate a user account (Requires valid Bearer accessToken)',
  })
  @SwaggerResponse({ status: 200, description: 'Deactivation status' })
  @SwaggerResponse({ status: 401, description: 'Unauthorized: Missing, invalid, or expired accessToken' })
  async deleteUser(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const deactivated = await this.userService.deactivateUser(id);
    return createSuccessResponse(deactivated, requestId, undefined, correlationId);
  }
}
