import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { env, isDatabaseConfigured } from './server/config/env.ts';
import { closeDbPool, verifyDatabaseRuntimeSecurity } from './server/db/pool.ts';
import { parseCookiesMiddleware } from './server/middleware/cookies.ts';
import { adminUsersRouter } from './server/routes/adminUsers.routes.ts';
import { authRouter } from './server/routes/auth.routes.ts';
import { healthRouter } from './server/routes/health.routes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface CreateServerOptions {
  skipDatabaseStartupCheck?: boolean;
}

export async function createServer(options: CreateServerOptions = {}) {
  if (!options.skipDatabaseStartupCheck) {
    if (isDatabaseConfigured()) {
      try {
        const result = await verifyDatabaseRuntimeSecurity();
        console.log(
          `[db] Verified restricted runtime role "${result.sessionUser}" (RLS target "${result.applicationRole}" on "${result.databaseName}").`
        );
      } catch (err) {
        await closeDbPool().catch(() => undefined);
        const safeMessage =
          err instanceof Error
            ? err.message
            : 'Database startup verification failed.';
        if (env.requireDbOnStartup) {
          throw new Error(safeMessage);
        }
        console.error(
          `[db] ${safeMessage} Backend database queries remain disabled until fixed.`
        );
      }
    } else if (env.requireDbOnStartup) {
      throw new Error(
        'DATABASE_URL is required when REQUIRE_DB_ON_STARTUP=true.'
      );
    } else {
      console.warn(
        '[db] DATABASE_URL is not configured; backend database connectivity remains disabled until configured.'
      );
    }
  }

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers for API and SPA responses
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Strict origin-allowlisted CORS (never wildcard '*' with credentials)
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const originHeader = req.headers.origin;
    if (typeof originHeader === 'string' && originHeader.trim()) {
      try {
        const requestOrigin = new URL(originHeader.trim()).origin;
        const host = req.headers['x-forwarded-host'] || req.headers.host;
        const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
        const sameOrigin =
          typeof host === 'string' && host.trim()
            ? requestOrigin ===
              `${String(proto).split(',')[0].trim()}://${host.split(',')[0].trim()}`
            : false;

        if (sameOrigin || env.allowedOrigins.includes(requestOrigin)) {
          res.setHeader('Access-Control-Allow-Origin', requestOrigin);
          res.setHeader('Vary', 'Origin');
          res.setHeader('Access-Control-Allow-Credentials', 'true');
          res.setHeader(
            'Access-Control-Allow-Methods',
            'GET, POST, PATCH, PUT, DELETE, OPTIONS'
          );
          res.setHeader(
            'Access-Control-Allow-Headers',
            'Content-Type, Authorization, X-CSRF-Token'
          );
        } else if (req.method === 'OPTIONS') {
          res.status(403).json({ error: 'CORS origin denied.' });
          return;
        }
      } catch {
        if (req.method === 'OPTIONS') {
          res.status(403).json({ error: 'Invalid CORS origin.' });
          return;
        }
      }
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  app.use(express.json({ limit: '100kb' }));
  app.use(parseCookiesMiddleware);

  // API routes
  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminUsersRouter);

  // Unknown /api/* routes return JSON 404 rather than falling through to SPA HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Mount Vite middleware in development; serve built `dist/` assets in production
  if (!env.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) {
        res.status(503).send('Production build not found. Run npm run build.');
        return;
      }
      res.sendFile(indexPath);
    });
  }

  // Centralized error handler (never leaks internal stack traces in responses)
  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      console.error('[server] Unhandled error:', err);
      if (res.headersSent) return;
      res.status(500).json({ error: 'Internal server error.' });
    }
  );

  return app;
}

const isDirectEntry = (() => {
  if (!process.argv[1]) return false;
  try {
    return (
      fs.realpathSync(path.resolve(process.argv[1])) ===
      fs.realpathSync(path.resolve(__filename))
    );
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(__filename);
  }
})();

if (isDirectEntry) {
  createServer()
    .then((app) => {
      const server = app.listen(env.port, '0.0.0.0', () => {
        console.log(
          `VIRELEO server listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`
        );
      });

      const shutdown = () => {
        server.close(() => {
          closeDbPool()
            .catch(() => undefined)
            .finally(() => process.exit(0));
        });
      };

      process.on('SIGTERM', shutdown);
      process.on('SIGINT', shutdown);
    })
    .catch((err) => {
      console.error(
        '[server] Failed to start:',
        err instanceof Error ? err.message : err
      );
      process.exit(1);
    });
}
