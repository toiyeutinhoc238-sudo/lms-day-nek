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
            toast.error("All fields are mandatory");
            return;
        }
        if (!isEmail(email)) {
            toast.error("Invalid email id");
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
                    <h1 className="text-center text-2xl font-bold">Forgot Password</h1>

                    <p>
                        Enter your registered email, we will send you a verification link on your registered email from
                        which you can reset your password
                    </p>

                    <input
                        required
                        type="email"
                        id="email"
                        autoComplete="email"
                        aria-label="Registered email"
                        placeholder="Enter your registered email"
                        className="bg-transparent px-2 py-1 border"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                    />

                    <button
                        className="w-full bg-yellow-600 hover:bg-yellow-500 transition-all ease-in-out duration-300 rounded-sm py-2 font-semibold text-lg cursor-pointer disabled:opacity-60"
                        type="submit"
                        disabled={submitting}
                    >
                        Get Verification Link
                    </button>

                    <p className="text-center">
                        Already have an account ?{" "}
                        <Link to="/login" className="link text-accent">
                            Login
                        </Link>
                    </p>
                </form>
            </div>
        </HomeLayout>
    );
}

export default ForgetPassword;
