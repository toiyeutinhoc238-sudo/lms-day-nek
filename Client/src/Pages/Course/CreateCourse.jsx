import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";

import CourseForm from "../../Compontents/CourseForm";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { createNewCourse } from "../../Redux/Slices/CourseSlice";

function CreateCourse() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    usePageTitle("Tạo khóa học");

    async function createCourse(values) {
        const response = await dispatch(createNewCourse(values));
        // Straight into the new course, where the next steps are: lectures and the class list.
        if (response?.payload?.success) {
            navigate("/course/displaylecture", { state: response.payload.course, replace: true });
        }
    }

    return <CourseForm heading="Tạo khóa học mới" submitLabel="Tạo khóa học" backTo="/courses" onSubmit={createCourse} />;
}

export default CreateCourse;
