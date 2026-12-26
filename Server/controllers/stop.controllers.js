import { createHash } from 'crypto';

import ClassList from '../models/classList.model.js';
import Course from '../models/course.model.js';
import LessonStop from '../models/lessonStop.model.js';
import StopProgress from '../models/stopProgress.model.js';
import User from '../models/usermodel.js';
import { aiSettings, AiUnavailableError } from '../services/ai.js';
import { runTurn } from '../services/tutor.js';
import AppError from '../utils/error.util.js';
import { requireStrings } from '../utils/validate.js';

// Everything else on a stop is the teacher's and stays on the server.
const STUDENT_FIELDS = 'timeSec reviewFromSec title question useChatbot';
const OPTIONAL_TEXT = ['learningGoal', 'passCriteria', 'hints'];
const MAX_ANSWER_LENGTH = 2000;
const MAX_MESSAGE_LENGTH = 1000;
const BUSY_MS = 60_000;

// Without a configured service the question falls back to a single saved answer.
const isChatStop = (stop) => Boolean(stop.useChatbot && aiSettings());
const conversation = (record) =>
    (record?.messages ?? []).map(({ role, text, reportedAt }) => ({ role, text, ...(reportedAt && { reported: true }) }));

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
    const { useChatbot = false, maxTurns = 6 } = body;
    if (typeof useChatbot !== 'boolean') {
        throw new AppError('Yêu cầu không hợp lệ', 400);
    }
    if (!Number.isInteger(maxTurns) || maxTurns < 1 || maxTurns > 20) {
        throw new AppError('Số lượt tối đa phải là số nguyên từ 1 đến 20', 400);
    }
    if (useChatbot && !fields.passCriteria.trim()) {
        throw new AppError('Chatbot cần có tiêu chí đạt để chấm', 400);
    }
    return { ...fields, timeSec, reviewFromSec, useChatbot, maxTurns };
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

    for (const stop of stops) {
        stop.chat = isChatStop(stop);
        if (!isAdmin) delete stop.useChatbot;
    }

    res.status(200).json({
        success: true,
        message: 'Đã tải điểm dừng',
        stops,
        ...(isAdmin && { aiReady: Boolean(aiSettings()) }),
    });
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
 * @LIST_RESULTS
 * What students did in one lecture, for the teacher. Only what was recorded: a time that was never
 * measured stays empty.
 */
export const listResults = async (req, res) => {
    await requireLecture(req.params);
    const { courseId, lectureId } = req.params;

    const [stops, records, classList] = await Promise.all([
        LessonStop.find({ course: courseId, lectureId }, 'timeSec title question')
            .sort({ timeSec: 1, createdAt: 1 })
            .lean(),
        StopProgress.find({ course: courseId, lectureId }).sort({ createdAt: 1 }).lean(),
        ClassList.findOne({ course: courseId }).lean(),
    ]);
    const listed = new Map((classList?.students ?? []).map((student) => [student.email, student.name]));
    const accounts = await User.find(
        { $or: [{ _id: { $in: records.map((record) => record.user) } }, { email: { $in: [...listed.keys()] } }] },
        'fullName email'
    ).lean();
    const accountById = new Map(accounts.map((account) => [String(account._id), account]));

    const columns = new Map(stops.map((stop) => [String(stop._id), stop]));
    const students = new Map();
    const results = records.map((record) => {
        const stopId = String(record.stop);
        // Answers to a stop that has since been deleted are still the students' answers.
        if (!columns.has(stopId)) {
            columns.set(stopId, { _id: stopId, timeSec: null, title: 'Điểm dừng đã xóa', question: '', removed: true });
        }
        const column = columns.get(stopId);
        if (column.removed && record.question) column.question = record.question;

        const userId = String(record.user);
        const account = accountById.get(userId);
        students.set(userId, {
            _id: userId,
            // The name on the class list is the one the teacher knows.
            fullName: listed.get(account?.email) || account?.fullName || 'Tài khoản đã xóa',
            email: account?.email ?? '',
            listed: listed.has(account?.email),
            registered: true,
        });

        return {
            student: userId,
            stop: stopId,
            outcome: record.outcome ?? null,
            openedAt: record.openedAt,
            answeredAt: record.answeredAt,
            question: record.question ?? '',
            answer: record.answer ?? '',
            messages: conversation(record),
            model: record.model ?? '',
            promptTokens: record.promptTokens ?? 0,
            completionTokens: record.completionTokens ?? 0,
        };
    });

    // Students on the class list who have not reached a question yet, account or not.
    const present = new Set([...students.values()].map((student) => student.email));
    const accountByEmail = new Map(accounts.map((account) => [account.email, account]));
    for (const [email, name] of listed) {
        if (present.has(email)) continue;
        const account = accountByEmail.get(email);
        // Without an account there is no id; this one stays the same and does not show the email.
        const id = account ? String(account._id) : createHash('sha256').update(email).digest('hex').slice(0, 24);
        students.set(id, {
            _id: id,
            fullName: name || account?.fullName || email,
            email,
            listed: true,
            registered: Boolean(account),
        });
    }

    res.status(200).json({
        success: true,
        message: 'Đã tải kết quả',
        hasClassList: listed.size > 0,
        stops: [...columns.values()],
        students: [...students.values()],
        records: results,
    });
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
    const record = await StopProgress.findOne({ user: req.user.id, stop: stop._id }, 'messages').lean();
    const messages = conversation(record);
    const used = messages.filter((message) => message.role === 'student').length;

    res.status(200).json({ success: true, messages, turnsLeft: Math.max(stop.maxTurns - used, 0) });
};

