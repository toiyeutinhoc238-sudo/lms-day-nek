import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { useDispatch } from "react-redux";

import axiosInstance from "../../Helpers/axiosinstance";
import { useTheme } from "../../Helpers/theme";
import { googleLogin } from "../../Redux/Slices/AuthSlice";

let cachedClientId;
let pendingRequest;

function fetchGoogleClientId() {
    if (cachedClientId !== undefined) return Promise.resolve(cachedClientId);
    const buildClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (buildClientId) {
        cachedClientId = buildClientId;
        return Promise.resolve(cachedClientId);
    }
    if (!pendingRequest) {
        pendingRequest = axiosInstance
            .get("user/auth-config")
            .then((res) => {
                cachedClientId = res.data?.googleClientId || "";
                return cachedClientId;
            })
            .catch(() => {
                cachedClientId = "";
                return "";
            })
            .finally(() => {
                pendingRequest = null;
            });
    }
    return pendingRequest;
}

function GoogleLoginButton({ onSuccess }) {
    const dispatch = useDispatch();
    const theme = useTheme();
    const [clientId, setClientId] = useState(cachedClientId || "");

    useEffect(() => {
        let active = true;
        fetchGoogleClientId().then((id) => {
            if (active && id) setClientId(id);
        });
        return () => {
            active = false;
        };
    }, []);

    if (!clientId) return null;

    async function handleSuccess(credentialResponse) {
        if (!credentialResponse?.credential) {
            toast.error("Google không trả về thông tin đăng nhập hợp lệ");
            return;
        }
        const response = await dispatch(googleLogin(credentialResponse.credential));
        if (response?.payload?.success && onSuccess) {
            onSuccess();
        }
    }

    return (
        <div className="mt-4 flex flex-col gap-4">
            <div className="divider my-0 text-xs text-base-content/70">HOẶC</div>
            <div className="google-button flex justify-center">
                <GoogleOAuthProvider clientId={clientId} locale="vi">
                    <GoogleLogin
                        onSuccess={handleSuccess}
                        onError={() => toast.error("Đăng nhập Google đã bị hủy hoặc không thành công")}
                        theme={theme === "dark" ? "filled_black" : "outline"}
                        size="large"
                        shape="pill"
                        width="280"
                    />
                </GoogleOAuthProvider>
            </div>
        </div>
    );
}

export default GoogleLoginButton;
