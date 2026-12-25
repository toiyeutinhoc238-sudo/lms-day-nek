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
    localStorage.setItem("isLoggedIn", "true");
    localStorage.setItem("role", user.role);
    localStorage.setItem("data", JSON.stringify(user));
}

function endSession(state) {
    Object.assign(state, SIGNED_OUT);
    STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
}

export const createAccount = createAsyncThunk("auth/signup", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/register", data),
        { loading: "Creating your account...", error: "Failed to create account" },
        thunkApi
    )
);

export const login = createAsyncThunk("auth/login", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/login", data),
        { loading: "Signing you in...", error: "Failed to login" },
        thunkApi
    )
);

export const googleLogin = createAsyncThunk("auth/googleLogin", (credential, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/google", { credential }),
        { loading: "Signing in with Google...", error: "Google sign-in failed" },
        thunkApi
    )
);

export const logout = createAsyncThunk("auth/logout", (_, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/logout"),
        { loading: "Signing you out...", error: "Failed to logout" },
        thunkApi
    )
);

export const updateProfile = createAsyncThunk("auth/updateProfile", (data, thunkApi) =>
    apiRequest(
        axiosInstance.put("user/update", data),
        { loading: "Updating your profile...", error: "Failed to update profile" },
        thunkApi
    )
);

export const getUserData = createAsyncThunk("auth/me", (_, thunkApi) =>
    apiRequest(axiosInstance.get("user/me"), { error: "Failed to load your profile" }, thunkApi)
);

export const forgetPassword = createAsyncThunk("auth/forgotPassword", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/reset", data),
        { loading: "Sending the reset link...", error: "Failed to send the reset link" },
        thunkApi
    )
);

export const changePassword = createAsyncThunk("auth/changePassword", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("user/change-password", data),
        { loading: "Changing your password...", error: "Failed to change password" },
        thunkApi
    )
);

export const resetPassword = createAsyncThunk("auth/resetPassword", ({ resetToken, password }, thunkApi) =>
    apiRequest(
        axiosInstance.post(`user/reset/${resetToken}`, { password }),
        { loading: "Resetting your password...", error: "Failed to reset password" },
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
