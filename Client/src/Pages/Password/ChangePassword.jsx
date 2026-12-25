import { useState } from "react";
import toast from "react-hot-toast";
import { AiOutlineArrowLeft } from "react-icons/ai";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import { isPassword, PASSWORD_RULE } from "../../Helpers/regexMatcher";
import HomeLayout from "../../Layouts/HomeLayout";
import { changePassword } from "../../Redux/Slices/AuthSlice";

function ChangePassword() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [userPassword, setUserPassword] = useState({ oldPassword: "", newPassword: "" });

    const handlePasswordChange = ({ target: { name, value } }) => {
        setUserPassword((current) => ({ ...current, [name]: value }));
    };

    const handleFormSubmit = async (event) => {
        event.preventDefault();
        if (!userPassword.oldPassword || !userPassword.newPassword) {
            toast.error("All fields are mandatory");
            return;
        }
        if (!isPassword(userPassword.newPassword)) {
            toast.error(PASSWORD_RULE);
            return;
        }
        const response = await dispatch(changePassword(userPassword));
        if (response?.payload?.success) navigate("/user/profile");
    };

    const field = (name, label, placeholder, autoComplete) => (
        <div className="flex flex-col gap-1">
            <label className="text-lg font-semibold" htmlFor={name}>{label}</label>
            <input
                required
                type="password"
                name={name}
                id={name}
                autoComplete={autoComplete}
                placeholder={placeholder}
                className="bg-transparent px-2 py-1 border"
                value={userPassword[name]}
                onChange={handlePasswordChange}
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
                    <h1 className="text-center text-2xl font-bold">Change Password</h1>

                    {field("oldPassword", "Old Password", "Enter your old password", "current-password")}
                    {field("newPassword", "New Password", "Enter your new password", "new-password")}

                    <Link to="/user/profile" className="link text-accent flex items-center justify-center w-full gap-2">
                        <AiOutlineArrowLeft /> Back to Profile
                    </Link>

                    <button
                        className="w-full bg-yellow-600 hover:bg-yellow-700 transition-all ease-in-out duration-300 rounded-sm py-2 font-semibold text-lg cursor-pointer"
                        type="submit"
                    >
                        Change Password
                    </button>
                </form>
            </div>
        </HomeLayout>
    );
}

export default ChangePassword;
