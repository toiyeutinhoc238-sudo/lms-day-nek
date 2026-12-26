import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { BsArrowCounterclockwise, BsFlag, BsQuestionCircle, BsSend } from "react-icons/bs";
import { Link } from "react-router";

import { errorMessage } from "../Helpers/apiRequest";
import axiosInstance from "../Helpers/axiosinstance";
import { formatTime } from "../Helpers/time";
import { TextAreaField } from "./FormFields";

const MAX_MESSAGE_LENGTH = 1000;

/**
 * The chatbot at one stop point. A student's conversation is kept by the server and comes back if
 * the question is closed and reopened. A teacher tries it out: nothing is saved.
 */
function StopChat({ url, stop, isAdmin, draft, onDraft, onAnswered, onContinue, onWatchAgain }) {
    const base = `${url}/${stop._id}`;
    const listRef = useRef(null);
    const [messages, setMessages] = useState([]);
    const [turnsLeft, setTurnsLeft] = useState(isAdmin ? stop.maxTurns : null);
    const [loading, setLoading] = useState(!isAdmin);
    const [sending, setSending] = useState(false);
    const [outcome, setOutcome] = useState(null);
    const [verdict, setVerdict] = useState(null);
    const [aiError, setAiError] = useState("");

    useEffect(() => {
        if (isAdmin) return undefined;
        let cancelled = false;
        axiosInstance
            .post(`${base}/open`)
            .then(({ data }) => {
                if (cancelled) return;
                // The position is what a report refers to.
                setMessages(data.messages.map((message, index) => ({ ...message, index })));
                setTurnsLeft(data.turnsLeft);
            })
            // Sending still works without the earlier messages on screen.
            .catch(() => {})
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [base, isAdmin]);

    useEffect(() => {
        const list = listRef.current;
        if (list) list.scrollTop = list.scrollHeight;
    }, [messages, sending]);

    async function onSubmit(event) {
        event.preventDefault();
        const text = draft.trim();
        if (!text) {
            toast.error("Em hãy nhập câu trả lời");
            return;
        }

        const history = [...messages, { role: "student", text }];
        setMessages(history);
        onDraft("");
        setAiError("");
        setSending(true);
        try {
            const { data } = isAdmin
                ? await axiosInstance.post(`${base}/try`, { messages: history })
                : await axiosInstance.post(`${base}/chat`, { message: text });
            setMessages((current) => [...current, { role: "tutor", text: data.reply, index: data.replyIndex }]);
            setTurnsLeft(data.turnsLeft);
            if (isAdmin) setVerdict({ passed: data.outcome === "passed", reason: data.reason, usage: data.usage });
            if (data.outcome) {
                setOutcome(data.outcome);
                if (!isAdmin) onAnswered();
            }
        } catch (failure) {
            // Nothing was recorded as a turn, so put the message back in the box.
            setMessages((current) => current.slice(0, -1));
            onDraft(text);
            const message = errorMessage(failure, "Chưa gửi được, hãy thử lại");
            if (failure.response?.status === 503) setAiError(message);
            else toast.error(message);
        } finally {
            setSending(false);
        }
    }

    async function report(index) {
        try {
            await axiosInstance.post(`${base}/report`, { index });
            setMessages((current) =>
                current.map((message) => (message.index === index ? { ...message, reported: true } : message))
            );
        } catch (failure) {
            toast.error(errorMessage(failure, "Chưa báo cáo được, hãy thử lại"));
        }
    }

    async function skip() {
        try {
            await axiosInstance.post(`${base}/skip`);
            onAnswered();
            onContinue();
        } catch (failure) {
            toast.error(errorMessage(failure, "Chưa bỏ qua được, hãy thử lại"));
        }
    }

    return (
        <form
            noValidate
            onSubmit={onSubmit}
            aria-label="Câu hỏi trong video"
            className="animate-fade-up space-y-3 border-b border-base-300 bg-primary/8 p-5"
        >
            <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                <BsQuestionCircle aria-hidden="true" />
                {stop.title} · {formatTime(stop.timeSec)}
            </p>
            <p className="whitespace-pre-line break-words text-lg font-medium">{stop.question}</p>
            <p className="text-xs text-base-content/70">
                {isAdmin
                    ? "Bạn đang thử chatbot với quyền giáo viên: không lưu gì. Học sinh không thấy đánh giá của bộ chấm."
                    : "Em đang trò chuyện với trợ lý AI, không phải người, và trợ lý có thể sai. Đừng gửi thông tin cá nhân. Cuộc trò chuyện được lưu cho giáo viên."}{" "}
                {!isAdmin && (
                    <Link to="/privacy" target="_blank" className="link">
                        Quyền riêng tư
                    </Link>
                )}
            </p>

            {loading && <span className="loading loading-dots" aria-label="Đang tải cuộc trò chuyện" />}
            {(messages.length > 0 || sending) && (
                <div ref={listRef} role="log" aria-label="Cuộc trò chuyện" tabIndex={0} className="max-h-72 overflow-y-auto">
                    {messages.map((message, position) => (
                        <div key={position} className={`chat ${message.role === "student" ? "chat-end" : "chat-start"}`}>
                            <div className="chat-header">{message.role === "student" ? (isAdmin ? "Bạn" : "Em") : "Trợ lý AI"}</div>
                            <div
                                className={`chat-bubble whitespace-pre-line break-words ${message.role === "student" ? "chat-bubble-primary" : ""}`}
                            >
                                {message.text}
                            </div>
                            {!isAdmin && message.role === "tutor" && message.index !== undefined && (
                                <div className="chat-footer">
                                    {message.reported ? (
                                        <span className="text-xs">Đã báo cáo cho thầy cô</span>
                                    ) : (
                                        <button type="button" className="btn btn-ghost btn-xs" onClick={() => report(message.index)}>
                                            <BsFlag aria-hidden="true" /> Báo cáo
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                    {sending && (
                        <div className="chat chat-start">
                            <div className="chat-bubble">
                                <span className="loading loading-dots loading-sm" aria-label="Trợ lý đang trả lời" />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {verdict && (
                <p className={`notice ${verdict.passed ? "[--notice-colour:var(--color-success)]" : "[--notice-colour:var(--color-warning)]"}`}>
                    <span>
                        <strong>Bộ chấm: {verdict.passed ? "đạt" : "chưa đạt"}.</strong> {verdict.reason} (dùng{" "}
                        {verdict.usage.promptTokens + verdict.usage.completionTokens} token)
                    </span>
                </p>
            )}

            {aiError && (
                <div role="alert" className="notice [--notice-colour:var(--color-error)]">
                    <span>
                        {isAdmin ? aiError : "Trợ lý AI đang không dùng được. Em thử gửi lại, hoặc xem tiếp để thầy cô xem sau."}
                    </span>
                    {!isAdmin && (
                        <button type="button" className="btn btn-sm" onClick={skip}>
                            Xem tiếp, chưa chấm
                        </button>
                    )}
                </div>
            )}

            {!outcome && (
                <TextAreaField
                    label={isAdmin ? "Thử trả lời như một học sinh" : "Câu trả lời của em"}
                    placeholder="Viết cả cách em suy nghĩ, không chỉ đáp số"
                    value={draft}
                    maxLength={MAX_MESSAGE_LENGTH}
                    onChange={(event) => onDraft(event.target.value)}
                    className="h-24"
                    autoFocus
                />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" className="btn btn-sm border-base-300 bg-base-100" onClick={onWatchAgain}>
                    <BsArrowCounterclockwise aria-hidden="true" /> Xem lại đoạn này
                </button>
                {!outcome && turnsLeft !== null && <span className="text-sm text-base-content/70">Còn {turnsLeft} lượt</span>}
                <div className="flex gap-2">
                    {(isAdmin || outcome) && (
                        <button
                            type="button"
                            className={`btn btn-sm ${outcome ? "btn-primary" : "border-base-300 bg-base-100"}`}
                            onClick={onContinue}
                        >
                            {isAdmin ? "Tiếp tục xem" : "Xem tiếp"}
                        </button>
                    )}
                    {!outcome && (
                        <button type="submit" className="btn btn-primary btn-sm" disabled={sending || loading}>
                            <BsSend aria-hidden="true" /> Gửi
                        </button>
                    )}
                </div>
            </div>
        </form>
    );
}

export default StopChat;
