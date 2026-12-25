import { useState } from "react";
import toast from "react-hot-toast";

import { errorMessage } from "../Helpers/apiRequest";
import axiosInstance from "../Helpers/axiosinstance";
import { isEmail } from "../Helpers/regexMatcher";
import HomeLayout from "../Layouts/HomeLayout";

const EMPTY = { name: "", email: "", message: "" };
const inputClass = "bg-transparent border px-2 py-1 rounded-sm";

function Contact() {
    const [userInput, setUserInput] = useState(EMPTY);
    const [submitting, setSubmitting] = useState(false);

    function handleInputChange({ target: { name, value } }) {
        setUserInput((current) => ({ ...current, [name]: value }));
    }

    async function onFormSubmit(event) {
        event.preventDefault();
        if (!userInput.email || !userInput.name || !userInput.message) {
            toast.error("All fields are mandatory");
            return;
        }
        if (!isEmail(userInput.email)) {
            toast.error("Invalid Email");
            return;
        }

        setSubmitting(true);
        const request = axiosInstance.post("/contact", userInput);
        toast.promise(request, {
            loading: "Submitting your message....",
            success: "Form submitted successfully",
            error: (failure) => errorMessage(failure, "Failed to submit the form"),
        });
        try {
            await request;
            setUserInput(EMPTY);
        } catch {
            // the toast above has already explained the failure
        } finally {
            setSubmitting(false);
        }
    }

    const field = (name, label, type, placeholder, maxLength) => (
        <div className="flex flex-col w-full gap-1">
            <label htmlFor={name} className="text-xl font-semibold">{label}</label>
            <input
                className={inputClass}
                type={type}
                name={name}
                id={name}
                maxLength={maxLength}
                placeholder={placeholder}
                onChange={handleInputChange}
                value={userInput[name]}
            />
        </div>
    );

    return (
        <HomeLayout>
            <div className="flex items-center justify-center h-[90vh] md:h-[100vh]">
                <form
                    noValidate
                    onSubmit={onFormSubmit}
                    className="flex flex-col items-center justify-center gap-2 p-5 rounded-md text-white shadow-[0_0_10px_black] sm:w-[22rem] w-[80vw]"
                >
                    <h1 className="text-3xl font-semibold">Contact Form</h1>

                    {field("name", "Name", "text", "Enter your name...", 100)}
                    {field("email", "Email", "email", "Enter your email...", 254)}

                    <div className="flex flex-col w-full gap-1">
                        <label htmlFor="message" className="text-xl font-semibold">Message</label>
                        <textarea
                            className={`${inputClass} resize-none h-40`}
                            name="message"
                            id="message"
                            maxLength={2000}
                            placeholder="Enter your message..."
                            onChange={handleInputChange}
                            value={userInput.message}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-yellow-600 hover:bg-yellow-500 transition-all ease-in-out duration-300 rounded-sm py-2 font-semibold text-lg cursor-pointer disabled:opacity-60"
                    >
                        Submit
                    </button>
                </form>
            </div>
        </HomeLayout>
    );
}

export default Contact;
