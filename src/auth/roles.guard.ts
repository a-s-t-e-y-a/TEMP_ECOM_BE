import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './decorators/roles.decorator';
import { ITenant } from './decorators/tenant.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);
  
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const url = request.url;
    
    this.logger.log(`RolesGuard checking access for URL: ${url}`);
    
    // Allow access to checkout endpoints without role checking
    if (url.includes('/checkout')) {
      this.logger.log('Allowing checkout endpoint without role check');
      return true;
    }
    
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    this.logger.log(`Required roles: ${JSON.stringify(requiredRoles)}`);

    // If no roles are required, allow access
    if (!requiredRoles) {
      this.logger.log('No roles required, allowing access');
      return true;
    }

    const user: ITenant = request.user;
    this.logger.log(`User from request: ${JSON.stringify(user ? { id: user.id, type: user.type } : null)}`);

    // Check if user is authenticated
    if (!user) {
      this.logger.error('User not authenticated');
      throw new UnauthorizedException('User not authenticated');
    }

    // Check if user has required roles
    const hasPermission = requiredRoles.includes(user.type);
    this.logger.log(`User type: ${user.type}, Required roles: ${requiredRoles}, Has permission: ${hasPermission}`);

    if (!hasPermission) {
      this.logger.error(`Insufficient permissions. User type: ${user.type}, Required: ${requiredRoles}`);
      throw new ForbiddenException('Insufficient permissions');
    }

    this.logger.log('Access granted');
    return true;
  }
}
