import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";

import CourseForm from "../../Compontents/CourseForm";
import HomeLayout from "../../Layouts/HomeLayout";
import { createNewCourse } from "../../Redux/Slices/CourseSlice";

function CreateCourse() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    async function createCourse(values) {
        const response = await dispatch(createNewCourse(values));
        if (response?.payload?.success) navigate("/courses");
    }

    return (
        <HomeLayout>
            <CourseForm
                heading="Tạo khóa học mới"
                submitLabel="Tạo khóa học"
                backTo="/courses"
                onSubmit={createCourse}
            />
        </HomeLayout>
    );
}

export default CreateCourse;
