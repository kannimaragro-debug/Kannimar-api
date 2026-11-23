import type { Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginResponseDto, LogoutResponseDto, SafeUserProfileDto, TokenRefreshResponseDto } from './dto/auth-response.dto';
import type { AuthenticatedUser } from './interfaces/jwt-payload.interface';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    register(dto: RegisterDto, req: Request): Promise<SafeUserProfileDto>;
    login(dto: LoginDto, req: Request): Promise<LoginResponseDto>;
    refresh(dto: RefreshTokenDto, req: Request): Promise<TokenRefreshResponseDto>;
    logout(userId: string, sessionId: string, req: Request): Promise<LogoutResponseDto>;
    changePassword(userId: string, dto: ChangePasswordDto, req: Request): Promise<{
        success: boolean;
        message: string;
    }>;
    getProfile(userId: string): Promise<SafeUserProfileDto>;
    adminOnly(user: AuthenticatedUser): {
        message: string;
        user: AuthenticatedUser;
    };
    customerOnly(user: AuthenticatedUser): {
        message: string;
        user: AuthenticatedUser;
    };
}
