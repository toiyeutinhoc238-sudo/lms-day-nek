import { useState } from "react";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import { isPassword, PASSWORD_RULE } from "../../Helpers/regexMatcher";
import HomeLayout from "../../Layouts/HomeLayout";
import { resetPassword } from "../../Redux/Slices/AuthSlice";

function ResetPassword() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { resetToken } = useParams();

    const [data, setData] = useState({ password: "", cnfPassword: "" });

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
            toast.error("Both passwords should be the same");
            return;
        }

        const response = await dispatch(resetPassword({ resetToken, password: data.password }));
        if (response?.payload?.success) navigate("/login");
    };

    const field = (name, label, placeholder) => (
        <div className="flex flex-col gap-1">
            <label className="text-lg font-semibold" htmlFor={name}>{label}</label>
            <input
                required
                type="password"
                name={name}
                id={name}
                autoComplete="new-password"
                placeholder={placeholder}
                className="bg-transparent px-2 py-1 border"
                value={data[name]}
                onChange={handleUserInput}
            />
        </div>
    );

    return (
        <HomeLayout>
            <div className="flex items-center justify-center h-[100vh]">
                <form
                    noValidate
                    onSubmit={handleFormSubmit}
                    className="flex flex-col justify-center gap-6 rounded-lg p-4 text-white w-80 h-[26rem] shadow-[0_0_10px_black]"
                >
                    <h1 className="text-center text-2xl font-bold">Reset Password</h1>

                    {field("password", "New Password", "Enter your new password")}
                    {field("cnfPassword", "Confirm New Password", "Confirm your new password")}

                    <button
                        className="w-full bg-yellow-600 hover:bg-yellow-500 transition-all ease-in-out duration-300 rounded-sm py-2 font-semibold text-lg cursor-pointer"
                        type="submit"
                    >
                        Reset Password
                    </button>
                </form>
            </div>
        </HomeLayout>
    );
}

export default ResetPassword;
