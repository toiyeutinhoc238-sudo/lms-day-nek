import mongoose from 'mongoose';

import { createApp } from './app.js';
import connectionToDB from './config/dbConnection.js';
import env from './config/env.js';

if (!env.jwtSecret) {
    console.error('Missing required environment variable: JWT_SECRET (see .env.example)');
    process.exit(1);
}

const optionalFeatures = {
    'Google Sign-In': ['GOOGLE_CLIENT_ID'],
    'File uploads': ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'],
    Email: ['SMTP_HOST', 'SMTP_FROM_EMAIL', 'CONTACT_US_EMAIL'],
};
for (const [feature, variables] of Object.entries(optionalFeatures)) {
    const missing = variables.filter((name) => !process.env[name]);
    if (missing.length) console.warn(`${feature} disabled, not set: ${missing.join(', ')}`);
}
if (env.isProduction && !process.env.FRONTEND_URL && !process.env.RENDER_EXTERNAL_URL) {
    console.warn('FRONTEND_URL is not set: browsers on other origins will be blocked by CORS');
}

// Connect first, so no request is accepted before the database is ready.
await connectionToDB();

const server = createApp().listen(env.port, (error) => {
    if (error) throw error;
    console.log(`App is running at http://localhost:${env.port}`);
});

const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
    });
};
process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
