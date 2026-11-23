"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateEnvironment = validateEnvironment;
function validateEnvironment(config) {
    const missing = [];
    if (!config.DATABASE_URL) {
        missing.push('DATABASE_URL');
    }
    if (!config.JWT_SECRET) {
        missing.push('JWT_SECRET');
    }
    else if (typeof config.JWT_SECRET === 'string' && config.JWT_SECRET.length < 16) {
        throw new Error('JWT_SECRET must be at least 16 characters long for security');
    }
    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
    return {
        DATABASE_URL: config.DATABASE_URL,
        JWT_SECRET: config.JWT_SECRET,
        JWT_REFRESH_SECRET: config.JWT_REFRESH_SECRET,
        PORT: config.PORT ? Number(config.PORT) : 3001,
        JWT_EXPIRES_IN: config.JWT_EXPIRES_IN || '15m',
        REFRESH_TOKEN_EXPIRES_DAYS: config.REFRESH_TOKEN_EXPIRES_DAYS
            ? Number(config.REFRESH_TOKEN_EXPIRES_DAYS)
            : 7,
        CORS_ORIGIN: config.CORS_ORIGIN || 'http://localhost:3000',
        CORS_ALLOWED_ORIGINS: config.CORS_ALLOWED_ORIGINS ||
            config.CORS_ORIGIN ||
            'http://localhost:3000',
        ADMIN_BOOTSTRAP_KEY: config.ADMIN_BOOTSTRAP_KEY,
        NODE_ENV: config.NODE_ENV || 'development',
        EMAIL_ENABLED: config.EMAIL_ENABLED ?? 'false',
        WHATSAPP_ENABLED: config.WHATSAPP_ENABLED ?? 'false',
        WHATSAPP_PROVIDER: config.WHATSAPP_PROVIDER || 'none',
    };
}
//# sourceMappingURL=env.validation.js.map