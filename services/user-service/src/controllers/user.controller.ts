import { Controller, Get, Patch, Delete, Param, Body, Query, Req } from '@nestjs/common';
import { UserService } from '../services/user.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@Controller('api/v1/users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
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

  @Get(':id')
  async getUserById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const user = await this.userService.getUserById(id);
    return createSuccessResponse(user, requestId, undefined, correlationId);
  }

  @Patch(':id')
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
  async deleteUser(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const deactivated = await this.userService.deactivateUser(id);
    return createSuccessResponse(deactivated, requestId, undefined, correlationId);
  }
}
