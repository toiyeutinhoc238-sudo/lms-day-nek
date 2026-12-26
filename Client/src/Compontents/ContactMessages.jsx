import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BsEnvelope } from "react-icons/bs";

import { errorMessage } from "../Helpers/apiRequest";
import axiosInstance from "../Helpers/axiosinstance";
import { useConfirm } from "../Helpers/useConfirm";

/** Messages from the contact page, until a teacher deletes them. Nothing to show, nothing shown. */
function ContactMessages() {
    const [load, setLoad] = useState({ status: "loading", messages: [] });
    const [attempt, setAttempt] = useState(0);
    const [confirm, confirmDialog] = useConfirm();

    useEffect(() => {
        let cancelled = false;
        axiosInstance
            .get("/admin/messages")
            .then(({ data }) => {
                if (!cancelled) setLoad({ status: "ready", messages: data.messages });
            })
            .catch(() => {
                if (!cancelled) setLoad({ status: "failed", messages: [] });
            });
        return () => {
            cancelled = true;
        };
    }, [attempt]);

    async function remove(message) {
        const agreed = await confirm({
            title: "Xóa tin nhắn?",
            message: `Tin nhắn của ${message.name} sẽ bị xóa vĩnh viễn.`,
            confirmLabel: "Xóa tin nhắn",
            danger: true,
        });
        if (!agreed) return;
        try {
            await axiosInstance.delete(`/admin/messages/${message._id}`);
            setLoad((current) => ({ ...current, messages: current.messages.filter((item) => item !== message) }));
        } catch (failure) {
            toast.error(errorMessage(failure, "Chưa xóa được, hãy thử lại"));
        }
    }

    if (load.status === "failed") {
        return (
            <p role="alert" className="notice [--notice-colour:var(--color-error)]">
                <span>Không tải được tin nhắn liên hệ.</span>
                <button type="button" className="btn btn-sm" onClick={() => setAttempt((value) => value + 1)}>
                    Thử lại
                </button>
            </p>
        );
    }
    if (!load.messages.length) return null;

    return (
        <section aria-labelledby="messages-heading" className="space-y-4">
            <h2 id="messages-heading" className="flex items-center gap-3 text-2xl font-bold tracking-tight">
                <BsEnvelope className="text-primary" aria-hidden="true" />
                Tin nhắn liên hệ ({load.messages.length})
            </h2>
            <ul className="max-h-[28rem] space-y-3 overflow-y-auto" tabIndex={0} aria-label="Danh sách tin nhắn">
                {load.messages.map((message) => (
                    <li key={message._id} className="surface space-y-2 p-4">
                        <p className="text-sm text-base-content/70">
                            <strong className="text-base-content">{message.name}</strong> ·{" "}
                            <a href={`mailto:${message.email}`} className="link">
                                {message.email}
                            </a>{" "}
                            · {new Date(message.createdAt).toLocaleString("vi-VN")}
                        </p>
                        <p className="whitespace-pre-line break-words">{message.message}</p>
                        <div className="flex justify-end">
                            <button type="button" className="btn btn-ghost btn-sm text-error" onClick={() => remove(message)}>
                                Xóa
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
            {confirmDialog}
        </section>
    );
}

export default ContactMessages;
