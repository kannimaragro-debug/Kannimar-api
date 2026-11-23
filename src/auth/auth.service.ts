import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import {
  JwtPayload,
  SafeUser,
} from './interfaces/jwt-payload.interface';
import {
  LoginResponseDto,
  LogoutResponseDto,
  TokenRefreshResponseDto,
} from './dto/auth-response.dto';
import { hashPassword, verifyPassword } from './utils/password.util';
import {
  generateCustomerCode,
  generateRefreshToken,
  hashRefreshToken,
} from './utils/token.util';
import { sanitizeClientIp } from './utils/ip.util';

@Injectable()
export class AuthService {
  private readonly refreshTokenExpiresDays: number;

  constructor(
    private readonly databaseService: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.refreshTokenExpiresDays = Number(
      this.configService.get<number>('REFRESH_TOKEN_EXPIRES_DAYS', 7),
    );
  }

  /**
   * Register a new customer
   */
  async register(dto: RegisterDto, ip?: string): Promise<SafeUser> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const normalizedMobile = dto.mobile.trim();

    // Check duplicate email
    const emailCheck = await this.databaseService.query(
      `SELECT id FROM users WHERE lower(email) = lower($1) LIMIT 1`,
      [normalizedEmail],
    );
    if (emailCheck.rows.length > 0) {
      throw new ConflictException('An account with this email already exists');
    }

    // Check duplicate mobile
    const mobileCheck = await this.databaseService.query(
      `SELECT id FROM users WHERE mobile = $1 LIMIT 1`,
      [normalizedMobile],
    );
    if (mobileCheck.rows.length > 0) {
      throw new ConflictException(
        'An account with this mobile number already exists',
      );
    }

    const customerCode = generateCustomerCode();
    const passwordHash = await hashPassword(dto.password);
    const sanitizedIp = sanitizeClientIp(ip);

