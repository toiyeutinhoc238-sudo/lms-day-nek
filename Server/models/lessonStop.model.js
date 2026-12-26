import { model, Schema } from 'mongoose';

const text = (label, maxLength) => ({
    type: String,
    default: '',
    trim: true,
    maxLength: [maxLength, `${label} không được quá ${maxLength} ký tự`],
});

/**
 * A point where a lecture video stops and asks the student a question.
 * Kept apart from the course: `learningGoal`, `passCriteria` and `hints` are the teacher's notes
 * and must never be sent to a student along with the lectures.
 */
const lessonStopSchema = new Schema(
    {
        course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
        lectureId: { type: Schema.Types.ObjectId, required: true },
        timeSec: { type: Number, required: true, min: 0 },
        // Where "watch this part again" jumps to.
        reviewFromSec: { type: Number, default: null, min: 0 },
        title: text('Tiêu đề', 120),
        question: text('Câu hỏi', 1000),
        learningGoal: text('Mục tiêu học tập', 1000),
        passCriteria: text('Tiêu chí đạt', 2000),
        hints: text('Cách gợi ý', 3000),
        // Off: the student's single answer is saved and the video goes on.
        useChatbot: { type: Boolean, default: false },
        // After this many answers without passing, the video goes on and the teacher is told.
        maxTurns: { type: Number, default: 6, min: 1, max: 20 },
    },
    { timestamps: true }
);

lessonStopSchema.index({ course: 1, lectureId: 1, timeSec: 1 });

const LessonStop = model('LessonStop', lessonStopSchema);

export default LessonStop;
