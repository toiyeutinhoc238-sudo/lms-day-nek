import "./index.css";

import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { Toaster } from "react-hot-toast";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router";

import App from "./App.jsx";
import ErrorBoundary from "./Compontents/ErrorBoundary.jsx";
import axiosInstance from "./Helpers/axiosinstance.js";
import { recoverFromNewDeployment, reportConnection, retryWhileServerStarts } from "./Helpers/resilience.js";
import { watchTheme } from "./Helpers/theme.js";
import { getUserData, sessionExpired } from "./Redux/Slices/AuthSlice.js";
import store from "./Redux/store.js";

watchTheme();
recoverFromNewDeployment();
reportConnection();
retryWhileServerStarts(axiosInstance); // before other response handlers: they see only the outcome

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

const toastStyle = {
    background: "var(--color-base-100)",
    color: "var(--color-base-content)",
    border: "1px solid var(--color-base-300)",
};

ReactDOM.createRoot(document.getElementById("root")).render(
    <StrictMode>
        <Provider store={store}>
            <BrowserRouter>
                <ErrorBoundary>
                    <App />
                </ErrorBoundary>
                <Toaster position="top-center" containerStyle={{ top: 76 }} toastOptions={{ style: toastStyle }} />
            </BrowserRouter>
        </Provider>
    </StrictMode>
);
