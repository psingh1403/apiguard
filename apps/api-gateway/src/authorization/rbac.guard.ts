import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { PERMISSIONS_KEY } from './permissions.decorator';
import { Permission, UserRoleName } from '@apiguard/shared-types';

const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  admin: [
    'api:read',
    'api:create',
    'api:update',
    'api:delete',
    'service:read',
    'service:create',
    'service:update',
    'service:delete',
    'api-key:read',
    'api-key:create',
    'api-key:revoke',
    'api-key:rotate',
    'user:read',
    'user:update',
    'audit:read',
    'analytics:read',
  ],
  operator: [
    'api:read',
    'api:update',
    'service:read',
    'service:update',
    'api-key:read',
    'api-key:create',
    'api-key:revoke',
    'user:read',
    'audit:read',
    'analytics:read',
  ],
  auditor: [
    'api:read',
    'service:read',
    'api-key:read',
    'user:read',
    'audit:read',
    'analytics:read',
  ],
  user: ['user:read', 'user:update'],
};

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<(UserRoleName | string)[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const requiredPermissions = this.reflector.getAllAndOverride<(Permission | string)[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()]
    );

    // If no roles and no permissions are required, allow access
    if (!requiredRoles && !requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const apiKey = request.apiKey;

    // Check 1: API Key Scopes
    if (apiKey) {
      const scopes: string[] = apiKey.scopes || [];
      if (scopes.includes('*') || scopes.includes('admin:*')) {
        return true;
      }

      if (requiredPermissions) {
        const hasPermission = requiredPermissions.every((perm) => scopes.includes(perm));
        if (hasPermission) return true;
      }
    }

    // Check 2: User Roles & Permissions
    if (user) {
      const userRoles: string[] = user.roles || [];

      // Admin has blanket access
      if (userRoles.includes('admin')) {
        return true;
      }

      // Check role match
      if (requiredRoles) {
        const hasRole = requiredRoles.some((role) => userRoles.includes(role));
        if (hasRole && !requiredPermissions) {
          return true;
        }
      }

      // Check permissions derived from user roles
      if (requiredPermissions) {
        const userPermissions = new Set<string>();
        for (const role of userRoles) {
          const perms = ROLE_PERMISSIONS[role] || [];
          perms.forEach((p) => userPermissions.add(p));
        }

        const hasAllPermissions = requiredPermissions.every((p) => userPermissions.has(p));
        if (hasAllPermissions) {
          return true;
        }
      }
    }

    throw new ForbiddenException('Insufficient privileges or permissions');
  }
}
