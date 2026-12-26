import ClassList from '../models/classList.model.js';
import Course from '../models/course.model.js';
import StopProgress from '../models/stopProgress.model.js';
import User from '../models/usermodel.js';
import AppError from '../utils/error.util.js';
import { EMAIL_PATTERN, normalizeEmail } from '../utils/validate.js';

const MAX_STUDENTS = 500;
const MAX_TEXT_LENGTH = 40_000;
const ADDRESS = /[^\s,;<>()"]+@[^\s,;<>()"]+/g;

async function requireCourse(courseId) {
    if (!(await Course.exists({ _id: courseId }))) {
        throw new AppError('Không tìm thấy khóa học', 404);
    }
}

/**
 * One student per line: an email, with or without a name, as typed or pasted from a spreadsheet.
 * A line that cannot be read stops the whole list, so nobody is left out without being told.
 */
function readStudents(text) {
    const students = new Map();
    let repeated = 0;

    text.split(/\r?\n/).forEach((line, position) => {
        if (!line.trim()) return;
        const found = line.match(ADDRESS) ?? [];
        const email = found.length === 1 ? normalizeEmail(found[0].replace(/\.+$/, '')) : '';
        if (!EMAIL_PATTERN.test(email) || !email.split('@')[1].includes('.')) {
            const problem = found.length > 1 ? 'có nhiều hơn một email' : 'không thấy địa chỉ email hợp lệ';
            throw new AppError(`Dòng ${position + 1}: ${problem}`, 400);
        }

        const name = line
            .replace(found[0], ' ')
            .split(/[\t,;<>"]+/)
            // A column of row numbers is not part of the name.
            .map((part) => part.trim().replace(/^\d+[.)]?(\s+|$)/, ''))
            .filter(Boolean)
            .join(' ')
            .slice(0, 100);

        if (students.has(email)) repeated += 1;
        else students.set(email, { email, name });
    });

    if (students.size > MAX_STUDENTS) {
        throw new AppError(`Danh sách không được quá ${MAX_STUDENTS} học sinh`, 400);
    }
    return { students: [...students.values()], repeated };
}

/** The list, and which of those emails have an account. */
async function describe(list) {
    const students = list?.students ?? [];
    const accounts = await User.find({ email: { $in: students.map((student) => student.email) } }, 'email fullName').lean();
    const byEmail = new Map(accounts.map((account) => [account.email, account.fullName]));

    return {
        restricted: Boolean(list?.restricted),
        students: students.map(({ email, name }) => ({
            email,
            name,
            registered: byEmail.has(email),
            accountName: byEmail.get(email) ?? '',
        })),
    };
}

export const getClassList = async (req, res) => {
    await requireCourse(req.params.courseId);
    const list = await ClassList.findOne({ course: req.params.courseId }).lean();

    res.status(200).json({ success: true, message: 'Đã tải danh sách lớp', ...(await describe(list)) });
};

export const saveClassList = async (req, res) => {
    const { students: text, restricted } = req.body ?? {};
    if (typeof text !== 'string' || typeof restricted !== 'boolean') {
        throw new AppError('Yêu cầu không hợp lệ', 400);
    }
    if (text.length > MAX_TEXT_LENGTH) {
        throw new AppError('Danh sách quá dài', 400);
    }
    const { students, repeated } = readStudents(text);
    if (restricted && !students.length) {
        throw new AppError('Danh sách đang trống: bật giới hạn thì không học sinh nào xem được', 400);
    }
    await requireCourse(req.params.courseId);

    const list = await ClassList.findOneAndUpdate(
        { course: req.params.courseId },
        { $set: { students, restricted } },
        { upsert: true, returnDocument: 'after' }
    ).lean();

    res.status(200).json({
        success: true,
        message: repeated ? `Đã lưu danh sách lớp, bỏ ${repeated} dòng trùng email` : 'Đã lưu danh sách lớp',
        ...(await describe(list)),
    });
};

/**
 * @REMOVE_RECORDS
 * Deletes what one student did in one course: answers, conversations and times, in every lecture.
 */
export const removeStudentRecords = async (req, res) => {
    const { courseId, userId } = req.params;
    const { deletedCount } = await StopProgress.deleteMany({ course: courseId, user: userId });
    if (!deletedCount) {
        throw new AppError('Học sinh này không có dữ liệu trong khóa học', 404);
    }

    res.status(200).json({ success: true, message: 'Đã xóa dữ liệu học tập của học sinh', deleted: deletedCount });
};
