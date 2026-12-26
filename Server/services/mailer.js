import nodemailer from 'nodemailer';

import AppError from '../utils/error.util.js';

let transporter;

function getTransporter() {
    if (!transporter) {
        const { SMTP_HOST, SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD } = process.env;
        if (!SMTP_HOST) {
            throw new AppError('Chức năng gửi email chưa được cấu hình trên máy chủ', 503);
        }
        const port = Number(SMTP_PORT) || 587;
        transporter = nodemailer.createTransport({
            host: SMTP_HOST,
            port,
            secure: port === 465, // other ports upgrade with STARTTLS
            auth: { user: SMTP_USERNAME, pass: SMTP_PASSWORD },
            // Some hosts block mail ports without refusing: do not keep a visitor waiting for minutes.
            connectionTimeout: 10_000,
            greetingTimeout: 10_000,
            socketTimeout: 20_000,
        });
    }
    return transporter;
}

// Render's free web services cannot reach these (since September 2025); 2525 still works.
const BLOCKED_ON_RENDER_FREE = [25, 465, 587];

/**
 * @mailer - Outgoing email over SMTP.
 */
const mailer = {
    configured: () => Boolean(process.env.SMTP_HOST),
    portMayBeBlocked: () =>
        Boolean(process.env.RENDER && process.env.SMTP_HOST) &&
        BLOCKED_ON_RENDER_FREE.includes(Number(process.env.SMTP_PORT) || 587),
    async send({ to, subject, html, replyTo }) {
        await getTransporter().sendMail({
            from: process.env.SMTP_FROM_EMAIL,
            to,
            replyTo,
            subject,
            html,
        });
    },
};

export default mailer;
