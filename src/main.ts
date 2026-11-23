import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AppService } from './app.service';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { SecurityHeadersMiddleware } from './common/middleware/security-headers.middleware';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security headers middleware
  const securityHeaders = new SecurityHeadersMiddleware();
  app.use(securityHeaders.use.bind(securityHeaders));

  // Configure explicit CORS origins (supports CORS_ALLOWED_ORIGINS and CORS_ORIGIN)
  const rawOrigins =
    process.env.CORS_ALLOWED_ORIGINS ||
    process.env.CORS_ORIGIN ||
    'http://localhost:3000';
  const allowedOrigins = rawOrigins.split(',').map((origin) => origin.trim());

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked origin: ${origin}`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Idempotency-Key'],
  });

  // Global prefix for API routes, excluding root route
  app.setGlobalPrefix('api', {
    exclude: ['/'],
  });

  // Direct root health endpoints (ensures /health and /health/ready respond in addition to /api/health)
  const appService = app.get(AppService);
  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get('/health', (_req: any, res: any) => {
    res.json(appService.getHealth());
  });
  httpAdapter.get('/health/ready', async (_req: any, res: any) => {
    try {
      const ready = await appService.checkReadiness();
      res.json(ready);
    } catch (err: any) {
      res.status(503).json(err?.response || { status: 'error', database: 'disconnected' });
    }
  });

  // Enable graceful shutdown hooks
  app.enableShutdownHooks();

  // Centralized exception handling
  app.useGlobalFilters(new AllExceptionsFilter());

  // Request validation and strict payload sanitization
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  );

  // Swagger API Documentation setup
  const swaggerConfig = new DocumentBuilder()
    .setTitle('KANNIMAR E-Commerce V2 API')
    .setDescription(
      'Production-ready E-Commerce API using Neon PostgreSQL and direct pg driver (zero ORM)',
    )
    .setVersion('2.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT access token',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT ?? 3001;
  await app.listen(port, '0.0.0.0');
  console.log(`Application is running on port ${port} bound to 0.0.0.0`);
  console.log(`Swagger documentation available at /api/docs`);
}

bootstrap();
