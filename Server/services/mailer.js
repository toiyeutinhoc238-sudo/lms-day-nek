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
        });
    }
    return transporter;
}

/**
 * @mailer - Outgoing email over SMTP.
 */
const mailer = {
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
