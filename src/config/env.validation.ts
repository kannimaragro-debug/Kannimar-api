export interface EnvironmentVariables {
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_REFRESH_SECRET?: string;
  PORT?: number;
  JWT_EXPIRES_IN?: string;
  REFRESH_TOKEN_EXPIRES_DAYS?: number;
  CORS_ORIGIN?: string;
  CORS_ALLOWED_ORIGINS?: string;
  ADMIN_BOOTSTRAP_KEY?: string;
  NODE_ENV?: string;

  // Cloudinary
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;

  // SMTP Email
  EMAIL_ENABLED?: string | boolean;
  SMTP_HOST?: string;
  SMTP_PORT?: number;
  SMTP_SECURE?: boolean;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
  MAIL_FROM?: string;
  ADMIN_NOTIFICATION_EMAIL?: string;

  // WhatsApp Configuration
  WHATSAPP_ENABLED?: string | boolean;
  WHATSAPP_PROVIDER?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_ADMIN_TO?: string;
  WHATSAPP_TEMPLATE_NAME?: string;
  WHATSAPP_TEMPLATE_LANGUAGE?: string;
}

export function validateEnvironment(config: Record<string, unknown>): EnvironmentVariables {
  const missing: string[] = [];

  if (!config.DATABASE_URL) {
    missing.push('DATABASE_URL');
  }

  if (!config.JWT_SECRET) {
    missing.push('JWT_SECRET');
  } else if (typeof config.JWT_SECRET === 'string' && config.JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters long for security');
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  return {
    DATABASE_URL: config.DATABASE_URL as string,
    JWT_SECRET: config.JWT_SECRET as string,
    JWT_REFRESH_SECRET: config.JWT_REFRESH_SECRET as string | undefined,
    PORT: config.PORT ? Number(config.PORT) : 3001,
    JWT_EXPIRES_IN: (config.JWT_EXPIRES_IN as string) || '15m',
    REFRESH_TOKEN_EXPIRES_DAYS: config.REFRESH_TOKEN_EXPIRES_DAYS
      ? Number(config.REFRESH_TOKEN_EXPIRES_DAYS)
      : 7,
    CORS_ORIGIN: (config.CORS_ORIGIN as string) || 'http://localhost:3000',
    CORS_ALLOWED_ORIGINS:
      (config.CORS_ALLOWED_ORIGINS as string) ||
      (config.CORS_ORIGIN as string) ||
      'http://localhost:3000',
    ADMIN_BOOTSTRAP_KEY: config.ADMIN_BOOTSTRAP_KEY as string | undefined,
    NODE_ENV: (config.NODE_ENV as string) || 'development',
    EMAIL_ENABLED: (config.EMAIL_ENABLED as string | boolean | undefined) ?? 'false',
    WHATSAPP_ENABLED: (config.WHATSAPP_ENABLED as string | boolean | undefined) ?? 'false',
    WHATSAPP_PROVIDER: (config.WHATSAPP_PROVIDER as string) || 'none',
  };
}

