import { useState } from "react";
import toast from "react-hot-toast";
import { BsEnvelope, BsPerson, BsSend } from "react-icons/bs";

import { TextAreaField, TextField } from "../Compontents/FormFields";
import { errorMessage } from "../Helpers/apiRequest";
import axiosInstance from "../Helpers/axiosinstance";
import { isEmail } from "../Helpers/regexMatcher";
import { usePageTitle } from "../Helpers/usePageTitle";

const EMPTY = { name: "", email: "", message: "" };

function Contact() {
    const [userInput, setUserInput] = useState(EMPTY);
    const [submitting, setSubmitting] = useState(false);
    usePageTitle("Liên hệ");

    function handleInputChange({ target: { name, value } }) {
        setUserInput((current) => ({ ...current, [name]: value }));
    }

    async function onFormSubmit(event) {
        event.preventDefault();
        if (!userInput.email || !userInput.name || !userInput.message) {
            toast.error("Vui lòng điền đầy đủ thông tin");
            return;
        }
        if (!isEmail(userInput.email)) {
            toast.error("Email không hợp lệ");
            return;
        }

        setSubmitting(true);
        const request = axiosInstance.post("/contact", userInput);
        toast.promise(request, {
            loading: "Đang gửi tin nhắn...",
            success: "Đã gửi tin nhắn",
            error: (failure) => errorMessage(failure, "Gửi tin nhắn không thành công"),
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

    return (
        <section className="mx-auto grid max-w-5xl items-start gap-10 px-4 py-12 lg:grid-cols-[1fr_1.2fr] lg:py-16">
            <div>
                <h1 className="text-4xl font-bold tracking-tight">
                    Liên hệ <span className="text-gradient inline-block">với chúng tôi</span>
                </h1>
                <p className="mt-4 text-lg text-base-content/75">
                    Bạn có câu hỏi về khóa học hoặc tài khoản? Hãy gửi tin nhắn cho quản trị viên. Địa chỉ email bạn
                    nhập sẽ được dùng để trả lời.
                </p>
            </div>

            <form noValidate onSubmit={onFormSubmit} className="surface space-y-4 p-6 sm:p-8">
                <TextField
                    label="Họ tên"
                    icon={BsPerson}
                    type="text"
                    name="name"
                    autoComplete="name"
                    maxLength={100}
                    placeholder="Nhập tên của bạn..."
                    value={userInput.name}
                    onChange={handleInputChange}
                />
                <TextField
                    label="Email"
                    icon={BsEnvelope}
                    type="email"
                    name="email"
                    autoComplete="email"
                    maxLength={254}
                    placeholder="Nhập email của bạn..."
                    value={userInput.email}
                    onChange={handleInputChange}
                />
                <TextAreaField
                    label="Nội dung"
                    name="message"
                    maxLength={2000}
                    placeholder="Nhập nội dung..."
                    value={userInput.message}
                    onChange={handleInputChange}
                    className="h-40"
                />
                <button type="submit" disabled={submitting} className="btn btn-primary btn-block">
                    <BsSend aria-hidden="true" /> Gửi
                </button>
            </form>
        </section>
    );
}

export default Contact;
