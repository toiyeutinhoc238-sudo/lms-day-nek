import Course from '../models/course.model.js';
import LessonStop from '../models/lessonStop.model.js';
import StopProgress from '../models/stopProgress.model.js';
import AppError from '../utils/error.util.js';
import { requireStrings } from '../utils/validate.js';

// Everything else on a stop is the teacher's and stays on the server.
const STUDENT_FIELDS = 'timeSec reviewFromSec title question';
const OPTIONAL_TEXT = ['learningGoal', 'passCriteria', 'hints'];
const MAX_ANSWER_LENGTH = 2000;

const isTime = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;

async function requireLecture({ courseId, lectureId }) {
    const found = await Course.exists({ _id: courseId, 'lectures._id': lectureId });
    if (!found) {
        throw new AppError('Không tìm thấy bài giảng', 404);
    }
}

async function findStop({ courseId, lectureId, stopId }) {
    const stop = await LessonStop.findOne({ _id: stopId, course: courseId, lectureId });
    if (!stop) {
        throw new AppError('Không tìm thấy điểm dừng', 404);
    }
    return stop;
}

/** The fields a teacher may set, checked. */
function readStop(body) {
    const fields = requireStrings(body, ['title', 'question']);
    for (const field of OPTIONAL_TEXT) {
        const value = body[field] ?? '';
        if (typeof value !== 'string') throw new AppError('Yêu cầu không hợp lệ', 400);
        fields[field] = value;
    }

    const { timeSec, reviewFromSec = null } = body;
    if (!isTime(timeSec)) {
        throw new AppError('Thời điểm dừng không hợp lệ', 400);
    }
    if (reviewFromSec !== null && !(isTime(reviewFromSec) && reviewFromSec < timeSec)) {
        throw new AppError('Mốc xem lại phải nằm trước thời điểm dừng', 400);
    }
    return { ...fields, timeSec, reviewFromSec };
}

/**
 * @LIST_STOPS
 * Teachers get everything. Students get the question, and whether they have answered it.
 */
export const listStops = async (req, res) => {
    await requireLecture(req.params);
    const { courseId, lectureId } = req.params;
    const isAdmin = req.user.role === 'ADMIN';

    const stops = await LessonStop.find({ course: courseId, lectureId })
        .sort({ timeSec: 1, createdAt: 1 })
        .select(isAdmin ? '' : STUDENT_FIELDS)
        .lean();

    if (!isAdmin) {
        const answered = await StopProgress.find(
            { user: req.user.id, stop: { $in: stops.map((stop) => stop._id) }, answeredAt: { $ne: null } },
            'stop'
        ).lean();
        const ids = new Set(answered.map((record) => String(record.stop)));
        for (const stop of stops) stop.answered = ids.has(String(stop._id));
    }

    res.status(200).json({ success: true, message: 'Đã tải điểm dừng', stops });
};

export const createStop = async (req, res) => {
    await requireLecture(req.params);
    const { courseId, lectureId } = req.params;
    const stop = await LessonStop.create({ ...readStop(req.body ?? {}), course: courseId, lectureId });

    res.status(201).json({ success: true, message: 'Đã thêm điểm dừng', stop });
};

export const updateStop = async (req, res) => {
    const stop = await findStop(req.params);
    stop.set(readStop(req.body ?? {}));
    await stop.save();

    res.status(200).json({ success: true, message: 'Đã lưu điểm dừng', stop });
};

export const removeStop = async (req, res) => {
    const stop = await findStop(req.params);
    await stop.deleteOne();

    res.status(200).json({ success: true, message: 'Đã xóa điểm dừng' });
};

/**
 * @OPEN_STOP
 * The video reached the question. Only the first time counts.
 */
export const openStop = async (req, res) => {
    const stop = await findStop(req.params);
    await StopProgress.updateOne(
        { user: req.user.id, stop: stop._id },
        { $setOnInsert: { course: stop.course, lectureId: stop.lectureId, openedAt: new Date() } },
        { upsert: true }
    );

    res.status(200).json({ success: true });
};

/**
 * @ANSWER_STOP
 * Saves the student's first answer. Questions have to be answered in the order the video asks them.
 */
export const answerStop = async (req, res) => {
    const { answer } = requireStrings(req.body, ['answer']);
    if (answer.length > MAX_ANSWER_LENGTH) {
        throw new AppError(`Câu trả lời không được quá ${MAX_ANSWER_LENGTH} ký tự`, 400);
    }

    const stop = await findStop(req.params);
    const earlier = await LessonStop.find(
        { course: stop.course, lectureId: stop.lectureId, timeSec: { $lt: stop.timeSec } },
        '_id'
    ).lean();
    const answeredEarlier = await StopProgress.countDocuments({
        user: req.user.id,
        stop: { $in: earlier.map((item) => item._id) },
        answeredAt: { $ne: null },
    });
    if (answeredEarlier < earlier.length) {
        throw new AppError('Hãy trả lời các câu hỏi trước đó trong video', 409);
    }

    const record = { user: req.user.id, stop: stop._id };
    await StopProgress.updateOne(
        record,
        { $setOnInsert: { course: stop.course, lectureId: stop.lectureId } },
        { upsert: true }
    );
    await StopProgress.updateOne(
        { ...record, answeredAt: null },
        { $set: { answer: answer.trim(), question: stop.question, answeredAt: new Date() } }
    );

    res.status(200).json({ success: true, message: 'Đã lưu câu trả lời' });
};
