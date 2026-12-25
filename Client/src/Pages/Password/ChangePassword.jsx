import { useState } from "react";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router";

import AuthCard from "../../Compontents/AuthCard";
import { PasswordChecklist, PasswordField } from "../../Compontents/FormFields";
import { isPassword, PASSWORD_RULE } from "../../Helpers/regexMatcher";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { changePassword } from "../../Redux/Slices/AuthSlice";

function ChangePassword() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    usePageTitle("Đổi mật khẩu");

    const [userPassword, setUserPassword] = useState({ oldPassword: "", newPassword: "" });
    const [submitting, setSubmitting] = useState(false);

    const handlePasswordChange = ({ target: { name, value } }) => {
        setUserPassword((current) => ({ ...current, [name]: value }));
    };

    const handleFormSubmit = async (event) => {
        event.preventDefault();
        if (!userPassword.oldPassword || !userPassword.newPassword) {
            toast.error("Vui lòng điền đầy đủ thông tin");
            return;
        }
        if (!isPassword(userPassword.newPassword)) {
            toast.error(PASSWORD_RULE);
            return;
        }
        setSubmitting(true);
        const response = await dispatch(changePassword(userPassword));
        setSubmitting(false);
        if (response?.payload?.success) navigate("/user/profile");
    };

    return (
        <AuthCard
            title="Đổi mật khẩu"
            footer={
                <Link to="/user/profile" className="link link-primary font-medium">
                    Về trang hồ sơ
                </Link>
            }
        >
            <form noValidate onSubmit={handleFormSubmit} className="space-y-4">
                <PasswordField
                    label="Mật khẩu cũ"
                    name="oldPassword"
                    required
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu cũ"
                    value={userPassword.oldPassword}
                    onChange={handlePasswordChange}
                />
                <PasswordField
                    label="Mật khẩu mới"
                    name="newPassword"
                    required
                    autoComplete="new-password"
                    placeholder="Nhập mật khẩu mới"
                    value={userPassword.newPassword}
                    onChange={handlePasswordChange}
                />
                <PasswordChecklist value={userPassword.newPassword} />
                <button type="submit" disabled={submitting} className="btn btn-primary btn-block">
                    {submitting && <span className="loading loading-spinner loading-sm" />}
                    Đổi mật khẩu
                </button>
            </form>
        </AuthCard>
    );
}

export default ChangePassword;