async function requireEarlierAnswered(userId, stop) {
    const earlier = await LessonStop.find(
        { course: stop.course, lectureId: stop.lectureId, timeSec: { $lt: stop.timeSec } },
        '_id'
    ).lean();
    const answered = await StopProgress.countDocuments({
        user: userId,
        stop: { $in: earlier.map((item) => item._id) },
        answeredAt: { $ne: null },
    });
    if (answered < earlier.length) {
        throw new AppError('Hãy trả lời các câu hỏi trước đó trong video', 409);
    }
}

function readMessage(body) {
    const { message } = requireStrings(body, ['message']);
    if (message.length > MAX_MESSAGE_LENGTH) {
        throw new AppError(`Tin nhắn không được quá ${MAX_MESSAGE_LENGTH} ký tự`, 400);
    }
    return message.trim();
}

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
    if (isChatStop(stop)) {
        throw new AppError('Câu hỏi này trả lời qua chatbot', 409);
    }
    await requireEarlierAnswered(req.user.id, stop);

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

/**
 * @CHAT_STOP
 * One message to the chatbot. The video goes on once the grader passes the student, or after the
 * last allowed turn.
 */
export const chatStop = async (req, res) => {
    const message = readMessage(req.body);
    const stop = await findStop(req.params);
    if (!isChatStop(stop)) {
        throw new AppError('Câu hỏi này không dùng chatbot', 409);
    }
    await requireEarlierAnswered(req.user.id, stop);

    const mine = { user: req.user.id, stop: stop._id };
    await StopProgress.updateOne(
        mine,
        { $setOnInsert: { course: stop.course, lectureId: stop.lectureId } },
        { upsert: true }
    );
    // Claiming the record keeps two quick sends from both using the same turn.
    const now = new Date();
    const record = await StopProgress.findOneAndUpdate(
        { ...mine, answeredAt: null, $or: [{ busyUntil: null }, { busyUntil: { $lt: now } }] },
        { $set: { busyUntil: new Date(now.getTime() + BUSY_MS) } },
        { returnDocument: 'after' }
    );
    if (!record) {
        const done = await StopProgress.exists({ ...mine, answeredAt: { $ne: null } });
        if (done) throw new AppError('Câu hỏi này em đã hoàn thành', 409);
        throw new AppError('Trợ lý đang trả lời tin nhắn trước, em đợi một chút', 429);
    }

    try {
        const history = [...conversation(record), { role: 'student', text: message }];
        const turn = await runTurn(stop, history);

        record.messages.push(
            { role: 'student', text: message, at: now },
            { role: 'tutor', text: turn.reply, at: new Date() }
        );
        record.answer = history[0].text;
        record.question = stop.question;
        record.model = turn.model;
        record.promptTokens += turn.usage.promptTokens;
        record.completionTokens += turn.usage.completionTokens;
        record.aiFailedAt = null;
        record.unsentMessage = undefined;
        if (turn.outcome) {
            record.outcome = turn.outcome;
            record.answeredAt = new Date();
        }

        record.busyUntil = null;
        await record.save();
        res.status(200).json({
            success: true,
            reply: turn.reply,
            replyIndex: record.messages.length - 1,
            outcome: turn.outcome,
            turnsLeft: turn.turnsLeft,
        });
    } catch (error) {
        const failedAi = error instanceof AiUnavailableError;
        await StopProgress.updateOne(mine, {
            $set: { busyUntil: null, ...(failedAi && { aiFailedAt: new Date(), unsentMessage: message }) },
        });
        if (!failedAi) throw error;
        console.warn(`Chatbot: ${error.message}`);
        throw new AppError('Trợ lý AI đang không dùng được', 503);
    }
};

