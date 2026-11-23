export interface JwtPayload {
    sub: string;
    user_code: string;
    role: 'ADMIN' | 'CUSTOMER';
    session_id: string;
    iat?: number;
    exp?: number;
}
export interface SafeUser {
    id: string;
    userCode: string;
    fullName: string;
    email: string;
    mobile: string;
    role: 'ADMIN' | 'CUSTOMER';
    isActive: boolean;
    createdAt: Date | string;
    updatedAt: Date | string;
}
export interface AuthenticatedUser {
    id: string;
    userCode: string;
    fullName: string;
    email: string;
    mobile: string;
    role: 'ADMIN' | 'CUSTOMER';
    isActive: boolean;
    sessionId: string;
}
