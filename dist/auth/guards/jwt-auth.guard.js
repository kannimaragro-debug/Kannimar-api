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
exports.JwtAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const database_service_1 = require("../../database/database.service");
let JwtAuthGuard = class JwtAuthGuard {
    jwtService;
    databaseService;
    constructor(jwtService, databaseService) {
        this.jwtService = jwtService;
        this.databaseService = databaseService;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const authHeader = request.headers.authorization;
        if (!authHeader) {
            throw new common_1.UnauthorizedException('Missing authorization header');
        }
        const [scheme, token] = authHeader.split(' ');
        if (scheme?.toLowerCase() !== 'bearer' || !token) {
            throw new common_1.UnauthorizedException('Invalid authorization format. Expected Bearer <token>');
        }
        let payload;
        try {
            payload = await this.jwtService.verifyAsync(token);
        }
        catch {
            throw new common_1.UnauthorizedException('Invalid or expired access token');
        }
        const userQuery = await this.databaseService.query(`SELECT id, user_code, full_name, mobile, email, role, is_active FROM users WHERE id = $1`, [payload.sub]);
        if (!userQuery.rows[0]) {
            throw new common_1.UnauthorizedException('User account does not exist');
        }
        const user = userQuery.rows[0];
        if (!user.is_active) {
            throw new common_1.UnauthorizedException('User account has been deactivated');
        }
        if (payload.session_id) {
            const sessionQuery = await this.databaseService.query(`SELECT id FROM auth_sessions WHERE id = $1 AND revoked_at IS NULL AND expires_at > now()`, [payload.session_id]);
            if (!sessionQuery.rows[0]) {
                throw new common_1.UnauthorizedException('Session has been revoked or expired');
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
};
exports.JwtAuthGuard = JwtAuthGuard;
exports.JwtAuthGuard = JwtAuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [jwt_1.JwtService,
        database_service_1.DatabaseService])
], JwtAuthGuard);
//# sourceMappingURL=jwt-auth.guard.js.map