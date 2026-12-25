import Course from '../models/course.model.js';
import User from '../models/usermodel.js';
import mailer from '../services/mailer.js';
import AppError from '../utils/error.util.js';
import { EMAIL_PATTERN, escapeHtml, requireStrings } from '../utils/validate.js';

/**
 * @CONTACT_US
 * Handles the submission of the "Contact Us" form by the user.
 * Sends an email to the admin with the user's details.
 */
export const contactUs = async (req, res) => {
    const { name, email, message } = requireStrings(req.body, ['name', 'email', 'message']);

    if (!EMAIL_PATTERN.test(email)) {
        throw new AppError('Please enter a valid email address', 400);
    }
    if (name.length > 100 || email.length > 254 || message.length > 2000) {
        throw new AppError('Your message is too long', 400);
    }
    if (!process.env.CONTACT_US_EMAIL) {
        throw new AppError('The contact form is not configured on this server', 503);
    }

    // Visitor input is escaped: it must not be able to inject links or markup into the admin's inbox.
    const html = `<p>${escapeHtml(name)} - ${escapeHtml(email)}</p>
        <p>${escapeHtml(message).replace(/\n/g, '<br />')}</p>`;

    try {
        await mailer.send({
            to: process.env.CONTACT_US_EMAIL,
            replyTo: email,
            subject: 'Contact Us Form',
            html,
        });
    } catch (error) {
        console.error('Could not send the contact form email:', error.message);
        throw new AppError('Could not send your message, please try again later', 502);
    }

    res.status(200).json({
        success: true,
        message: 'Your request has been submitted successfully',
    });
};

/**
 * @USER_STATS
 * Fetches the statistics of the users (total users and active subscribers).
 */
export const userStats = async (_req, res) => {
    const [allUsersCount, adminUsersCount, googleUsersCount, totalCoursesCount] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: 'ADMIN' }),
        User.countDocuments({ authProvider: 'google' }),
        Course.countDocuments(),
    ]);

    res.status(200).json({
        success: true,
        message: 'All registered users count',
        allUsersCount,
        adminUsersCount,
        googleUsersCount,
        totalCoursesCount,
        subscribedUsersCount: allUsersCount,
    });
};
