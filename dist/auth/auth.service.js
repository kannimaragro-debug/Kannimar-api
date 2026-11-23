"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const database_service_1 = require("../database/database.service");
const password_util_1 = require("./utils/password.util");
const token_util_1 = require("./utils/token.util");
const ip_util_1 = require("./utils/ip.util");
let AuthService = class AuthService {
    databaseService;
    jwtService;
    configService;
    refreshTokenExpiresDays;
    constructor(databaseService, jwtService, configService) {
        this.databaseService = databaseService;
        this.jwtService = jwtService;
        this.configService = configService;
        this.refreshTokenExpiresDays = Number(this.configService.get('REFRESH_TOKEN_EXPIRES_DAYS', 7));
    }
    async register(dto, ip) {
        const normalizedEmail = dto.email.trim().toLowerCase();
        const normalizedMobile = dto.mobile.trim();
        const emailCheck = await this.databaseService.query(`SELECT id FROM users WHERE lower(email) = lower($1) LIMIT 1`, [normalizedEmail]);
        if (emailCheck.rows.length > 0) {
            throw new common_1.ConflictException('An account with this email already exists');
        }
        const mobileCheck = await this.databaseService.query(`SELECT id FROM users WHERE mobile = $1 LIMIT 1`, [normalizedMobile]);
        if (mobileCheck.rows.length > 0) {
            throw new common_1.ConflictException('An account with this mobile number already exists');
        }
        const customerCode = (0, token_util_1.generateCustomerCode)();
        const passwordHash = await (0, password_util_1.hashPassword)(dto.password);
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        try {
            return await this.databaseService.transaction(async (client) => {
                const insertUserResult = await client.query(`INSERT INTO users (user_code, full_name, mobile, email, password_hash, role, is_active)
           VALUES ($1, $2, $3, $4, $5, 'CUSTOMER', true)
           RETURNING id, user_code, full_name, mobile, email, role, is_active, created_at, updated_at`, [
                    customerCode,
                    dto.fullName.trim(),
                    normalizedMobile,
                    normalizedEmail,
                    passwordHash,
                ]);
                const newUser = insertUserResult.rows[0];
                await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'USER_REGISTERED', 'USER', $2, $3, $4)`, [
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
                ]);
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
        }
        catch (err) {
            if (err.code === '23505') {
                const detail = err.detail || '';
                if (detail.includes('email') || err.constraint === 'users_email_ci_unique') {
                    throw new common_1.ConflictException('An account with this email already exists');
                }
                if (detail.includes('mobile')) {
                    throw new common_1.ConflictException('An account with this mobile number already exists');
                }
                throw new common_1.ConflictException('An account with the provided details already exists');
            }
            throw err;
        }
    }
    async login(dto, ip) {
        const normalizedEmail = dto.email.trim().toLowerCase();
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        const userResult = await this.databaseService.query(`SELECT id, user_code, full_name, mobile, email, password_hash, role, is_active, created_at, updated_at
       FROM users
       WHERE lower(email) = lower($1)
       LIMIT 1`, [normalizedEmail]);
        const user = userResult.rows[0];
        if (!user) {
            await this.databaseService.query(`INSERT INTO audit_logs (action, entity_type, entity_id, new_values, ip_address)
         VALUES ('LOGIN_FAILED', 'USER', $1, $2, $3)`, [
                normalizedEmail,
                JSON.stringify({ reason: 'user_not_found' }),
                sanitizedIp,
            ]);
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        const isPasswordValid = await (0, password_util_1.verifyPassword)(user.password_hash, dto.password);
        if (!isPasswordValid) {
            await this.databaseService.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'LOGIN_FAILED', 'USER', $2, $3, $4)`, [
                user.id,
                user.id,
                JSON.stringify({ reason: 'invalid_credentials' }),
                sanitizedIp,
            ]);
            throw new common_1.UnauthorizedException('Invalid email or password');
        }
        if (!user.is_active) {
            await this.databaseService.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'LOGIN_FAILED', 'USER', $2, $3, $4)`, [
                user.id,
                user.id,
                JSON.stringify({ reason: 'account_inactive' }),
                sanitizedIp,
            ]);
            throw new common_1.UnauthorizedException('Account has been deactivated. Please contact support.');
        }
        const rawRefreshToken = (0, token_util_1.generateRefreshToken)();
        const tokenHash = (0, token_util_1.hashRefreshToken)(rawRefreshToken);
        const sessionResult = await this.databaseService.transaction(async (client) => {
            const sessionRes = await client.query(`INSERT INTO auth_sessions (user_id, refresh_token_hash, expires_at)
           VALUES ($1, $2, now() + ($3 || ' days')::interval)
           RETURNING id`, [user.id, tokenHash, this.refreshTokenExpiresDays.toString()]);
            const sessionId = sessionRes.rows[0].id;
            await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'LOGIN_SUCCESS', 'USER', $2, $3, $4)`, [
                user.id,
                user.id,
                JSON.stringify({
                    userCode: user.user_code,
                    role: user.role,
                    sessionId,
                }),
                sanitizedIp,
            ]);
            return sessionId;
        });
        const payload = {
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
    async refreshToken(rawRefreshToken, ip) {
        const tokenHash = (0, token_util_1.hashRefreshToken)(rawRefreshToken);
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        return await this.databaseService.transaction(async (client) => {
            const sessionRes = await client.query(`SELECT s.id, s.user_id, s.expires_at, s.revoked_at,
                u.user_code, u.role, u.is_active
         FROM auth_sessions s
         JOIN users u ON s.user_id = u.id
         WHERE s.refresh_token_hash = $1
         FOR UPDATE OF s`, [tokenHash]);
            const session = sessionRes.rows[0];
            if (!session) {
                throw new common_1.UnauthorizedException('Invalid refresh token');
            }
            if (session.revoked_at !== null) {
                await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
           VALUES ($1, 'REFRESH_TOKEN_REUSE_DETECTED', 'AUTH_SESSION', $2, $3, $4)`, [
                    session.user_id,
                    session.id,
                    JSON.stringify({ warning: 'revoked_token_reuse_attempted' }),
                    sanitizedIp,
                ]);
                throw new common_1.UnauthorizedException('Refresh token has already been revoked');
            }
            if (new Date(session.expires_at).getTime() <= Date.now()) {
                throw new common_1.UnauthorizedException('Refresh token has expired');
            }
            if (!session.is_active) {
                throw new common_1.UnauthorizedException('User account has been deactivated. Please contact support.');
            }
            await client.query(`UPDATE auth_sessions SET revoked_at = now() WHERE id = $1`, [session.id]);
            const newRawRefreshToken = (0, token_util_1.generateRefreshToken)();
            const newTokenHash = (0, token_util_1.hashRefreshToken)(newRawRefreshToken);
            const newSessionRes = await client.query(`INSERT INTO auth_sessions (user_id, refresh_token_hash, expires_at)
         VALUES ($1, $2, now() + ($3 || ' days')::interval)
         RETURNING id`, [session.user_id, newTokenHash, this.refreshTokenExpiresDays.toString()]);
            const newSessionId = newSessionRes.rows[0].id;
            const payload = {
                sub: session.user_id,
                user_code: session.user_code,
                role: session.role,
                session_id: newSessionId,
            };
            const accessToken = await this.jwtService.signAsync(payload);
            await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'TOKEN_REFRESH', 'AUTH_SESSION', $2, $3, $4)`, [
                session.user_id,
                newSessionId,
                JSON.stringify({ previousSessionId: session.id }),
                sanitizedIp,
            ]);
            return {
                accessToken,
                refreshToken: newRawRefreshToken,
            };
        });
    }
    async logout(userId, sessionId, ip) {
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        await this.databaseService.transaction(async (client) => {
            await client.query(`UPDATE auth_sessions
         SET revoked_at = now()
         WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL`, [sessionId, userId]);
            await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'LOGOUT', 'AUTH_SESSION', $2, $3, $4)`, [
                userId,
                sessionId,
                JSON.stringify({ status: 'revoked' }),
                sanitizedIp,
            ]);
        });
        return {
            success: true,
            message: 'Logged out successfully',
        };
    }
    async getCurrentUser(userId) {
        const res = await this.databaseService.query(`SELECT id, user_code, full_name, mobile, email, role, is_active, created_at, updated_at
       FROM users
       WHERE id = $1
       LIMIT 1`, [userId]);
        const user = res.rows[0];
        if (!user) {
            throw new common_1.UnauthorizedException('User account does not exist');
        }
        if (!user.is_active) {
            throw new common_1.UnauthorizedException('User account is deactivated');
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
    async changePassword(userId, dto, ip) {
        const sanitizedIp = (0, ip_util_1.sanitizeClientIp)(ip);
        if (dto.newPassword !== dto.confirmPassword) {
            throw new common_1.BadRequestException('New password and confirmation password do not match');
        }
        if (dto.newPassword === dto.currentPassword) {
            throw new common_1.BadRequestException('New password cannot be identical to the current password');
        }
        const userRes = await this.databaseService.query(`SELECT id, password_hash, is_active, role FROM users WHERE id = $1 LIMIT 1`, [userId]);
        const user = userRes.rows[0];
        if (!user) {
            throw new common_1.UnauthorizedException('User account not found');
        }
        if (!user.is_active) {
            throw new common_1.UnauthorizedException('User account is deactivated');
        }
        const isCurrentValid = await (0, password_util_1.verifyPassword)(user.password_hash, dto.currentPassword);
        if (!isCurrentValid) {
            await this.databaseService.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'PASSWORD_CHANGE_FAILED', 'USER', $2, $3, $4)`, [
                userId,
                userId,
                JSON.stringify({ reason: 'invalid_current_password' }),
                sanitizedIp,
            ]);
            throw new common_1.BadRequestException('Current password verification failed');
        }
        const newPasswordHash = await (0, password_util_1.hashPassword)(dto.newPassword);
        await this.databaseService.transaction(async (client) => {
            await client.query(`UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2`, [newPasswordHash, userId]);
            await client.query(`UPDATE auth_sessions
         SET revoked_at = now()
         WHERE user_id = $1 AND revoked_at IS NULL`, [userId]);
            await client.query(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, new_values, ip_address)
         VALUES ($1, 'PASSWORD_CHANGED', 'USER', $2, $3, $4)`, [
                userId,
                userId,
                JSON.stringify({ status: 'success', role: user.role }),
                sanitizedIp,
            ]);
        });
        return {
            success: true,
            message: 'Password changed successfully. Please log in with your new password.',
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map