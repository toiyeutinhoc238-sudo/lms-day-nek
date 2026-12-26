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
        // The first thing the student wrote.
        answer: String,
        // Chatbot stops only. The conversation is bounded by the stop's maxTurns.
        messages: [
            {
                _id: false,
                role: { type: String, enum: ['student', 'tutor'] },
                text: String,
                at: Date,
                // Set when the student reports a chatbot reply, and when a teacher has looked at it.
                reportedAt: Date,
                reviewedAt: Date,
            },
        ],
        outcome: { type: String, enum: ['passed', 'needs_help', 'ungraded', null], default: null },
        model: String,
        promptTokens: { type: Number, default: 0 },
        completionTokens: { type: Number, default: 0 },
        // One message at a time, and a way out only after the chatbot really failed.
        busyUntil: { type: Date, default: null },
        aiFailedAt: { type: Date, default: null },
        unsentMessage: String,
    },
    { timestamps: true }
);

stopProgressSchema.index({ user: 1, stop: 1 }, { unique: true });

const StopProgress = model('StopProgress', stopProgressSchema);

export default StopProgress;
