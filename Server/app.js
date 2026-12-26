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
import fileRoutes from './routes/file.routes.js';
import miscRoutes from './routes/miscellanous.routes.js';
import userRoutes from './routes/user.Routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(__dirname, '..', 'Client', 'dist');

// Password reset tokens travel in the URL (the API and the page) and must not end up in the logs.
morgan.token('url', (req) => req.originalUrl.replace(/(\/(?:user\/reset|reset-password)\/)[^/?]+/i, '$1[redacted]'));

/**
 * Serves the built React app. Vite puts a content hash in the name of every file under assets/,
 * so browsers may keep those. index.html names them and has to be checked on every visit, or
 * returning visitors keep running the previous deployment.
 */
export function serveClient(app, distDir) {
    app.use('/assets', express.static(path.join(distDir, 'assets'), { maxAge: '1y', immutable: true }));
    app.use(
        express.static(distDir, {
            maxAge: '1d',
            setHeaders: (res, filePath) => {
                if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
            },
        })
    );
    // Any other path is a page of the app. A missing asset is not: answering it with index.html
    // would hand the browser HTML where it asked for a script.
    app.get(/^(?!\/(?:api|assets)(?:\/|$)).*/, (_req, res) => {
        res.set('Cache-Control', 'no-cache').sendFile(path.join(distDir, 'index.html'));
    });
}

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
                    // YouTube lectures: its player API, and the player on the privacy-enhanced domain.
                    scriptSrc: [
                        "'self'",
                        'https://accounts.google.com/gsi/client',
                        'https://www.youtube.com/iframe_api',
                        'https://www.youtube.com/s/player/',
                    ],
                    frameSrc: ["'self'", 'https://accounts.google.com/gsi/', 'https://www.youtube-nocookie.com'],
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
    app.use('/api/v1/files', fileRoutes);
    app.use('/api/v1/course', courseRoutes);
    app.use('/api/v1', miscRoutes);

    // Serve the built React SPA when deployed as a single Render Web Service.
    if (env.nodeEnv !== 'test' && fs.existsSync(path.join(clientDistDir, 'index.html'))) {
        serveClient(app, clientDistDir);
    }

    app.use((_req, res) => {
        res.status(404).json({ success: false, message: 'Không tìm thấy đường dẫn' });
    });
    app.use(errorMiddleware);

    return app;
}
