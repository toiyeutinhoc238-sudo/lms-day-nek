import { useLayoutEffect, useRef } from "react";

import { formatDuration, secondsOf, STATUS, statusOf } from "../Helpers/results";

/** Everything one student did at one stop. */
function RecordDialog({ record, stop, studentName, onClose, onDelete }) {
    const dialog = useRef(null);

    useLayoutEffect(() => {
        const node = dialog.current;
        node.showModal();
        return () => node.close();
    }, []);

    const status = STATUS[statusOf(record)];
    const seconds = secondsOf(record);

    return (
        <dialog
            ref={dialog}
            aria-labelledby="record-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => event.target === dialog.current && onClose()}
            className="animate-fade-up m-auto max-h-[85dvh] w-[calc(100vw-2rem)] max-w-2xl rounded-box border border-base-300 bg-base-100 text-base-content shadow-2xl backdrop:bg-black/50"
        >
            <div className="space-y-4 p-6">
                <div>
                    <h2 id="record-title" className="text-lg font-bold break-words">
                        {studentName}
                    </h2>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-base-content/70">
                        <span className={`badge badge-sm ${status.badge}`}>{status.label}</span>
                        {stop.title}
                        {seconds !== null && <span>· {formatDuration(seconds)}</span>}
                    </p>
                </div>
                <p className="whitespace-pre-line break-words font-medium">{record.question || stop.question}</p>

                {record.messages.length > 0 ? (
                    <div>
                        {record.messages.map((message, position) => (
                            <div key={position} className={`chat ${message.role === "student" ? "chat-end" : "chat-start"}`}>
                                <div className="chat-header">{message.role === "student" ? "Học sinh" : "Trợ lý AI"}</div>
                                <div
                                    className={`chat-bubble whitespace-pre-line break-words ${message.role === "student" ? "chat-bubble-primary" : ""}`}
                                >
                                    {message.text}
                                </div>
                                {message.reported && (
                                    <div className="chat-footer">
                                        <span className="badge badge-sm badge-warning">Học sinh báo cáo câu này</span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="whitespace-pre-line break-words rounded-box bg-base-200 p-4">
                        {record.answer || "Học sinh đã mở câu hỏi nhưng chưa gửi câu trả lời."}
                    </p>
                )}

                <div className="flex flex-wrap justify-between gap-2">
                    <button type="button" className="btn btn-ghost text-error" onClick={onDelete}>
                        Xóa dữ liệu của học sinh này
                    </button>
                    <button type="button" className="btn btn-primary" onClick={onClose}>
                        Đóng
                    </button>
                </div>
            </div>
        </dialog>
    );
}

export default RecordDialog;
