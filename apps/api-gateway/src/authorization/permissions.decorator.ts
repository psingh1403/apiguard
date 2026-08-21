import { SetMetadata } from '@nestjs/common';
import { Permission } from '@apiguard/shared-types';

export const PERMISSIONS_KEY = 'permissions';
export const Permissions = (...permissions: (Permission | string)[]) => SetMetadata(PERMISSIONS_KEY, permissions);
