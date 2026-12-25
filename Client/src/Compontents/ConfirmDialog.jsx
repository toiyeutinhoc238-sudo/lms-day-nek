import { useLayoutEffect, useRef } from "react";

/** A themed replacement for window.confirm(). Escape and the backdrop mean "no". */
function ConfirmDialog({ title, message, confirmLabel, danger = false, onAnswer }) {
    const dialog = useRef(null);

    // A layout effect, so that the dialog is still on the page when it is closed again.
    useLayoutEffect(() => {
        const node = dialog.current;
        node.showModal(); // focuses the first button, which is the safe answer
        return () => node.close(); // hands the focus back to where it was
    }, []);

    return (
        <dialog
            ref={dialog}
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            onCancel={(event) => {
                event.preventDefault();
                onAnswer(false);
            }}
            // The backdrop is part of the dialog element: a click on it targets the dialog itself.
            onClick={(event) => event.target === dialog.current && onAnswer(false)}
            className="animate-fade-up m-auto w-[calc(100vw-2rem)] max-w-md rounded-box border border-base-300 bg-base-100 text-base-content shadow-2xl backdrop:bg-black/50"
        >
            <div className="p-6">
                <h2 id="confirm-title" className="text-lg font-bold">
                    {title}
                </h2>
                <p id="confirm-message" className="mt-2 break-words text-base-content/75">
                    {message}
                </p>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                    <button type="button" className="btn btn-ghost" onClick={() => onAnswer(false)}>
                        Hủy
                    </button>
                    <button
                        type="button"
                        className={`btn ${danger ? "btn-error" : "btn-primary"}`}
                        onClick={() => onAnswer(true)}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </dialog>
    );
}

export default ConfirmDialog;
