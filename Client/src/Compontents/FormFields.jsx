import { useId, useState } from "react";
import { BsCheckCircleFill, BsCircle, BsEye, BsEyeSlash, BsLock } from "react-icons/bs";

import { PASSWORD_CHECKS } from "../Helpers/regexMatcher";

export function TextField({ label, icon: Icon, ...props }) {
    const id = useId();

    return (
        <div className="space-y-1.5">
            <label htmlFor={id} className="block text-sm font-medium">
                {label}
            </label>
            <div className="input w-full">
                {Icon && <Icon className="opacity-60" aria-hidden="true" />}
                <input id={id} className="grow" {...props} />
            </div>
        </div>
    );
}

export function PasswordField({ label, ...props }) {
    const id = useId();
    const [visible, setVisible] = useState(false);
    const toggleLabel = visible ? "Ẩn mật khẩu" : "Hiện mật khẩu";

    return (
        <div className="space-y-1.5">
            <label htmlFor={id} className="block text-sm font-medium">
                {label}
            </label>
            <div className="input w-full">
                <BsLock className="opacity-60" aria-hidden="true" />
                <input id={id} className="grow" {...props} type={visible ? "text" : "password"} />
                <button
                    type="button"
                    className="-mr-1 cursor-pointer rounded-full p-1.5 opacity-70 hover:opacity-100"
                    aria-label={toggleLabel}
                    title={toggleLabel}
                    onClick={() => setVisible((value) => !value)}
                >
                    {visible ? <BsEyeSlash /> : <BsEye />}
                </button>
            </div>
        </div>
    );
}

/** Ticks off the password rules while the password is typed. */
export function PasswordChecklist({ value }) {
    return (
        <ul className="space-y-1 text-xs" aria-label="Yêu cầu mật khẩu">
            {PASSWORD_CHECKS.map((check) => {
                const passed = check.test(value);
                return (
                    <li
                        key={check.label}
                        className={`flex items-center gap-2 ${passed ? "text-success" : "text-base-content/70"}`}
                    >
                        {passed ? <BsCheckCircleFill aria-hidden="true" /> : <BsCircle aria-hidden="true" />}
                        {check.label}
                        <span className="sr-only">{passed ? " (đạt)" : " (chưa đạt)"}</span>
                    </li>
                );
            })}
        </ul>
    );
}

export function TextAreaField({ label, value, maxLength, className = "", ...props }) {
    const id = useId();

    return (
        <div className="space-y-1.5">
            <label htmlFor={id} className="block text-sm font-medium">
                {label}
            </label>
            <textarea
                id={id}
                value={value}
                maxLength={maxLength}
                className={`textarea w-full resize-y ${className}`}
                {...props}
            />
            {maxLength && (
                <p className="text-right text-xs text-base-content/70">
                    {value.length}/{maxLength}
                </p>
            )}
        </div>
    );
}