/**
 * @REPORT_REPLY
 * A student flags something the chatbot said, for the teacher to look at.
 */
export const reportReply = async (req, res) => {
    const stop = await findStop(req.params);
    const index = req.body?.index;
    if (!Number.isInteger(index) || index < 0 || index > 100) {
        throw new AppError('Yêu cầu không hợp lệ', 400);
    }

    const reply = { user: req.user.id, stop: stop._id, [`messages.${index}.role`]: 'tutor' };
    const { matchedCount } = await StopProgress.updateOne(
        // Not `null`: on a numbered path that would also match the other messages, which lack the field.
        { ...reply, [`messages.${index}.reportedAt`]: { $exists: false } },
        { $set: { [`messages.${index}.reportedAt`]: new Date() } }
    );
    // Reporting the same reply again changes nothing.
    if (!matchedCount && !(await StopProgress.exists(reply))) {
        throw new AppError('Không tìm thấy câu trả lời để báo cáo', 404);
    }

    res.status(200).json({ success: true, message: 'Đã báo cho thầy cô' });
};

/**
 * @SKIP_STOP
 * Nobody stays locked out of a lecture because the AI service is down or out of its allowance.
 */
export const skipStop = async (req, res) => {
    const stop = await findStop(req.params);
    const record = await StopProgress.findOne({ user: req.user.id, stop: stop._id, answeredAt: null });
    if (!record?.aiFailedAt) {
        throw new AppError('Chỉ bỏ qua được khi trợ lý AI đang lỗi', 409);
    }

    record.messages.push({ role: 'student', text: record.unsentMessage, at: record.aiFailedAt });
    record.answer = record.messages.find((item) => item.role === 'student').text;
    record.question = stop.question;
    record.outcome = 'ungraded';
    record.answeredAt = new Date();
    record.unsentMessage = undefined;
    await record.save();

    res.status(200).json({ success: true, outcome: record.outcome });
};

/**
 * @TRY_STOP
 * A teacher talks to the chatbot to check their criteria and hints. Nothing is saved.
 */
export const tryStop = async (req, res) => {
    const stop = await findStop(req.params);
    const history = req.body?.messages;
    const valid =
        Array.isArray(history) &&
        history.length > 0 &&
        history.length <= 40 &&
        history.every(
            (item) =>
                ['student', 'tutor'].includes(item?.role) &&
                typeof item.text === 'string' &&
                item.text.trim() &&
                item.text.length <= 2000
        ) &&
        history.at(-1).role === 'student';
    if (!valid) throw new AppError('Yêu cầu không hợp lệ', 400);
    if (!stop.passCriteria) throw new AppError('Chatbot cần có tiêu chí đạt để chấm', 400);

    try {
        const turn = await runTurn(stop, history.map(({ role, text }) => ({ role, text })));
        res.status(200).json({
            success: true,
            reply: turn.reply,
            outcome: turn.outcome,
            turnsLeft: turn.turnsLeft,
            reason: turn.reason,
            usage: turn.usage,
        });
    } catch (error) {
        if (!(error instanceof AiUnavailableError)) throw error;
        // The teacher is the one who can fix it, so they are told what went wrong.
        throw new AppError(error.message, 503);
    }
};
