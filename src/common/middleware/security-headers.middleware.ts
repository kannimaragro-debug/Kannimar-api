import { Injectable, NestMiddleware } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';

@Injectable()
export class SecurityHeadersMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Prevent MIME-sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Prevent clickjacking by denying iframe embedding
    res.setHeader('X-Frame-Options', 'DENY');

    // Disable deprecated buggy XSS auditor
    res.setHeader('X-XSS-Protection', '0');

    // Control referrer information
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    // Restrict browser features
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

    // Enable HSTS in production / TLS
    if (process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader(
        'Strict-Transport-Security',
        'max-age=31536000; includeSubDomains; preload',
      );
    }

    // Remove identifying headers
    res.removeHeader('X-Powered-By');

    // HTTP Cache-Control Partitioning
    const path = req.path || req.url || '';
    const isPublicCatalog =
      req.method === 'GET' &&
      (path === '/api/products' || path === '/products' || path === '/api/products/' || path === '/products/');

    if (isPublicCatalog) {
      // Public product catalog: 2 minutes fresh, 60s stale-while-revalidate
      res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=60');
    } else {
      // Private, authenticated, cart, checkout, orders, admin, or mutation requests
      // Strict no-store to protect sensitive customer data and prevent shared proxy caching
      res.setHeader(
        'Cache-Control',
        'private, no-cache, no-store, must-revalidate, max-age=0',
      );
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }

    next();
  }
}

