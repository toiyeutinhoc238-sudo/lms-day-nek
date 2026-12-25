import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { apiRequest } from "../../Helpers/apiRequest";
import axiosInstance from "../../Helpers/axiosinstance";

const initialState = {
    allUsersCount: 0,
    adminUsersCount: 0,
    googleUsersCount: 0,
    totalCoursesCount: 0,
    users: [],
};

export const getStatsData = createAsyncThunk("stats/get", (_, thunkApi) =>
    apiRequest(axiosInstance.get("/admin/stats/users"), { error: "Không tải được số liệu" }, thunkApi)
);

export const getAllUsers = createAsyncThunk("stats/users", (_, thunkApi) =>
    apiRequest(axiosInstance.get("/user/admin/users"), { error: "Không tải được danh sách người dùng" }, thunkApi)
);

export const updateUserRole = createAsyncThunk("stats/updateUserRole", ({ id, role }, thunkApi) =>
    apiRequest(
        axiosInstance.patch(`/user/admin/users/${id}/role`, { role }),
        { loading: "Đang cập nhật vai trò...", error: "Cập nhật vai trò không thành công" },
        thunkApi
    )
);

const statSlice = createSlice({
    name: "stat",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(getStatsData.fulfilled, (state, action) => {
                state.allUsersCount = action.payload.allUsersCount ?? 0;
                state.adminUsersCount = action.payload.adminUsersCount ?? 0;
                state.googleUsersCount = action.payload.googleUsersCount ?? 0;
                state.totalCoursesCount = action.payload.totalCoursesCount ?? 0;
            })
            .addCase(getAllUsers.fulfilled, (state, action) => {
                state.users = action.payload.users ?? [];
            })
            .addCase(updateUserRole.fulfilled, (state, action) => {
                const updated = action.payload.user;
                if (!updated) return;
                const index = state.users.findIndex((item) => item._id === updated._id);
                if (index !== -1) {
                    const prevRole = state.users[index].role;
                    state.users[index] = { ...state.users[index], role: updated.role };
                    if (prevRole !== updated.role) {
                        state.adminUsersCount += updated.role === "ADMIN" ? 1 : -1;
                    }
                }
            });
    },
});

export default statSlice.reducer;
