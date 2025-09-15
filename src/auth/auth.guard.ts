import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { TOKENS } from 'lib/constants';
import { PrismaService } from 'src/prisma/prisma.service';
import { TokenService } from 'src/token/token.service';
import { PUBLIC_KEY } from './decorators/public.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);
  
  constructor(
    private readonly tokenService: TokenService,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const url = request.url;
    
    this.logger.log(`AuthGuard checking access for URL: ${url}`);
    
    // Extract token first
    const token = this.extractTokenFromHeader(request);
    this.logger.log(`Token extracted: ${token ? 'Present' : 'Not present'}`);
    
    // Allow access to checkout endpoints without authentication
    if (url.includes('/checkout')) {
      this.logger.log('Allowing checkout endpoint without authentication');
      
      // Still try to attach user if token is present
      if (token) {
        await this.attachUserIfValid(request, token);
      }
      return true;
    }
    
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    this.logger.log(`Is public route: ${isPublic}`);

    // If route is public, allow it no matter what
    if (isPublic) {
      this.logger.log('Allowing public route');
      // But still try to attach user if token is present
      if (token) {
        await this.attachUserIfValid(request, token);
      }
      return true;
    }

    // If no token, deny access
    if (!token) {
      this.logger.error('No token provided for protected route');
      throw new UnauthorizedException('No token provided');
    }

    // Attach user to request
    await this.attachUserIfValid(request, token);
    
    this.logger.log(`User attached to request: ${JSON.stringify(request.user ? { id: request.user.id, type: request.user.type } : null)}`);
    
    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    try {
      // First try to get token from cookies (httpOnly cookies)
      const cookieToken = request.cookies[TOKENS.auth_token];
      if (cookieToken) {
        this.logger.log('Token found in cookies');
        return cookieToken;
      }
      
      // Then try authorization header
      const [type, token] = request.headers.authorization?.split(' ') ?? [];
      if (type === 'Bearer' && token) {
        this.logger.log('Token found in authorization header');
        return token;
      }
      
      this.logger.log('No token found in cookies or headers');
      return undefined;
    } catch (error) {
      this.logger.error(`Error extracting token: ${error.message}`);
      return undefined;
    }
  }

  private async attachUserIfValid(request: Request, token: string) {
    try {
      const payload = this.tokenService.verifyToken(token);
      this.logger.log(`Token verified, payload: ${JSON.stringify({ id: payload.id, type: payload.type })}`);
      
      // Get user from database to ensure they exist and get latest data
      const user = await this.prisma.user.findUnique({
        where: { id: payload.id },
        select: {
          id: true,
          email: true,
          type: true,
          created_at: true,
        },
      });

      if (!user) {
        this.logger.error(`User not found in database: ${payload.id}`);
        return;
      }

      this.logger.log(`User found in database: ${JSON.stringify({ id: user.id, type: user.type })}`);
      
      // Attach user to request
      request.user = {
        id: user.id,
        email: user.email,
        type: user.type,
        created_at: user.created_at,
      };
    } catch (error) {
      this.logger.error(`Error attaching user: ${error.message}`);
    }
  }
}
