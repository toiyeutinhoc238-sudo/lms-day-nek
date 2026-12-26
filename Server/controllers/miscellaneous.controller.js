import env from '../config/env.js';
import ContactMessage from '../models/contactMessage.model.js';
import Course from '../models/course.model.js';
import User from '../models/usermodel.js';
import { aiSettings } from '../services/ai.js';
import { storageLimitBytes, storedBytes, videoTrafficBytes, videoTrafficLimitBytes } from '../services/fileStore.js';
import mailer from '../services/mailer.js';
import { cloudinaryConfigured } from '../services/media.js';
import AppError from '../utils/error.util.js';
import { EMAIL_PATTERN, escapeHtml, requireStrings } from '../utils/validate.js';

/**
 * @CONTACT_US
 * Keeps the message for the teachers' dashboard, and also emails it when mail is set up, so the
 * form works with or without email.
 */
export const contactUs = async (req, res) => {
    const { name, email, message } = requireStrings(req.body, ['name', 'email', 'message']);

    if (!EMAIL_PATTERN.test(email)) {
        throw new AppError('Vui lòng nhập địa chỉ email hợp lệ', 400);
    }
    if (name.length > 100 || email.length > 254 || message.length > 2000) {
        throw new AppError('Nội dung quá dài', 400);
    }
    await ContactMessage.create({ name: name.trim(), email: email.trim(), message: message.trim() });

    // Visitor input is escaped: it must not be able to inject links or markup into the admin's inbox.
    const html = `<p>${escapeHtml(name)} - ${escapeHtml(email)}</p>
        <p>${escapeHtml(message).replace(/\n/g, '<br />')}</p>`;

    if (mailer.configured() && process.env.CONTACT_US_EMAIL) {
        // Not awaited: the message is already saved, and a slow mail server is not the visitor's problem.
        mailer
            .send({ to: process.env.CONTACT_US_EMAIL, replyTo: email, subject: 'Tin nhắn từ trang Liên hệ', html })
            .catch((error) => console.error('Could not email the contact message:', error.message));
    }

    res.status(200).json({
        success: true,
        message: 'Tin nhắn của bạn đã được gửi',
    });
};

/**
 * @USER_STATS
 * Fetches the statistics of the users (total users and active subscribers).
 */
/** @LIST_MESSAGES - Messages from the contact page, newest first. */
export const listMessages = async (_req, res) => {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(100).lean();
    res.status(200).json({ success: true, messages });
};

export const removeMessage = async (req, res) => {
    const message = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!message) {
        throw new AppError('Không tìm thấy tin nhắn', 404);
    }
    res.status(200).json({ success: true, message: 'Đã xóa tin nhắn' });
};

/** @SYSTEM_STATUS - Which outside services this server can use, so problems can be seen coming. */
export const systemStatus = async (_req, res) => {
    res.status(200).json({
        success: true,
        files: cloudinaryConfigured()
            ? { provider: 'cloudinary' }
            : {
                  provider: 'database',
                  usedBytes: await storedBytes(),
                  limitBytes: storageLimitBytes(),
                  videoTraffic: { usedBytes: await videoTrafficBytes(), limitBytes: videoTrafficLimitBytes() },
              },
        email: { configured: mailer.configured(), portMayBeBlocked: mailer.portMayBeBlocked() },
        google: { configured: Boolean(env.googleClientId) },
        ai: { configured: Boolean(aiSettings()) },
    });
};

export const userStats = async (_req, res) => {
    const [allUsersCount, adminUsersCount, googleUsersCount, totalCoursesCount] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: 'ADMIN' }),
        User.countDocuments({ authProvider: 'google' }),
        Course.countDocuments(),
    ]);

    res.status(200).json({
        success: true,
        message: 'Số liệu người dùng',
        allUsersCount,
        adminUsersCount,
        googleUsersCount,
        totalCoursesCount,
        subscribedUsersCount: allUsersCount,
    });
};
