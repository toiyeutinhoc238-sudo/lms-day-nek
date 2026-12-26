import { useState } from "react";
import { toast } from "react-hot-toast";
import { BsEnvelope } from "react-icons/bs";
import { useDispatch } from "react-redux";
import { Link } from "react-router";

import AuthCard from "../../Compontents/AuthCard";
import { TextField } from "../../Compontents/FormFields";
import { isEmail } from "../../Helpers/regexMatcher";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { forgetPassword } from "../../Redux/Slices/AuthSlice";

function ForgetPassword() {
    const dispatch = useDispatch();
    const [email, setEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);
    usePageTitle("Quên mật khẩu");

    const handleFormSubmit = async (event) => {
        event.preventDefault();

        if (!email) {
            toast.error("Vui lòng điền đầy đủ thông tin");
            return;
        }
        if (!isEmail(email)) {
            toast.error("Email không hợp lệ");
            return;
        }

        setSubmitting(true);
        const response = await dispatch(forgetPassword({ email }));
        setSubmitting(false);

        if (response?.payload?.success) setEmail("");
    };

    return (
        <AuthCard
            title="Quên mật khẩu"
            subtitle="Nhập email đã đăng ký, chúng tôi sẽ gửi cho bạn đường dẫn để đặt lại mật khẩu."
            footer={
                <>
                    Đã nhớ ra?{" "}
                    <Link to="/login" className="link link-primary font-medium">
                        Đăng nhập
                    </Link>
                </>
            }
        >
            <form noValidate onSubmit={handleFormSubmit} className="space-y-4">
                <TextField
                    label="Email đã đăng ký"
                    icon={BsEnvelope}
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                    placeholder="Nhập email đã đăng ký"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                />
                <button type="submit" disabled={submitting} className="btn btn-primary btn-block">
                    {submitting && <span className="loading loading-spinner loading-sm" />}
                    Gửi đường dẫn đặt lại
                </button>
                <p className="text-center text-sm text-base-content/70">
                    Không nhận được email? Hãy nhờ thầy cô tạo liên kết đặt lại mật khẩu cho bạn.
                </p>
            </form>
        </AuthCard>
    );
}

export default ForgetPassword;