    try {
      return await this.databaseService.transaction(async (client) => {
        const insertUserResult = await client.query<{
          id: string;
          user_code: string;
          full_name: string;
          mobile: string;
          email: string;
          role: 'ADMIN' | 'CUSTOMER';
          is_active: boolean;
          created_at: Date;
          updated_at: Date;
        }>(
          `INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
           VALUES ($1, $2, $3, $4, $5, 'CUSTOMER', true)
           RETURNING id, user_code, full_name, mobile, email, role, is_active, created_at, updated_at`,
          [
            customerCode,
            dto.fullName.trim(),
            normalizedMobile,
            normalizedEmail,
            passwordHash,
          ],
        );

        const newUser = insertUserResult.rows[0];

        // Audit log in the same transaction
        await client.query(
          `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'USER_REGISTERED', 'USER', $2, $3, $4)`,
          [
            newUser.id,
            newUser.id,
            JSON.stringify({
              userCode: newUser.user_code,
              fullName: newUser.full_name,
              email: newUser.email,
              mobile: newUser.mobile,
              role: newUser.role,
            }),
            sanitizedIp,
          ],
        );

        return {
          id: newUser.id,
          userCode: newUser.user_code,
          fullName: newUser.full_name,
          mobile: newUser.mobile,
          email: newUser.email,
          role: newUser.role,
          isActive: newUser.is_active,
          createdAt: newUser.created_at,
          updatedAt: newUser.updated_at,
        };
      });
    } catch (err: any) {
      if (err.code === '23505') {
        const detail = err.detail || '';
        if (detail.includes('email') || err.constraint === 'users_email_ci_unique') {
          throw new ConflictException('An account with this email already exists');
        }
        if (detail.includes('mobile')) {
          throw new ConflictException(
            'An account with this mobile number already exists',
          );
        }
        throw new ConflictException(
          'An account with the provided details already exists',
        );
      }
      throw err;
    }
  }

  /**
   * Login for both Admin and Customer accounts
   */
  async login(dto: LoginDto, ip?: string): Promise<LoginResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const sanitizedIp = sanitizeClientIp(ip);

    const userResult = await this.databaseService.query<{
      id: string;
      user_code: string;
      full_name: string;
      mobile: string;
      email: string;
      password_hash: string;
      role: 'ADMIN' | 'CUSTOMER';
      is_active: boolean;
      created_at: Date;
      updated_at: Date;
    }>(
      `SELECT id, user_code, full_name, mobile, email, password_hash, role, is_active, created_at, updated_at
       FROM users
       WHERE lower(email) = lower($1)
       LIMIT 1`,
      [normalizedEmail],
    );

    const user = userResult.rows[0];

    if (!user) {
      // Record failed login attempt without disclosing user existence or password
      await this.databaseService.query(
        `INSERT INTO audit_logs (action, entity_type, entity_id, new_values, ip_address)
         VALUES ('LOGIN_FAILED', 'USER', $1, $2, $3)`,
        [
          normalizedEmail,
          JSON.stringify({ reason: 'user_not_found' }),
          sanitizedIp,
        ],
      );
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await verifyPassword(
      user.password_hash,
      dto.password,
    );

    if (!isPasswordValid) {
      await this.databaseService.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'LOGIN_FAILED', 'USER', $2, $3, $4)`,
        [
          user.id,
          user.id,
          JSON.stringify({ reason: 'invalid_credentials' }),
          sanitizedIp,
        ],
      );
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.is_active) {
      await this.databaseService.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'LOGIN_FAILED', 'USER', $2, $3, $4)`,
        [
          user.id,
          user.id,
          JSON.stringify({ reason: 'account_inactive' }),
          sanitizedIp,
        ],
      );
      throw new UnauthorizedException(
        'Account has been deactivated. Please contact support.',
      );
    }

    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashRefreshToken(rawRefreshToken);

    const sessionResult = await this.databaseService.transaction(
      async (client) => {
        const sessionRes = await client.query<{ id: string }>(
          `INSERT INTO auth_sessions (user_id, refresh_token_hash, expires_at)
           VALUES ($1, $2, now() + ($3 || ' days')::interval)
           RETURNING id`,
          [user.id, tokenHash, this.refreshTokenExpiresDays.toString()],
        );

        const sessionId = sessionRes.rows[0].id;

        await client.query(
          `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'LOGIN_SUCCESS', 'USER', $2, $3, $4)`,
          [
            user.id,
            user.id,
            JSON.stringify({
              userCode: user.user_code,
              role: user.role,
              sessionId,
            }),
            sanitizedIp,
          ],
        );

        return sessionId;
      },
    );

    const payload: JwtPayload = {
      sub: user.id,
      user_code: user.user_code,
      role: user.role,
      session_id: sessionResult,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: {
        id: user.id,
        userCode: user.user_code,
        fullName: user.full_name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        isActive: user.is_active,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      },
    };
  }

  /**
   * Rotate refresh token and issue new access token atomically
   */
  async refreshToken(
    rawRefreshToken: string,
    ip?: string,
  ): Promise<TokenRefreshResponseDto> {
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const sanitizedIp = sanitizeClientIp(ip);

    return await this.databaseService.transaction(async (client) => {
      const sessionRes = await client.query<{
        id: string;
        user_id: string;
        expires_at: Date;
        revoked_at: Date | null;
        user_code: string;
        role: 'ADMIN' | 'CUSTOMER';
        is_active: boolean;
      }>(
        `SELECT s.id, s.user_id, s.expires_at, s.revoked_at,
                u.user_code, u.role, u.is_active
         FROM auth_sessions s
         JOIN users u ON s.user_id = u.id
         WHERE s.refresh_token_hash = $1
         FOR UPDATE OF s`,
        [tokenHash],
      );

      const session = sessionRes.rows[0];

      if (!session) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Detect reuse of revoked token (potential token theft)
      if (session.revoked_at !== null) {
        await client.query(
          `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'REFRESH_TOKEN_REUSE_DETECTED', 'AUTH_SESSION', $2, $3, $4)`,
          [
            session.user_id,
            session.id,
            JSON.stringify({ warning: 'revoked_token_reuse_attempted' }),
            sanitizedIp,
          ],
        );
        throw new UnauthorizedException('Refresh token has already been revoked');
      }

      if (new Date(session.expires_at).getTime() <= Date.now()) {
        throw new UnauthorizedException('Refresh token has expired');
      }

      if (!session.is_active) {
        throw new UnauthorizedException(
          'User account has been deactivated. Please contact support.',
        );
      }

      // 1. Revoke the old session
      await client.query(
        `UPDATE auth_sessions SET revoked_at = now() WHERE id = $1`,
        [session.id],
      );

      // 2. Create the new rotated session atomically
      const newRawRefreshToken = generateRefreshToken();
      const newTokenHash = hashRefreshToken(newRawRefreshToken);

      const newSessionRes = await client.query<{ id: string }>(
        `INSERT INTO auth_sessions (user_id, refresh_token_hash, expires_at)
         VALUES ($1, $2, now() + ($3 || ' days')::interval)
         RETURNING id`,
        [session.user_id, newTokenHash, this.refreshTokenExpiresDays.toString()],
      );

      const newSessionId = newSessionRes.rows[0].id;

      // 3. Issue new JWT
      const payload: JwtPayload = {
        sub: session.user_id,
        user_code: session.user_code,
        role: session.role,
        session_id: newSessionId,
      };

      const accessToken = await this.jwtService.signAsync(payload);

      // 4. Audit log
      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'TOKEN_REFRESH', 'AUTH_SESSION', $2, $3, $4)`,
        [
          session.user_id,
          newSessionId,
          JSON.stringify({ previousSessionId: session.id }),
          sanitizedIp,
        ],
      );

      return {
        accessToken,
        refreshToken: newRawRefreshToken,
      };
    });
  }

  /**
   * Revoke current session and logout
   */
  async logout(
    userId: string,
    sessionId: string,
    ip?: string,
  ): Promise<LogoutResponseDto> {
    const sanitizedIp = sanitizeClientIp(ip);

    await this.databaseService.transaction(async (client) => {
      await client.query(
        `UPDATE auth_sessions
         SET revoked_at = now()
         WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL`,
        [sessionId, userId],
      );

      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'LOGOUT', 'AUTH_SESSION', $2, $3, $4)`,
        [
          userId,
          sessionId,
          JSON.stringify({ status: 'revoked' }),
          sanitizedIp,
        ],
      );
    });

    return {
      success: true,
      message: 'Logged out successfully',
    };
  }

  /**
   * Retrieve current user profile
   */
  async getCurrentUser(userId: string): Promise<SafeUser> {
    const res = await this.databaseService.query<{
      id: string;
      user_code: string;
      full_name: string;
      mobile: string;
      email: string;
      role: 'ADMIN' | 'CUSTOMER';
      is_active: boolean;
      created_at: Date;
      updated_at: Date;
    }>(
      `SELECT id, user_code, full_name, mobile, email, role, is_active, created_at, updated_at
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [userId],
    );

    const user = res.rows[0];
    if (!user) {
      throw new UnauthorizedException('User account does not exist');
    }

    if (!user.is_active) {
      throw new UnauthorizedException('User account is deactivated');
    }

    return {
      id: user.id,
      userCode: user.user_code,
      fullName: user.full_name,
      mobile: user.mobile,
      email: user.email,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
    };
  }

  /**
   * Change password for authenticated user (Customer or Admin)
   */
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    ip?: string,
  ): Promise<{ success: boolean; message: string }> {
    const sanitizedIp = sanitizeClientIp(ip);

    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException(
        'New password and confirmation password do not match',
      );
    }

    if (dto.newPassword === dto.currentPassword) {
      throw new BadRequestException(
        'New password cannot be identical to the current password',
      );
    }

    const userRes = await this.databaseService.query<{
      id: string;
      password_hash: string;
      is_active: boolean;
      role: string;
    }>(
      `SELECT id, password_hash, is_active, role FROM users WHERE id = $1 LIMIT 1`,
      [userId],
    );

    const user = userRes.rows[0];
    if (!user) {
      throw new UnauthorizedException('User account not found');
    }

    if (!user.is_active) {
      throw new UnauthorizedException('User account is deactivated');
    }

    const isCurrentValid = await verifyPassword(
      user.password_hash,
      dto.currentPassword,
    );

    if (!isCurrentValid) {
      await this.databaseService.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'PASSWORD_CHANGE_FAILED', 'USER', $2, $3, $4)`,
        [
          userId,
          userId,
          JSON.stringify({ reason: 'invalid_current_password' }),
          sanitizedIp,
        ],
      );
      throw new BadRequestException('Current password verification failed');
    }

    const newPasswordHash = await hashPassword(dto.newPassword);

    await this.databaseService.transaction(async (client) => {
      // 1. Update user password hash
      await client.query(
        `UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2`,
        [newPasswordHash, userId],
      );

      // 2. Invalidate all existing refresh sessions for this user
      await client.query(
        `UPDATE auth_sessions
         SET revoked_at = now()
         WHERE user_id = $1 AND revoked_at IS NULL`,
        [userId],
      );

      // 3. Insert audit log
      await client.query(
        `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'PASSWORD_CHANGED', 'USER', $2, $3, $4)`,
        [
          userId,
          userId,
          JSON.stringify({ status: 'success', role: user.role }),
          sanitizedIp,
        ],
      );
    });

    return {
      success: true,
      message:
        'Password changed successfully. Please log in with your new password.',
    };
  }
}
