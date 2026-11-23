"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const swagger_1 = require("@nestjs/swagger");
const app_module_1 = require("./app.module");
const app_service_1 = require("./app.service");
const all_exceptions_filter_1 = require("./common/filters/all-exceptions.filter");
const security_headers_middleware_1 = require("./common/middleware/security-headers.middleware");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    const securityHeaders = new security_headers_middleware_1.SecurityHeadersMiddleware();
    app.use(securityHeaders.use.bind(securityHeaders));
    const rawOrigins = process.env.CORS_ALLOWED_ORIGINS ||
        process.env.CORS_ORIGIN ||
        'http://localhost:3000';
    const allowedOrigins = rawOrigins.split(',').map((origin) => origin.trim());
    app.enableCors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
                callback(null, true);
            }
            else {
                callback(new Error(`CORS blocked origin: ${origin}`));
            }
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Idempotency-Key'],
    });
    app.setGlobalPrefix('api', {
        exclude: ['/'],
    });
    const appService = app.get(app_service_1.AppService);
    const httpAdapter = app.getHttpAdapter();
    httpAdapter.get('/health', (_req, res) => {
        res.json(appService.getHealth());
    });
    httpAdapter.get('/health/ready', async (_req, res) => {
        try {
            const ready = await appService.checkReadiness();
            res.json(ready);
        }
        catch (err) {
            res.status(503).json(err?.response || { status: 'error', database: 'disconnected' });
        }
    });
    app.enableShutdownHooks();
    app.useGlobalFilters(new all_exceptions_filter_1.AllExceptionsFilter());
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: {
            enableImplicitConversion: false,
        },
    }));
    const swaggerConfig = new swagger_1.DocumentBuilder()
        .setTitle('KANNIMAR E-Commerce V2 API')
        .setDescription('Production-ready E-Commerce API using Neon PostgreSQL and direct pg driver (zero ORM)')
        .setVersion('2.0.0')
        .addBearerAuth({
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT access token',
    }, 'JWT-auth')
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, swaggerConfig);
    swagger_1.SwaggerModule.setup('api/docs', app, document);
    const port = process.env.PORT ?? 3001;
    await app.listen(port, '0.0.0.0');
    console.log(`Application is running on port ${port} bound to 0.0.0.0`);
    console.log(`Swagger documentation available at /api/docs`);
}
bootstrap();
//# sourceMappingURL=main.js.map