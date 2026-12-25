import { useId, useState } from "react";
import { toast } from "react-hot-toast";

// `accept` mixes file extensions (".png") and MIME types ("video/mp4"), as on the input.
const isAccepted = (file, accept) =>
    accept
        .split(",")
        .some((rule) => (rule.startsWith(".") ? file.name.toLowerCase().endsWith(rule) : file.type === rule));

/** A file picker that also takes a dropped file. `children` is the preview or the prompt. */
function FileDrop({ label, accept, onFile, children }) {
    const id = useId();
    const [over, setOver] = useState(false);

    function take(file) {
        if (!file) return;
        if (!isAccepted(file, accept)) {
            toast.error("Định dạng tệp không được hỗ trợ");
            return;
        }
        onFile(file);
    }

    return (
        <div>
            <input
                id={id}
                type="file"
                accept={accept}
                aria-label={label}
                className="peer sr-only"
                onChange={({ target }) => {
                    take(target.files[0]);
                    target.value = ""; // lets the same file be chosen again
                }}
            />
            <label
                htmlFor={id}
                onDragOver={(event) => {
                    event.preventDefault();
                    setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(event) => {
                    event.preventDefault();
                    setOver(false);
                    take(event.dataTransfer.files[0]);
                }}
                className={`block cursor-pointer overflow-hidden rounded-box border-2 border-dashed transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-primary ${
                    over ? "border-primary bg-primary/10" : "border-base-300 hover:border-primary/60"
                }`}
            >
                {children}
            </label>
        </div>
    );
}

export default FileDrop;
