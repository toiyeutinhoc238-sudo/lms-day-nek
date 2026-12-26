import { model, Schema } from 'mongoose';

/**
 * Who a course is for. Kept apart from the course: the course list is public,
 * and these are students' names and email addresses.
 */
const classListSchema = new Schema(
    {
        course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, unique: true },
        students: [{ _id: false, email: String, name: String }],
        // When true, only these students (and teachers) can see the lectures.
        restricted: { type: Boolean, default: false },
    },
    { timestamps: true }
);

const ClassList = model('ClassList', classListSchema);

export default ClassList;
