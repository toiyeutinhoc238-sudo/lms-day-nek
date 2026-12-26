import Course from '../models/course.model.js';
import ClassList from '../models/classList.model.js';
import LessonStop from '../models/lessonStop.model.js';
import media from '../services/media.js';
import AppError from '../utils/error.util.js';
import { requireStrings } from '../utils/validate.js';
import { youTubeId, youTubeLecture } from '../utils/youtube.js';

// The only fields a client may set; lectures and counters are managed by the server.
const COURSE_FIELDS = ['title', 'description', 'category', 'createdBy'];

async function findCourse(id, projection) {
    const course = await Course.findById(id).select(projection);
    if (!course) {
        throw new AppError('Không tìm thấy khóa học', 404);
    }
    return course;
}

/**
 * @GET_ALL_COURSES
 * Fetches all courses excluding lectures.
 */
export const getAllCourse = async (_req, res) => {
    const courses = await Course.find().select('-lectures').lean();
    res.status(200).json({
        success: true,
        message: 'Danh sách khóa học',
        courses,
    });
};

/**
 * @GET_LECTURES_BY_COURSE_ID
 * Fetches lectures for a specific course.
 */
export const getLecturesByCourseId = async (req, res) => {
    const course = await findCourse(req.params.id, 'lectures');
    res.status(200).json({
        success: true,
        message: 'Đã tải bài giảng',
        lectures: course.lectures,
    });
};

/**
 * @CREATE_COURSE
 * Creates a new course and uploads its thumbnail image.
 */
export const createCourse = async (req, res) => {
    const fields = requireStrings(req.body, COURSE_FIELDS);
    if (!req.file) {
        throw new AppError('Vui lòng chọn ảnh bìa', 400);
    }

    const course = new Course({ ...fields, thumbnail: { public_id: 'pending', secure_url: 'pending' } });
    await course.validate(); // reject bad input before anything is uploaded

    course.thumbnail = await media.uploadImage(req.file.path);
    try {
        await course.save();
    } catch (error) {
        await media.destroy(course.thumbnail.public_id);
        throw error;
    }

    res.status(201).json({
        success: true,
        message: 'Tạo khóa học thành công',
        course,
    });
};

/**
 * @UPDATE_COURSE_BY_ID
 * Updates an existing course by ID, optionally replacing its thumbnail.
 */
export const updateCourse = async (req, res) => {
    const course = await findCourse(req.params.id);

    for (const field of COURSE_FIELDS) {
        if (req.body?.[field] !== undefined) {
            course[field] = requireStrings(req.body, [field])[field];
        }
    }
    await course.validate();

    let previousThumbnail = null;
    if (req.file) {
        previousThumbnail = course.thumbnail?.public_id;
        course.thumbnail = await media.uploadImage(req.file.path);
    }
    await course.save();

    if (previousThumbnail) await media.destroy(previousThumbnail);

    res.status(200).json({
        success: true,
        message: 'Cập nhật khóa học thành công',
        course,
    });
};

/**
 * @DELETE_COURSE_BY_ID
 * Deletes a course and its files.
 */
export const removeCourse = async (req, res) => {
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) {
        throw new AppError('Không tìm thấy khóa học', 404);
    }

    await LessonStop.deleteMany({ course: course._id });
    await ClassList.deleteOne({ course: course._id });
    await Promise.all([
        media.destroy(course.thumbnail?.public_id),
        ...course.lectures.map((item) => media.destroy(item.lecture?.public_id, 'video')),
    ]);

    res.status(200).json({
        success: true,
        message: 'Đã xóa khóa học',
    });
};

/**
 * @ADD_LECTURE
 * Adds a lecture to a course: an uploaded video, or the address of one on YouTube.
 */
export const addLectureToCourseById = async (req, res) => {
    const { title, description } = requireStrings(req.body, ['title', 'description']);
    const link = typeof req.body.youtubeUrl === 'string' ? req.body.youtubeUrl.trim() : '';
    if (Boolean(req.file) === Boolean(link)) {
        throw new AppError('Vui lòng chọn một video để tải lên, hoặc dán link YouTube', 400);
    }
    const youtube = link && youTubeId(link);
    if (link && !youtube) {
        throw new AppError('Link YouTube không hợp lệ', 400);
    }
    await findCourse(req.params.id, '_id'); // do not upload for a course that does not exist

    const video = youtube ? youTubeLecture(youtube) : await media.uploadVideo(req.file.path);

    // Atomic, so two uploads finishing at the same time cannot overwrite each other.
    const course = await Course.findByIdAndUpdate(
        req.params.id,
        { $push: { lectures: { title, description, lecture: video } }, $inc: { numberOfLectures: 1 } },
        { returnDocument: 'after', runValidators: true }
    );
    if (!course) {
        await media.destroy(video.public_id, 'video');
        throw new AppError('Không tìm thấy khóa học', 404);
    }

    res.status(200).json({
        success: true,
        message: 'Thêm bài giảng thành công',
        course,
        lectures: course.lectures,
    });
};

/**
 * @REMOVE_LECTURE
 * Removes a lecture from a course by its ID and deletes the video from Cloudinary.
 */
export const removeLecture = async (req, res) => {
    const { courseId, lectureId } = req.params;

    const course = await findCourse(courseId, 'lectures');
    const lecture = course.lectures.id(lectureId);
    if (!lecture) {
        throw new AppError('Không tìm thấy bài giảng', 404);
    }

    await Course.updateOne(
        { _id: courseId, 'lectures._id': lectureId },
        { $pull: { lectures: { _id: lectureId } }, $inc: { numberOfLectures: -1 } }
    );
    await LessonStop.deleteMany({ course: courseId, lectureId });
    await media.destroy(lecture.lecture?.public_id, 'video');

    res.status(200).json({
        success: true,
        message: 'Đã xóa bài giảng',
    });
};
