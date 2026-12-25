import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import env from './config/env.js';
import errorMiddleware from './middlewares/error.middleware.js';
import { originGuard } from './middlewares/security.middleware.js';
import courseRoutes from './routes/course.Routes.js';
import miscRoutes from './routes/miscellanous.routes.js';
import userRoutes from './routes/user.Routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(__dirname, '..', 'Client', 'dist');

// Password reset tokens travel in the URL and must not end up in the logs.
morgan.token('url', (req) => req.originalUrl.replace(/(\/user\/reset\/)[^/?]+/i, '$1[redacted]'));

export function createApp() {
    const app = express();
    const allowedOrigins = env.allowedOrigins;

    app.set('trust proxy', env.trustProxy);
    app.use(
        helmet({
            crossOriginEmbedderPolicy: false,
            crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
            referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
            contentSecurityPolicy: {
                directives: {
                    defaultSrc: ["'self'"],
                    scriptSrc: ["'self'", 'https://accounts.google.com/gsi/client'],
                    frameSrc: ["'self'", 'https://accounts.google.com/gsi/'],
                    connectSrc: ["'self'", 'https://accounts.google.com/gsi/'],
                    styleSrc: ["'self'", "'unsafe-inline'", 'https://accounts.google.com/gsi/style'],
                    imgSrc: [
                        "'self'",
                        'data:',
                        'blob:',
                        'https://res.cloudinary.com',
                        'https://lh3.googleusercontent.com',
                        'https://*.googleusercontent.com',
                    ],
                    mediaSrc: ["'self'", 'blob:', 'https://res.cloudinary.com'],
                },
            },
        })
    );
    app.use(compression());
    app.use(
        cors({
            origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
            credentials: true,
        })
    );
    if (env.nodeEnv !== 'test') {
        app.use(morgan(env.isProduction ? 'combined' : 'dev'));
    }

    app.use(originGuard(allowedOrigins));
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(cookieParser());

    app.get('/ping', (_req, res) => {
        res.send('Pong');
    });

    app.use('/api/v1/user', userRoutes);
    app.use('/api/v1/course', courseRoutes);
    app.use('/api/v1', miscRoutes);

    // Serve the built React SPA when deployed as a single Render Web Service.
    if (env.nodeEnv !== 'test' && fs.existsSync(path.join(clientDistDir, 'index.html'))) {
        app.use(express.static(clientDistDir, { maxAge: '1d' }));
        app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
            res.sendFile(path.join(clientDistDir, 'index.html'));
        });
    }

    app.use((_req, res) => {
        res.status(404).json({ success: false, message: 'Không tìm thấy đường dẫn' });
    });
    app.use(errorMiddleware);

    return app;
}
