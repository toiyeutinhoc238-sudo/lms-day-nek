import { useState } from "react";
import { toast } from "react-hot-toast";
import { BsPersonCircle } from "react-icons/bs";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import GoogleLoginButton from "../Compontents/Auth/GoogleLoginButton";
import { isEmail, isPassword, PASSWORD_RULE } from "../Helpers/regexMatcher";
import { useObjectUrl } from "../Helpers/useObjectUrl";
import HomeLayout from "../Layouts/HomeLayout";
import { createAccount } from "../Redux/Slices/AuthSlice";

function Signup() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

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

        const formData = new FormData();
        formData.append("fullName", fullName);
        formData.append("email", email);
        formData.append("password", password);
        if (avatar) formData.append("avatar", avatar);

        setSubmitting(true);
        const response = await dispatch(createAccount(formData));
        setSubmitting(false);

        if (response?.payload?.success) navigate("/");
    }

    const field = (name, label, type, placeholder, autoComplete) => (
        <div className="flex flex-col gap-1">
            <label htmlFor={name} className="font-semibold">{label}</label>
            <input
                type={type}
                required
                name={name}
                id={name}
                autoComplete={autoComplete}
                placeholder={placeholder}
                className="bg-transparent px-2 py-1 border"
                onChange={handleUserInput}
                value={signupData[name]}
            />
        </div>
    );

    return (
        <HomeLayout>
            <div className="flex items-center justify-center min-h-[90vh] py-10">
                <form
                    noValidate
                    onSubmit={createNewAccount}
                    className="flex flex-col justify-center gap-3 rounded-lg text-white p-4 w-80 shadow-[0_0_10px_black]"
                >
                    <h1 className="text-center text-2xl font-bold">Đăng ký tài khoản</h1>
                    <label htmlFor="image_uploads" className="cursor-pointer">
                        {preview ? (
                            <img className="w-24 h-24 object-cover rounded-full m-auto" src={preview} alt="Xem trước ảnh đại diện" />
                        ) : (
                            <BsPersonCircle className="w-24 h-24 rounded-full m-auto" />
                        )}
                        <span className="block text-center text-sm text-accent mt-1">Chọn ảnh đại diện</span>
                    </label>
                    <input
                        className="sr-only"
                        type="file"
                        id="image_uploads"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={getImage}
                    />

                    {field("fullName", "Họ và tên", "text", "Nhập họ và tên...", "name")}
                    {field("email", "Email", "email", "Nhập email của bạn...", "email")}
                    {field("password", "Mật khẩu", "password", "Nhập mật khẩu...", "new-password")}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-2 bg-yellow-600 hover:bg-yellow-500 py-2 font-semibold text-lg cursor-pointer transition-all ease-in-out duration-300 rounded-sm disabled:opacity-60"
                    >
                        Tạo tài khoản
                    </button>

                    <GoogleLoginButton onSuccess={() => navigate("/", { replace: true })} />
                    <p className="text-center">
                        Đã có tài khoản? <Link to="/login" className="link text-accent">Đăng nhập</Link>
                    </p>
                </form>
            </div>
        </HomeLayout>
    );
}

export default Signup;
