import { BsExclamationTriangle, BsInbox } from "react-icons/bs";

export function EmptyState({ icon: Icon = BsInbox, title, message, children }) {
    return (
        <div className="surface flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
                <Icon className="size-7" aria-hidden="true" />
            </span>
            <p className="text-lg font-semibold">{title}</p>
            {message && <p className="max-w-md text-base-content/70">{message}</p>}
            {children}
        </div>
    );
}

export function ErrorState({ title, message, onRetry }) {
    return (
        <EmptyState icon={BsExclamationTriangle} title={title} message={message}>
            {onRetry && (
                <button type="button" className="btn btn-primary" onClick={onRetry}>
                    Thử lại
                </button>
            )}
        </EmptyState>
    );
}
