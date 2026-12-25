import { useState } from "react";
import { toast } from "react-hot-toast";
import { useDispatch } from "react-redux";
import { Link } from "react-router-dom";

import { isEmail } from "../../Helpers/regexMatcher";
import HomeLayout from "../../Layouts/HomeLayout";
import { forgetPassword } from "../../Redux/Slices/AuthSlice";

function ForgetPassword() {
    const dispatch = useDispatch();
    const [email, setEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);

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
        <HomeLayout>
            <div className="flex items-center justify-center h-[100vh]">
                <form
                    noValidate
                    onSubmit={handleFormSubmit}
                    className="flex flex-col justify-center gap-6 rounded-lg p-4 text-white w-80 h-[26rem] shadow-[0_0_10px_black]"
                >
                    <h1 className="text-center text-2xl font-bold">Quên mật khẩu</h1>

                    <p>
                        Nhập email đã đăng ký, chúng tôi sẽ gửi cho bạn đường dẫn để đặt lại mật khẩu.
                    </p>

                    <input
                        required
                        type="email"
                        id="email"
                        autoComplete="email"
                        aria-label="Email đã đăng ký"
                        placeholder="Nhập email đã đăng ký"
                        className="bg-transparent px-2 py-1 border"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                    />

                    <button
                        className="w-full bg-yellow-600 hover:bg-yellow-500 transition-all ease-in-out duration-300 rounded-sm py-2 font-semibold text-lg cursor-pointer disabled:opacity-60"
                        type="submit"
                        disabled={submitting}
                    >
                        Gửi đường dẫn đặt lại
                    </button>

                    <p className="text-center">
                        Đã có tài khoản?{" "}
                        <Link to="/login" className="link text-accent">
                            Đăng nhập
                        </Link>
                    </p>
                </form>
            </div>
        </HomeLayout>
    );
}

export default ForgetPassword;
