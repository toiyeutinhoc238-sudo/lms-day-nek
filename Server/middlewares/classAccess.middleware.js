import ClassList from '../models/classList.model.js';
import User from '../models/usermodel.js';
import AppError from '../utils/error.util.js';

/** Keeps a course with a class list to the students on it. Goes after isLoggedIn. */
const requireClassMember = async (req, _res, next) => {
    if (req.user.role !== 'ADMIN') {
        const course = req.params.courseId ?? req.params.id;
        if (await ClassList.exists({ course, restricted: true })) {
            const { email } = await User.findById(req.user.id, 'email').lean();
            if (!(await ClassList.exists({ course, 'students.email': email }))) {
                throw new AppError(
                    'Khóa học này chỉ dành cho học sinh trong danh sách lớp. Nếu em thuộc lớp này, hãy nhờ thầy cô thêm đúng email em đang đăng nhập.',
                    403
                );
            }
        }
    }
    next();
};

export default requireClassMember;
