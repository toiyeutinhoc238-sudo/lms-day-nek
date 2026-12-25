import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { apiRequest } from "../../Helpers/apiRequest";
import axiosInstance from "../../Helpers/axiosinstance";

const COURSE_FIELDS = ["title", "description", "category", "createdBy"];

const initialState = {
    courseData: [],
    status: "idle", // idle | loading | succeeded | failed
};

function toFormData(data) {
    const formData = new FormData();
    COURSE_FIELDS.forEach((field) => formData.append(field, data[field]));
    formData.append("thumbnail", data.thumbnail);
    return formData;
}

export const getAllCourse = createAsyncThunk("course/get", async (_, thunkApi) =>
    apiRequest(axiosInstance.get("/course"), { error: "Không tải được danh sách khóa học" }, thunkApi)
);

export const createNewCourse = createAsyncThunk("course/create", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("/course", toFormData(data)),
        { loading: "Đang tạo khóa học...", error: "Tạo khóa học không thành công" },
        thunkApi
    )
);

export const updateCourse = createAsyncThunk("course/update", (data, thunkApi) => {
    // Multipart is only needed when there is a new image.
    const body = data.thumbnail
        ? toFormData(data)
        : Object.fromEntries(COURSE_FIELDS.map((field) => [field, data[field]]));

    return apiRequest(
        axiosInstance.put(`/course/${data.id}`, body),
        { loading: "Đang cập nhật khóa học...", error: "Cập nhật khóa học không thành công" },
        thunkApi
    );
});

export const deleteCourse = createAsyncThunk("course/delete", (id, thunkApi) =>
    apiRequest(
        axiosInstance.delete(`/course/${id}`),
        { loading: "Đang xóa khóa học...", error: "Xóa khóa học không thành công" },
        thunkApi
    )
);

const courseSlice = createSlice({
    name: "course",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(getAllCourse.pending, (state) => {
                state.status = "loading";
            })
            .addCase(getAllCourse.fulfilled, (state, action) => {
                state.status = "succeeded";
                state.courseData = action.payload.courses;
            })
            .addCase(getAllCourse.rejected, (state) => {
                state.status = "failed";
            })
            .addCase(deleteCourse.fulfilled, (state, action) => {
                state.courseData = state.courseData.filter((course) => course._id !== action.meta.arg);
            });
    },
});

export default courseSlice.reducer;
