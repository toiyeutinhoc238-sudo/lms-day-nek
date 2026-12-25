import { useDispatch } from "react-redux";
import { Navigate, useLocation, useNavigate } from "react-router";

import CourseForm from "../../Compontents/CourseForm";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { updateCourse } from "../../Redux/Slices/CourseSlice";

function EditCourse() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { state } = useLocation();
    usePageTitle("Sửa khóa học");

    // Opened directly, without choosing a course first.
    if (!state?._id) return <Navigate to="/courses" replace />;

    async function saveCourse(values) {
        const response = await dispatch(updateCourse({ ...values, id: state._id }));
        if (response?.payload?.success) navigate("/courses");
    }

    return (
        <CourseForm
            heading="Sửa khóa học"
            submitLabel="Cập nhật khóa học"
            backTo="/admin/deshboard"
            initialValues={state}
            currentImage={state.thumbnail?.secure_url}
            onSubmit={saveCourse}
        />
    );
}

export default EditCourse;
