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
            toast.error("Please fill all the details");
            return;
        }
        if (fullName.trim().length < 2) {
            toast.error("Name should be at least 2 characters");
            return;
        }
        if (!isEmail(email)) {
            toast.error("Invalid email id");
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
                    <h1 className="text-center text-2xl font-bold">Registration Page</h1>
                    <label htmlFor="image_uploads" className="cursor-pointer">
                        {preview ? (
                            <img className="w-24 h-24 object-cover rounded-full m-auto" src={preview} alt="Avatar preview" />
                        ) : (
                            <BsPersonCircle className="w-24 h-24 rounded-full m-auto" />
                        )}
                        <span className="block text-center text-sm text-accent mt-1">Choose your photo</span>
                    </label>
                    <input
                        className="sr-only"
                        type="file"
                        id="image_uploads"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={getImage}
                    />

                    {field("fullName", "Name", "text", "Enter your FullName....", "name")}
                    {field("email", "Email", "email", "Enter your email....", "email")}
                    {field("password", "Password", "password", "Enter your password....", "new-password")}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-2 bg-yellow-600 hover:bg-yellow-500 py-2 font-semibold text-lg cursor-pointer transition-all ease-in-out duration-300 rounded-sm disabled:opacity-60"
                    >
                        Create Account
                    </button>

                    <GoogleLoginButton onSuccess={() => navigate("/", { replace: true })} />
                    <p className="text-center">
                        Already have an account ? <Link to="/login" className="link text-accent">Login</Link>
                    </p>
                </form>
            </div>
        </HomeLayout>
    );
}

export default Signup;
