import { Router } from 'express';

import { getClassList, removeStudentRecords, saveClassList } from '../controllers/classList.controllers.js';
import {
    addLectureToCourseById,
    createCourse,
    getAllCourse,
    getLecturesByCourseId,
    removeCourse,
    removeLecture,
    updateCourse,
} from '../controllers/course.controllers.js';
import { listReports, reviewReport } from '../controllers/report.controllers.js';
import {
    answerStop,
    chatStop,
    createStop,
    listResults,
    listStops,
    openStop,
    removeStop,
    reportReply,
    skipStop,
    tryStop,
    updateStop,
} from '../controllers/stop.controllers.js';
import { authorizedRoles, isLoggedIn } from '../middlewares/auth.middlewares.js';
import requireClassMember from '../middlewares/classAccess.middleware.js';
import { uploadImage, uploadVideo } from '../middlewares/multer.middleware.js';
import { chatLimiters } from '../middlewares/security.middleware.js';

const router = Router();
const adminOnly = [isLoggedIn, authorizedRoles('ADMIN')];
// Teachers preview lectures without leaving records among the students' answers.
const studentOnly = [isLoggedIn, authorizedRoles('USER'), requireClassMember];

/**
 * @route GET, POST /course
 * @description List courses (public) or create one (admin)
 */
router.route('/')
    .get(getAllCourse)
    .post(adminOnly, uploadImage('thumbnail'), createCourse);

/**
 * @route GET /course/reports, PUT /course/reports/:recordId/:index
 * @description Chatbot replies that students reported. Declared before /:id, which would match too.
 */
router.get('/reports', adminOnly, listReports);
router.put('/reports/:recordId/:index', adminOnly, reviewReport);

/**
 * @route GET, PUT, DELETE, POST /course/:id
 * @description GET returns the lectures (to the class, if the course has a list); the rest is admin only
 */
router.route('/:id')
    .get(isLoggedIn, requireClassMember, getLecturesByCourseId)
    .put(adminOnly, uploadImage('thumbnail'), updateCourse)
    .delete(adminOnly, removeCourse)
    .post(adminOnly, uploadVideo('lecture'), addLectureToCourseById);

/**
 * @route DELETE /course/:courseId/lectures/:lectureId
 * @description Remove a specific lecture from a course
 * @access Admin only
 */
router.route('/:courseId/lectures/:lectureId')
    .delete(adminOnly, removeLecture);

/**
 * @route /course/:courseId/lectures/:lectureId/stops
 * @description Points where the video stops to ask a question. Teachers manage them; students answer.
 */
router.route('/:courseId/lectures/:lectureId/stops')
    .get(isLoggedIn, requireClassMember, listStops)
    .post(adminOnly, createStop);

router.get('/:courseId/lectures/:lectureId/results', adminOnly, listResults);

// Who the course is for, and deleting what one student did in it.
router.route('/:courseId/class')
    .get(adminOnly, getClassList)
    .put(adminOnly, saveClassList);
router.delete('/:courseId/records/:userId', adminOnly, removeStudentRecords);

router.route('/:courseId/lectures/:lectureId/stops/:stopId')
    .put(adminOnly, updateStop)
    .delete(adminOnly, removeStop);

router.post('/:courseId/lectures/:lectureId/stops/:stopId/open', studentOnly, openStop);
router.put('/:courseId/lectures/:lectureId/stops/:stopId/answer', studentOnly, answerStop);
router.post('/:courseId/lectures/:lectureId/stops/:stopId/chat', studentOnly, chatLimiters, chatStop);
router.post('/:courseId/lectures/:lectureId/stops/:stopId/skip', studentOnly, skipStop);
router.post('/:courseId/lectures/:lectureId/stops/:stopId/report', studentOnly, reportReply);
router.post('/:courseId/lectures/:lectureId/stops/:stopId/try', adminOnly, chatLimiters, tryStop);

export default router;
