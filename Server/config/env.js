import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const toList = (value) => (value || '').split(',').map((item) => item.trim()).filter(Boolean);

const toOrigin = (url) => {
    try {
        return new URL(url).origin;
    } catch {
        return null;
    }
};

/**
 * @env - Typed access to environment variables.
 * Values are read lazily so that tests can change them at runtime.
 */
const env = {
    get nodeEnv() {
        return process.env.NODE_ENV || 'production';
    },
    // Anything that is not explicitly development or test gets the strict production behaviour.
    get isProduction() {
        return !['development', 'test'].includes(this.nodeEnv);
    },
    get isDevelopment() {
        return this.nodeEnv === 'development';
    },
    get port() {
        return Number(process.env.PORT) || 5000;
    },
    get mongoUrl() {
        return process.env.MONGODB_URL || 'mongodb://localhost:27017/my_database';
    },
    get jwtSecret() {
        return process.env.JWT_SECRET;
    },
    get jwtExpiry() {
        return process.env.JWT_EXPIRY || '7d';
    },
    get frontendUrl() {
        return (process.env.FRONTEND_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/+$/, '');
    },
    get allowedOrigins() {
        const urls = [this.frontendUrl, process.env.RENDER_EXTERNAL_URL, ...toList(process.env.CORS_ORIGINS)];
        if (!this.isProduction) {
            urls.push('http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173', `http://localhost:${this.port}`);
        }
        return new Set(urls.map(toOrigin).filter(Boolean));
    },
    get googleClientId() {
        return (process.env.GOOGLE_CLIENT_ID || '').trim();
    },
    get adminEmails() {
        return new Set(toList(process.env.ADMIN_EMAILS).map((email) => email.toLowerCase()));
    },
    // Number of reverse proxies in front of the app. Needed to rate limit by the real client IP.
    get trustProxy() {
        const value = process.env.TRUST_PROXY;
        if (value) return Number(value);
        return this.isProduction ? 1 : 0;
    },
};

export default env;
