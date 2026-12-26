import Course from '../models/course.model.js';
import LessonStop from '../models/lessonStop.model.js';
import StopProgress from '../models/stopProgress.model.js';
import AppError from '../utils/error.util.js';

const MAX_REPORTS = 100;
const waiting = (message) => Boolean(message.reportedAt && !message.reviewedAt);

/**
 * @LIST_REPORTS
 * Chatbot replies students have reported and no teacher has looked at, newest first.
 * No names: the teacher can open the lecture's results to see who it was.
 */
export const listReports = async (_req, res) => {
    const records = await StopProgress.find({ messages: { $elemMatch: { reportedAt: { $ne: null }, reviewedAt: null } } })
        .sort({ updatedAt: -1 })
        .limit(MAX_REPORTS)
        .lean();

    const [courses, stops] = await Promise.all([
        Course.find({ _id: { $in: records.map((record) => record.course) } }, 'title lectures._id lectures.title').lean(),
        LessonStop.find({ _id: { $in: records.map((record) => record.stop) } }, 'title question').lean(),
    ]);
    const byId = (items) => new Map(items.map((item) => [String(item._id), item]));
    const courseById = byId(courses);
    const stopById = byId(stops);

    const reports = records.flatMap((record) => {
        const course = courseById.get(String(record.course));
        const lecture = course?.lectures.find((item) => String(item._id) === String(record.lectureId));
        const stop = stopById.get(String(record.stop));

        return record.messages.flatMap((message, index) =>
            waiting(message)
                ? {
                      record: record._id,
                      index,
                      reportedAt: message.reportedAt,
                      reply: message.text,
                      // What the student had just written.
                      said: record.messages[index - 1]?.text ?? '',
                      question: record.question || stop?.question || '',
                      stopTitle: stop?.title ?? 'Điểm dừng đã xóa',
                      course: course ? { _id: course._id, title: course.title } : null,
                      lecture: lecture ? { _id: lecture._id, title: lecture.title } : null,
                  }
                : []
        );
    });
    reports.sort((a, b) => b.reportedAt - a.reportedAt);

    res.status(200).json({ success: true, message: 'Đã tải báo cáo', reports });
};

export const reviewReport = async (req, res) => {
    const index = Number(req.params.index);
    if (!Number.isInteger(index) || index < 0) throw new AppError('Yêu cầu không hợp lệ', 400);

    const { matchedCount } = await StopProgress.updateOne(
        { _id: req.params.recordId, [`messages.${index}.reportedAt`]: { $exists: true } },
        { $set: { [`messages.${index}.reviewedAt`]: new Date() } }
    );
    if (!matchedCount) throw new AppError('Không tìm thấy báo cáo', 404);

    res.status(200).json({ success: true, message: 'Đã đánh dấu là đã xem' });
};
