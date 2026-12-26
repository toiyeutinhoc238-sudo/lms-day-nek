import mongoose from 'mongoose';

import { createApp } from './app.js';
import connectionToDB from './config/dbConnection.js';
import env from './config/env.js';
import keepAlive from './services/keepAlive.js';
import mailer from './services/mailer.js';
import { cloudinaryConfigured } from './services/media.js';

if (!env.jwtSecret) {
    console.error('Missing required environment variable: JWT_SECRET (see .env.example)');
    process.exit(1);
}

const optionalFeatures = {
    'Google Sign-In': ['GOOGLE_CLIENT_ID'],
    Email: ['SMTP_HOST', 'SMTP_FROM_EMAIL', 'CONTACT_US_EMAIL'],
};
for (const [feature, variables] of Object.entries(optionalFeatures)) {
    const missing = variables.filter((name) => !process.env[name]);
    if (missing.length) console.warn(`${feature} disabled, not set: ${missing.join(', ')}`);
}
if (!cloudinaryConfigured()) {
    console.log('Cloudinary is not configured: uploaded files are kept in MongoDB');
}
if (mailer.portMayBeBlocked()) {
    console.warn('Render free services block SMTP ports 25, 465 and 587: use SMTP_PORT=2525 if your provider offers it');
}
if (env.isProduction && !process.env.FRONTEND_URL && !process.env.RENDER_EXTERNAL_URL) {
    console.warn('FRONTEND_URL is not set: browsers on other origins will be blocked by CORS');
}

let server;
let stopping = false;

function shutdown(reason, exitCode = 0) {
    if (stopping) return;
    stopping = true;
    console.log(`${reason}: shutting down`);
    if (!server) process.exit(exitCode);

    // Slow clients must not keep a process that is being replaced alive for ever.
    setTimeout(() => process.exit(exitCode), 10_000).unref();
    server.close(async () => {
        await mongoose.disconnect().catch(() => {});
        process.exit(exitCode);
    });
}

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
// A forgotten rejection in background work is a bug to log, not a reason to drop every visitor.
process.on('unhandledRejection', (reason) => console.error('Unhandled promise rejection:', reason));
// After an uncaught exception the state is unknown: exit so that the host starts a fresh process.
process.on('uncaughtException', (error) => {
    console.error('Uncaught exception:', error);
    shutdown('uncaughtException', 1);
});

// Connect first, so no request is accepted before the database is ready.
await connectionToDB();

server = createApp().listen(env.port, (error) => {
    if (error) throw error;
    console.log(`App is running at http://localhost:${env.port}`);
});

// Render tells a service its public address. KEEP_ALIVE=false lets a free service sleep again,
// for example when several of them have to share the monthly free hours.
if (process.env.RENDER_EXTERNAL_URL && process.env.KEEP_ALIVE !== 'false') {
    const url = new URL('/ping', process.env.RENDER_EXTERNAL_URL).href;
    keepAlive(url);
    console.log(`Keep-alive: requesting ${url} every 5 minutes`);
}

// Longer than the idle timeout of the proxy in front (Render). Otherwise the proxy reuses a
// connection this server has just closed, and visitors see an occasional 502.
server.keepAliveTimeout = 120_000;
server.headersTimeout = 125_000;
// Room for a lecture video on a slow connection (Node's default is five minutes).
server.requestTimeout = 15 * 60_000;
