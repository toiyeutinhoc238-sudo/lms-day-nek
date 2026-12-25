import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { apiRequest } from "../../Helpers/apiRequest";
import axiosInstance from "../../Helpers/axiosinstance";
import { logout, sessionExpired } from "./AuthSlice";

const initialState = {
    key: "",
    subscription_id: "",
    allPayments: {},
    finalMonths: {},
    monthlySalesRecord: [],
    paidSubscriptions: null,
    totalRevenue: null,
};

export const getRazorPayId = createAsyncThunk("razorpay/key", (_, thunkApi) =>
    apiRequest(axiosInstance.get("/payments/razorpay-key"), { error: "Failed to load payment details" }, thunkApi)
);

export const purchaseCourseBundle = createAsyncThunk("razorpay/subscribe", (_, thunkApi) =>
    apiRequest(axiosInstance.post("/payments/subscribe"), { error: "Could not start the subscription" }, thunkApi)
);

export const verifyUserPayment = createAsyncThunk("razorpay/verify", (data, thunkApi) =>
    apiRequest(
        axiosInstance.post("/payments/verify", {
            razorpay_payment_id: data.razorpay_payment_id,
            razorpay_subscription_id: data.razorpay_subscription_id,
            razorpay_signature: data.razorpay_signature,
        }),
        { loading: "Verifying your payment...", error: "Payment could not be verified" },
        thunkApi
    )
);

export const getPaymentRecord = createAsyncThunk("razorpay/records", (_, thunkApi) =>
    apiRequest(axiosInstance.get("/payments?count=100"), { error: "Failed to get payment records" }, thunkApi)
);

export const cancelCourseBundle = createAsyncThunk("razorpay/cancel", (_, thunkApi) =>
    apiRequest(
        axiosInstance.post("/payments/unsubscribe"),
        { loading: "Cancelling your subscription...", error: "Failed to unsubscribe" },
        thunkApi
    )
);

const razorpaySlice = createSlice({
    name: "razorpay",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(getRazorPayId.fulfilled, (state, action) => {
                state.key = action.payload.key;
            })
            .addCase(purchaseCourseBundle.pending, (state) => {
                state.subscription_id = "";
            })
            .addCase(purchaseCourseBundle.fulfilled, (state, action) => {
                state.subscription_id = action.payload.subscription_id;
            })
            .addCase(getPaymentRecord.fulfilled, (state, action) => {
                state.allPayments = action.payload.allPayments;
                state.finalMonths = action.payload.finalMonths;
                state.monthlySalesRecord = action.payload.monthlySalesRecord;
                state.paidSubscriptions = action.payload.paidSubscriptions ?? null;
                state.totalRevenue = action.payload.totalRevenue ?? null;
            })
            .addCase(logout.fulfilled, () => initialState)
            .addCase(sessionExpired, () => initialState);
    },
});

export default razorpaySlice.reducer;
