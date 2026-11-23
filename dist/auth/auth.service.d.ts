import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DatabaseService } from '../database/database.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { SafeUser } from './interfaces/jwt-payload.interface';
import { LoginResponseDto, LogoutResponseDto, TokenRefreshResponseDto } from './dto/auth-response.dto';
export declare class AuthService {
    private readonly databaseService;
    private readonly jwtService;
    private readonly configService;
    private readonly refreshTokenExpiresDays;
    constructor(databaseService: DatabaseService, jwtService: JwtService, configService: ConfigService);
    register(dto: RegisterDto, ip?: string): Promise<SafeUser>;
    login(dto: LoginDto, ip?: string): Promise<LoginResponseDto>;
    refreshToken(rawRefreshToken: string, ip?: string): Promise<TokenRefreshResponseDto>;
    logout(userId: string, sessionId: string, ip?: string): Promise<LogoutResponseDto>;
    getCurrentUser(userId: string): Promise<SafeUser>;
    changePassword(userId: string, dto: ChangePasswordDto, ip?: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
