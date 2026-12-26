import { model, Schema } from 'mongoose';

/**
 * One student at one stop point. These are the learning records: they stay when a stop,
 * a lecture or a course is deleted, which is why the question is copied next to the answer.
 */
const stopProgressSchema = new Schema(
    {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        stop: { type: Schema.Types.ObjectId, ref: 'LessonStop', required: true },
        course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
        lectureId: { type: Schema.Types.ObjectId, required: true },
        // Left empty rather than guessed when the browser never reported opening the question.
        openedAt: { type: Date, default: null },
        answeredAt: { type: Date, default: null },
        question: String,
        answer: String,
    },
    { timestamps: true }
);

stopProgressSchema.index({ user: 1, stop: 1 }, { unique: true });

const StopProgress = model('StopProgress', stopProgressSchema);

export default StopProgress;
