import { useState } from "react";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { useNavigate, useParams } from "react-router";

import AuthCard from "../../Compontents/AuthCard";
import { PasswordChecklist, PasswordField } from "../../Compontents/FormFields";
import { isPassword, PASSWORD_RULE } from "../../Helpers/regexMatcher";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { resetPassword } from "../../Redux/Slices/AuthSlice";

function ResetPassword() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { resetToken } = useParams();
    usePageTitle("Đặt lại mật khẩu");

    const [data, setData] = useState({ password: "", cnfPassword: "" });
    const [submitting, setSubmitting] = useState(false);

    const handleUserInput = ({ target: { name, value } }) => {
        setData((current) => ({ ...current, [name]: value }));
    };

    const handleFormSubmit = async (event) => {
        event.preventDefault();

        if (!isPassword(data.password)) {
            toast.error(PASSWORD_RULE);
            return;
        }
        if (data.password !== data.cnfPassword) {
            toast.error("Hai mật khẩu phải giống nhau");
            return;
        }

        setSubmitting(true);
        const response = await dispatch(resetPassword({ resetToken, password: data.password }));
        setSubmitting(false);
        if (response?.payload?.success) navigate("/login");
    };

    return (
        <AuthCard title="Đặt lại mật khẩu" subtitle="Chọn một mật khẩu mới cho tài khoản của bạn.">
            <form noValidate onSubmit={handleFormSubmit} className="space-y-4">
                <PasswordField
                    label="Mật khẩu mới"
                    name="password"
                    required
                    autoComplete="new-password"
                    placeholder="Nhập mật khẩu mới"
                    value={data.password}
                    onChange={handleUserInput}
                />
                <PasswordField
                    label="Xác nhận mật khẩu mới"
                    name="cnfPassword"
                    required
                    autoComplete="new-password"
                    placeholder="Nhập lại mật khẩu mới"
                    value={data.cnfPassword}
                    onChange={handleUserInput}
                />
                <PasswordChecklist value={data.password} />
                <button type="submit" disabled={submitting} className="btn btn-primary btn-block">
                    {submitting && <span className="loading loading-spinner loading-sm" />}
                    Đặt lại mật khẩu
                </button>
            </form>
        </AuthCard>
    );
}

export default ResetPassword;
