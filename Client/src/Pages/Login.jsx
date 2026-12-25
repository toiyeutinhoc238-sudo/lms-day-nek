import { useState } from "react";
import { toast } from "react-hot-toast";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";

import GoogleLoginButton from "../Compontents/Auth/GoogleLoginButton";
import HomeLayout from "../Layouts/HomeLayout";
import { login } from "../Redux/Slices/AuthSlice";

function Login() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const [loginData, setloginData] = useState({ email: "", password: "" });
    const [submitting, setSubmitting] = useState(false);

    function handleUserInput({ target: { name, value } }) {
        setloginData((current) => ({ ...current, [name]: value }));
    }

    async function onLogin(event) {
        event.preventDefault();
        if (!loginData.email || !loginData.password) {
            toast.error("Please fill all the details");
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
        <HomeLayout>
            <div className="flex items-center justify-center h-[90vh]">
                <form
                    noValidate
                    onSubmit={onLogin}
                    className="flex flex-col justify-center gap-3 rounded-lg text-white p-4 w-80 shadow-[0_0_10px_black]"
                >
                    <h1 className="text-center text-2xl font-bold">Login Page</h1>

                    <div className="flex flex-col gap-1">
                        <label htmlFor="email" className="font-semibold">Email</label>
                        <input
                            type="email"
                            required
                            name="email"
                            id="email"
                            autoComplete="email"
                            placeholder="Enter your email...."
                            className="bg-transparent px-2 py-1 border"
                            onChange={handleUserInput}
                            value={loginData.email}
                        />
                    </div>

                    <div className="flex flex-col gap-1">
                        <label htmlFor="password" className="font-semibold">Password</label>
                        <input
                            type="password"
                            required
                            name="password"
                            id="password"
                            autoComplete="current-password"
                            placeholder="Enter your password...."
                            className="bg-transparent px-2 py-1 border"
                            onChange={handleUserInput}
                            value={loginData.password}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="mt-2 bg-yellow-600 hover:bg-yellow-500 py-2 font-semibold text-lg cursor-pointer transition-all ease-in-out duration-300 rounded-sm disabled:opacity-60"
                    >
                        Login
                    </button>

                    <GoogleLoginButton onSuccess={redirectAfterLogin} />

                    <Link to="/forget-password" className="text-center link text-accent">
                        Forgot Password
                    </Link>

                    <p className="text-center">
                        Do not have an account ? <Link to="/signup" className="link text-accent">Signup</Link>
                    </p>
                </form>
            </div>
        </HomeLayout>
    );
}

export default Login;
