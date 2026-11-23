import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../../database/database.service';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly databaseService: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException('Missing authorization header');
    }

    const [scheme, token] = authHeader.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Invalid authorization format. Expected Bearer <token>');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    // Validate user account status in database so deactivated accounts cannot continue using old access tokens
    const userQuery = await this.databaseService.query<{
      id: string;
      user_code: string;
      full_name: string;
      mobile: string;
      email: string;
      role: 'ADMIN' | 'CUSTOMER';
      is_active: boolean;
    }>(
      `SELECT id, user_code, full_name, mobile, email, role, is_active FROM users WHERE id = $1`,
      [payload.sub],
    );

    if (!userQuery.rows[0]) {
      throw new UnauthorizedException('User account does not exist');
    }

    const user = userQuery.rows[0];
    if (!user.is_active) {
      throw new UnauthorizedException('User account has been deactivated');
    }

    // Verify session validity if session_id is encoded in payload
    if (payload.session_id) {
      const sessionQuery = await this.databaseService.query<{ id: string }>(
        `SELECT id FROM auth_sessions WHERE id = $1 AND revoked_at IS NULL AND expires_at > now()`,
        [payload.session_id],
      );
      if (!sessionQuery.rows[0]) {
        throw new UnauthorizedException('Session has been revoked or expired');
      }
    }

    request.user = {
      id: user.id,
      userCode: user.user_code,
      fullName: user.full_name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      isActive: user.is_active,
      sessionId: payload.session_id,
    };

    return true;
  }
}
