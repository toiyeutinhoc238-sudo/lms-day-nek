import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { apiRequest } from "../../Helpers/apiRequest";
import axiosInstance from "../../Helpers/axiosinstance";

const STORAGE_KEYS = ["isLoggedIn", "role", "data"];
const SIGNED_OUT = { isLoggedIn: false, role: "", data: {} };

// The stored copy only avoids a flash of signed-out UI; the server decides what is allowed.
function readStoredSession() {
    try {
        const data = JSON.parse(localStorage.getItem("data"));
        if (localStorage.getItem("isLoggedIn") === "true" && data?.role) {
            return { isLoggedIn: true, role: data.role, data };
        }
    } catch {
        // missing, corrupt or blocked storage means signed out
    }
    return { ...SIGNED_OUT };
}

function startSession(state, user) {
    if (!user) return;
    state.isLoggedIn = true;
    state.role = user.role;
    state.data = user;
    try {
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("role", user.role);
        localStorage.setItem("data", JSON.stringify(user));
    } catch {
        // storage is full or blocked: the session cookie still signs the visitor in
    }
}

function endSession(state) {
    Object.assign(state, SIGNED_OUT);
    try {
        STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {
        // storage is blocked, so nothing was stored either
    }
}

export const createAccount = createAsyncThunk("auth/signup", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/register", data),
        { loading: "Đang tạo tài khoản...", error: "Tạo tài khoản không thành công" },
        thunkApi
    )
);

export const login = createAsyncThunk("auth/login", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/login", data),
        { loading: "Đang đăng nhập...", error: "Đăng nhập không thành công" },
        thunkApi
    )
);

export const googleLogin = createAsyncThunk("auth/googleLogin", (credential, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/google", { credential }),
        { loading: "Đang đăng nhập bằng Google...", error: "Đăng nhập Google không thành công" },
        thunkApi
    )
);

export const logout = createAsyncThunk("auth/logout", (_, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/logout"),
        { loading: "Đang đăng xuất...", error: "Đăng xuất không thành công" },
        thunkApi
    )
);

export const updateProfile = createAsyncThunk("auth/updateProfile", (data, thunkApi) =>
    apiRequest(
        axiosInstance.put("user/update", data),
        { loading: "Đang cập nhật hồ sơ...", error: "Cập nhật hồ sơ không thành công" },
        thunkApi
    )
);

export const getUserData = createAsyncThunk("auth/me", (_, thunkApi) =>
    apiRequest(axiosInstance.get("user/me"), { error: "Không tải được hồ sơ" }, thunkApi)
);

export const forgetPassword = createAsyncThunk("auth/forgotPassword", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/reset", data),
        { loading: "Đang gửi đường dẫn đặt lại...", error: "Không gửi được đường dẫn đặt lại" },
        thunkApi
    )
);

export const changePassword = createAsyncThunk("auth/changePassword", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/change-password", data),
        { loading: "Đang đổi mật khẩu...", error: "Đổi mật khẩu không thành công" },
        thunkApi
    )
);

export const resetPassword = createAsyncThunk("auth/resetPassword", ({ resetToken, password }, thunkApi) =>
    apiRequest(
        axiosInstance.post(`user/reset/${resetToken}`, { password }),
        { loading: "Đang đặt lại mật khẩu...", error: "Đặt lại mật khẩu không thành công" },
        thunkApi
    )
);

const authSlice = createSlice({
    name: "auth",
    initialState: readStoredSession,
    reducers: {
        sessionExpired: endSession,
    },
    extraReducers: (builder) => {
        builder
            .addCase(createAccount.fulfilled, (state, action) => startSession(state, action.payload.user))
            .addCase(login.fulfilled, (state, action) => startSession(state, action.payload.user))
            .addCase(googleLogin.fulfilled, (state, action) => startSession(state, action.payload.user))
            .addCase(getUserData.fulfilled, (state, action) => startSession(state, action.payload.user))
            .addCase(updateProfile.fulfilled, (state, action) => startSession(state, action.payload.user))
            .addCase(logout.fulfilled, endSession);
    },
});

export const { sessionExpired } = authSlice.actions;
export default authSlice.reducer;
