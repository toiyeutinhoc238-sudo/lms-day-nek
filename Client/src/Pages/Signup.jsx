import { useState } from "react";
import { toast } from "react-hot-toast";
import { BsCamera, BsEnvelope, BsPerson } from "react-icons/bs";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router";

import GoogleLoginButton from "../Compontents/Auth/GoogleLoginButton";
import AuthCard from "../Compontents/AuthCard";
import Avatar from "../Compontents/Avatar";
import { PasswordChecklist, PasswordField, TextField } from "../Compontents/FormFields";
import { shrinkImage } from "../Helpers/image";
import { isEmail, isPassword, PASSWORD_RULE } from "../Helpers/regexMatcher";
import { useObjectUrl } from "../Helpers/useObjectUrl";
import { usePageTitle } from "../Helpers/usePageTitle";
import { createAccount } from "../Redux/Slices/AuthSlice";

function Signup() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    usePageTitle("Đăng ký");

    const [signupData, setSignupData] = useState({ fullName: "", email: "", password: "", avatar: null });
    const [submitting, setSubmitting] = useState(false);
    const preview = useObjectUrl(signupData.avatar);

    function handleUserInput({ target: { name, value } }) {
        setSignupData((current) => ({ ...current, [name]: value }));
    }

    function getImage({ target: { files } }) {
        if (files[0]) setSignupData((current) => ({ ...current, avatar: files[0] }));
    }

    async function createNewAccount(event) {
        event.preventDefault();
        const { fullName, email, password, avatar } = signupData;

        if (!email || !fullName || !password) {
            toast.error("Vui lòng điền đầy đủ thông tin");
            return;
        }
        if (fullName.trim().length < 2) {
            toast.error("Họ tên cần ít nhất 2 ký tự");
            return;
        }
        if (!isEmail(email)) {
            toast.error("Email không hợp lệ");
            return;
        }
        if (!isPassword(password)) {
            toast.error(PASSWORD_RULE);
            return;
        }

        setSubmitting(true);
        const formData = new FormData();
        formData.append("fullName", fullName);
        formData.append("email", email);
        formData.append("password", password);
        if (avatar) formData.append("avatar", await shrinkImage(avatar, 512));

        const response = await dispatch(createAccount(formData));
        setSubmitting(false);

        if (response?.payload?.success) navigate("/");
    }

    return (
        <AuthCard
            title="Đăng ký tài khoản"
            subtitle="Tạo tài khoản để học miễn phí"
            footer={
                <>
                    Đã có tài khoản?{" "}
                    <Link to="/login" className="link link-primary font-medium">
                        Đăng nhập
                    </Link>
                </>
            }
        >
            <form noValidate onSubmit={createNewAccount} className="space-y-4">
                <div className="text-center">
                    <input
                        className="peer sr-only"
                        type="file"
                        id="image_uploads"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={getImage}
                    />
                    <label
                        htmlFor="image_uploads"
                        className="group inline-flex cursor-pointer flex-col items-center gap-2 rounded-box p-1 peer-focus-visible:outline-2 peer-focus-visible:outline-primary"
                    >
                        <span className="relative">
                            <Avatar src={preview} size={192} className="size-24 border-4 border-base-300" />
                            <span className="absolute -right-1 -bottom-1 grid size-9 place-items-center rounded-full bg-primary text-primary-content">
                                <BsCamera aria-hidden="true" />
                            </span>
                        </span>
                        <span className="text-sm font-medium text-primary">Chọn ảnh đại diện</span>
                    </label>
                </div>

                <TextField
                    label="Họ và tên"
                    icon={BsPerson}
                    type="text"
                    name="fullName"
                    required
                    autoComplete="name"
                    placeholder="Nhập họ và tên..."
                    maxLength={50}
                    value={signupData.fullName}
                    onChange={handleUserInput}
                />
                <TextField
                    label="Email"
                    icon={BsEnvelope}
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    placeholder="Nhập email của bạn..."
                    value={signupData.email}
                    onChange={handleUserInput}
                />
                <PasswordField
                    label="Mật khẩu"
                    name="password"
                    required
                    autoComplete="new-password"
                    placeholder="Nhập mật khẩu..."
                    value={signupData.password}
                    onChange={handleUserInput}
                />
                <PasswordChecklist value={signupData.password} />

                <button type="submit" disabled={submitting} className="btn btn-primary btn-block">
                    {submitting && <span className="loading loading-spinner loading-sm" />}
                    Tạo tài khoản
                </button>
                <p className="text-center text-sm text-base-content/70">
                    Trước khi tạo tài khoản, hãy đọc trang{" "}
                    <Link to="/privacy" target="_blank" className="link link-primary">
                        Quyền riêng tư
                    </Link>
                    .
                </p>
            </form>

            <GoogleLoginButton onSuccess={() => navigate("/", { replace: true })} />
        </AuthCard>
    );
}

export default Signup;
