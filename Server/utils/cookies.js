import env from '../config/env.js';

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// Same-origin deployment (single Render Web Service) works with SameSite=Lax and avoids
// third-party cookie blocking. Set CROSS_SITE_COOKIES=true only if Client and API live on different sites.
const options = () => ({
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction && process.env.CROSS_SITE_COOKIES === 'true' ? 'none' : 'lax',
});

export const setAuthCookie = (res, user) => {
    res.cookie('token', user.generateJWTToken(), { ...options(), maxAge: SEVEN_DAYS });
};

// The attributes must match those used to set the cookie, or browsers ignore the removal.
export const clearAuthCookie = (res) => {
    res.clearCookie('token', options());
};
