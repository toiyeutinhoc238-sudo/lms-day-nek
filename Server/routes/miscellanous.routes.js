
import { Router } from 'express';

import {
  contactUs,
  listMessages,
  removeMessage,
  systemStatus,
  userStats,
} from '../controllers/miscellaneous.controller.js';
import { authorizedRoles, isLoggedIn } from '../middlewares/auth.middlewares.js';
import { contactLimiter } from '../middlewares/security.middleware.js';

const router = Router();
/**
 * @route POST /contact
 * @description Handles the contact form submission.
 * @access Public
 */
router.route('/contact').post(contactLimiter, contactUs);
/**
 * @route GET /admin/stats/users
 * @description Fetches user statistics for admin.
 * @access Admin only
 */
router
  .route('/admin/stats/users')
  .get(isLoggedIn, authorizedRoles('ADMIN'), userStats);

/**
 * @route GET /admin/status, GET /admin/messages, DELETE /admin/messages/:id
 * @access Admin only
 */
router.get('/admin/status', isLoggedIn, authorizedRoles('ADMIN'), systemStatus);
router.get('/admin/messages', isLoggedIn, authorizedRoles('ADMIN'), listMessages);
router.delete('/admin/messages/:id', isLoggedIn, authorizedRoles('ADMIN'), removeMessage);

export default router;
