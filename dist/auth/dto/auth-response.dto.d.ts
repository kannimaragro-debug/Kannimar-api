export declare class SafeUserProfileDto {
    id: string;
    userCode: string;
    fullName: string;
    mobile: string;
    email: string;
    role: 'ADMIN' | 'CUSTOMER';
    isActive: boolean;
    createdAt: Date | string;
    updatedAt: Date | string;
}
export declare class LoginResponseDto {
    accessToken: string;
    refreshToken: string;
    user: SafeUserProfileDto;
}
export declare class TokenRefreshResponseDto {
    accessToken: string;
    refreshToken: string;
}
export declare class LogoutResponseDto {
    success: boolean;
    message: string;
}
