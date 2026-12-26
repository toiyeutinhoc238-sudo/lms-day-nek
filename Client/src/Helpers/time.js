const pad = (value) => String(value).padStart(2, "0");

/** 552 -> "9:12" */
export function formatTime(seconds) {
    const total = Math.floor(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const rest = pad(total % 60);
    return hours ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`;
}

/** "9:12" or "552" -> 552. Anything else is null. */
export function parseTime(text) {
    const value = text.trim();
    if (!/^\d+(:[0-5]?\d){0,2}$/.test(value)) return null;
    return value.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}
