import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { apiRequest } from "../../Helpers/apiRequest";
import axiosInstance from "../../Helpers/axiosinstance";
import { logout, sessionExpired } from "./AuthSlice";

const initialState = {
    courseId: null,
    lectures: [],
    status: "idle", // idle | loading | succeeded | failed
    error: "",
};

export const getCourseLectures = createAsyncThunk("lecture/get", (courseId, thunkApi) =>
    apiRequest(axiosInstance.get(`/course/${courseId}`), { error: "Không tải được bài giảng" }, thunkApi)
);

export const addCourseLectures = createAsyncThunk("lecture/add", (data, thunkApi) => {
    const formData = new FormData();
    // Either a file to upload, or the address of a video that stays on YouTube.
    if (data.youtubeUrl) formData.append("youtubeUrl", data.youtubeUrl);
    else formData.append("lecture", data.lecture);
    formData.append("title", data.title);
    formData.append("description", data.description);

    return apiRequest(
        axiosInstance.post(`/course/${data.id}`, formData, {
            onUploadProgress: (event) => {
                if (event.total) data.onProgress?.(Math.round((event.loaded / event.total) * 100));
            },
        }),
        { loading: "Đang thêm bài giảng...", error: "Thêm bài giảng không thành công" },
        thunkApi
    );
});

export const deleteCourseLecture = createAsyncThunk("lecture/delete", ({ courseId, lectureId }, thunkApi) =>
    apiRequest(
        axiosInstance.delete(`/course/${courseId}/lectures/${lectureId}`),
        { loading: "Đang xóa bài giảng...", error: "Xóa bài giảng không thành công" },
        thunkApi
    )
);

const lectureSlice = createSlice({
    name: "lecture",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(getCourseLectures.pending, (state, action) => {
                // Never show the previous course's videos while the next one loads.
                if (state.courseId !== action.meta.arg) state.lectures = [];
                state.courseId = action.meta.arg;
                state.status = "loading";
                state.error = "";
            })
            .addCase(getCourseLectures.fulfilled, (state, action) => {
                state.status = "succeeded";
                state.lectures = action.payload.lectures;
            })
            .addCase(getCourseLectures.rejected, (state, action) => {
                state.status = "failed";
                state.lectures = [];
                state.error = action.payload ?? "";
            })
            .addCase(addCourseLectures.fulfilled, (state, action) => {
                state.lectures = action.payload.lectures ?? action.payload.course?.lectures ?? state.lectures;
            })
            .addCase(deleteCourseLecture.fulfilled, (state, action) => {
                state.lectures = state.lectures.filter((lecture) => lecture._id !== action.meta.arg.lectureId);
            })
            // Paid content must not stay in memory for the next person using this tab.
            .addCase(logout.fulfilled, () => initialState)
            .addCase(sessionExpired, () => initialState);
    },
});

export default lectureSlice.reducer;
