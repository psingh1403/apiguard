import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRoleName } from '@apiguard/shared-types';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<(UserRoleName | string)[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || !user.roles) {
      throw new ForbiddenException('Access denied: user identity or roles not found');
    }

    const userRoles: string[] = user.roles;

    // Super admin role always has unrestricted root access
    if (userRoles.includes('admin')) {
      return true;
    }

    const hasRole = requiredRoles.some((role) => userRoles.includes(role));
    if (hasRole) {
      return true;
    }

    throw new ForbiddenException(
      `Insufficient privileges: requires one of [${requiredRoles.join(', ')}]`
    );
  }
}
