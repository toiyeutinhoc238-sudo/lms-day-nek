import "./index.css";

import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "react-hot-toast";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";

import App from "./App.jsx";
import ErrorBoundary from "./Compontents/ErrorBoundary.jsx";
import axiosInstance from "./Helpers/axiosinstance.js";
import { getUserData, sessionExpired } from "./Redux/Slices/AuthSlice.js";
import store from "./Redux/store.js";

// A 401 while we believe we are signed in means the session is gone: reflect that in the UI.
axiosInstance.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 401 && store.getState().auth.isLoggedIn) {
        store.dispatch(sessionExpired());
    }
    return Promise.reject(error);
});

// Refresh the stored profile once per visit: role or subscription may have changed.
if (store.getState().auth.isLoggedIn) {
    store.dispatch(getUserData());
}

ReactDOM.createRoot(document.getElementById("root")).render(
    <StrictMode>
        <Provider store={store}>
            <BrowserRouter>
                <ErrorBoundary>
                    <App />
                </ErrorBoundary>
                <Toaster />
            </BrowserRouter>
        </Provider>
    </StrictMode>
);
