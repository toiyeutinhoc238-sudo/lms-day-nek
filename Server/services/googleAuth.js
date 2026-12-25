import { OAuth2Client } from 'google-auth-library';

import env from '../config/env.js';
import AppError from '../utils/error.util.js';

let cachedClientId = '';
let oauthClient = null;

function getClient() {
    const clientId = env.googleClientId;
    if (!clientId) {
        throw new AppError('Đăng nhập Google chưa được cấu hình trên máy chủ', 503);
    }
    if (!oauthClient || cachedClientId !== clientId) {
        oauthClient = new OAuth2Client(clientId);
        cachedClientId = clientId;
    }
    return { client: oauthClient, clientId };
}

const googleAuth = {
    async verifyIdToken(idToken) {
        const { client, clientId } = getClient();
        let payload;
        try {
            const ticket = await client.verifyIdToken({
                idToken,
                audience: clientId,
            });
            payload = ticket.getPayload();
        } catch {
            throw new AppError('Thông tin đăng nhập Google không hợp lệ hoặc đã hết hạn', 401);
        }

        if (!payload?.sub || !payload?.email || !payload?.email_verified) {
            throw new AppError('Email của tài khoản Google chưa được xác minh', 401);
        }

        return {
            googleId: payload.sub,
            email: payload.email.toLowerCase().trim(),
            fullName: (payload.name || payload.email.split('@')[0] || 'Người dùng').trim(),
            avatarUrl: payload.picture || '',
        };
    },
};

export default googleAuth;
