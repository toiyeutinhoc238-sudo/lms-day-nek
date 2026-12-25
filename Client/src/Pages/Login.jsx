import { useState } from "react";
import { toast } from "react-hot-toast";
import { BsEnvelope } from "react-icons/bs";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router";

import GoogleLoginButton from "../Compontents/Auth/GoogleLoginButton";
import AuthCard from "../Compontents/AuthCard";
import { PasswordField, TextField } from "../Compontents/FormFields";
import { usePageTitle } from "../Helpers/usePageTitle";
import { login } from "../Redux/Slices/AuthSlice";

function Login() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    usePageTitle("Đăng nhập");

    const [loginData, setloginData] = useState({ email: "", password: "" });
    const [submitting, setSubmitting] = useState(false);

    function handleUserInput({ target: { name, value } }) {
        setloginData((current) => ({ ...current, [name]: value }));
    }

    async function onLogin(event) {
        event.preventDefault();
        if (!loginData.email || !loginData.password) {
            toast.error("Vui lòng điền đầy đủ thông tin");
            return;
        }

        setSubmitting(true);
        const response = await dispatch(login(loginData));
        setSubmitting(false);

        if (response?.payload?.success) {
            redirectAfterLogin();
        }
    }

    function redirectAfterLogin() {
        const from = location.state?.from;
        navigate(from?.pathname ?? "/", { replace: true, state: from?.state });
    }

    return (
        <AuthCard
            title="Đăng nhập"
            subtitle="Chào mừng bạn quay lại"
            footer={
                <>
                    Chưa có tài khoản?{" "}
                    <Link to="/signup" className="link link-primary font-medium">
                        Đăng ký
                    </Link>
                </>
            }
        >
            <form noValidate onSubmit={onLogin} className="space-y-4">
                <TextField
                    label="Email"
                    icon={BsEnvelope}
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    placeholder="Nhập email của bạn..."
                    value={loginData.email}
                    onChange={handleUserInput}
                />
                <PasswordField
                    label="Mật khẩu"
                    name="password"
                    required
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu..."
                    value={loginData.password}
                    onChange={handleUserInput}
                />
                <p className="text-right">
                    <Link to="/forget-password" className="link link-primary text-sm">
                        Quên mật khẩu?
                    </Link>
                </p>
                <button type="submit" disabled={submitting} className="btn btn-primary btn-block">
                    {submitting && <span className="loading loading-spinner loading-sm" />}
                    Đăng nhập
                </button>
            </form>

            <GoogleLoginButton onSuccess={redirectAfterLogin} />
        </AuthCard>
    );
}

export default Login;
