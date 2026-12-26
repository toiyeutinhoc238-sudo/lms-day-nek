import { useLayoutEffect, useRef } from "react";
import toast from "react-hot-toast";

/** The one-time link a teacher hands to a student who cannot get in. */
function ResetLinkDialog({ url, email, onClose }) {
    const dialog = useRef(null);
    const field = useRef(null);

    useLayoutEffect(() => {
        const node = dialog.current;
        node.showModal();
        return () => node.close();
    }, []);

    async function copy() {
        try {
            await navigator.clipboard.writeText(url);
            toast.success("Đã sao chép liên kết");
        } catch {
            // Without permission to copy, leave it selected for copying by hand.
            field.current.select();
        }
    }

    return (
        <dialog
            ref={dialog}
            aria-labelledby="reset-link-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            className="animate-fade-up m-auto w-[calc(100vw-2rem)] max-w-lg rounded-box border border-base-300 bg-base-100 text-base-content shadow-2xl backdrop:bg-black/50"
        >
            <div className="space-y-4 p-6">
                <h2 id="reset-link-title" className="text-lg font-bold">
                    Liên kết đặt lại mật khẩu
                </h2>
                <p className="text-sm break-words text-base-content/75">
                    Chỉ đưa liên kết này cho đúng chủ tài khoản <strong>{email}</strong>. Liên kết hết hạn sau 15 phút và
                    chỉ dùng được một lần.
                </p>
                <input
                    ref={field}
                    readOnly
                    value={url}
                    aria-label="Liên kết đặt lại mật khẩu"
                    onFocus={(event) => event.target.select()}
                    className="input w-full font-mono text-xs"
                />
                <div className="flex justify-end gap-2">
                    <button type="button" className="btn btn-ghost" onClick={onClose}>
                        Đóng
                    </button>
                    <button type="button" className="btn btn-primary" onClick={copy}>
                        Sao chép
                    </button>
                </div>
            </div>
        </dialog>
    );
}

export default ResetLinkDialog;
