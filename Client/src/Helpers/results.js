import { formatTime } from "./time";

export const STATUS = {
    passed: { label: "Đạt", badge: "badge-success" },
    needs_help: { label: "Cần hỗ trợ", badge: "badge-warning" },
    ungraded: { label: "Chưa chấm", badge: "badge-info" },
    answered: { label: "Đã trả lời", badge: "badge-neutral" },
    open: { label: "Đang làm", badge: "badge-ghost" },
};

export const statusOf = (record) => (record.answeredAt ? (record.outcome ?? "answered") : "open");

/** From opening the question to finishing it, idle time included. Null if either was not recorded. */
export const secondsOf = (record) =>
    record.openedAt && record.answeredAt
        ? Math.round((new Date(record.answeredAt) - new Date(record.openedAt)) / 1000)
        : null;

export const turnsOf = (record) => record.messages.filter((message) => message.role === "student").length;

/** 73 -> "1 phút 13 giây" */
export function formatDuration(seconds) {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (!minutes) return `${rest} giây`;
    return rest ? `${minutes} phút ${rest} giây` : `${minutes} phút`;
}

export function median(values) {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

export function summarize(stop, records) {
    const mine = records.filter((record) => record.stop === stop._id);
    const counts = Object.fromEntries(Object.keys(STATUS).map((status) => [status, 0]));
    for (const record of mine) counts[statusOf(record)] += 1;
    const seconds = median(mine.map(secondsOf).filter((value) => value !== null));
    return { counts, finished: mine.length - counts.open, seconds };
}

// Account names are stored in lower case. A student with no name anywhere is shown by email, as it is.
const titleCase = (name) =>
    name.includes("@") ? name : name.replace(/(^|\s)\S/g, (start) => start.toLocaleUpperCase("vi"));

export const reportsIn = (record) => record.messages.filter((message) => message.reported).length;

/**
 * Students in the order to show them, each with the name to show. Without names, the numbering
 * follows the account id read backwards: the same every time, but unrelated to the alphabet or to
 * who finished first.
 */
export function namedStudents(students, showNames) {
    if (showNames) {
        return [...students]
            .sort((a, b) => a.fullName.localeCompare(b.fullName, "vi"))
            .map((student) => ({ ...student, name: titleCase(student.fullName) }));
    }
    const scrambled = (student) => [...student._id].reverse().join("");
    return [...students]
        .sort((a, b) => scrambled(a).localeCompare(scrambled(b)))
        .map((student, position) => ({ ...student, name: `Học sinh ${position + 1}`, email: "" }));
}

/** A quoted CSV cell. Excel would run text that starts like a formula, so that text is defused. */
export function csvCell(value) {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
}

// "2026-12-26 09:30:00" in the teacher's own time zone, which spreadsheets read as a date.
const dateTime = (value) => (value ? new Date(value).toLocaleString("sv-SE") : "");

/**
 * One row per student and stop: what they did, and for students on the class list, what they have not.
 * `students` comes from namedStudents, so hidden names stay hidden.
 */
export function toCsv({ stops, students, records, hasClassList }) {
    const header = [
        "Học sinh",
        "Email",
        "Điểm dừng",
        "Dừng lúc",
        "Câu hỏi",
        "Kết quả",
        "Số lượt chat",
        "Thời gian (giây)",
        "Mở lúc",
        "Xong lúc",
        "Câu trả lời đầu tiên",
        "Hội thoại",
        "Token vào",
        "Token ra",
        "Mô hình",
        "Trong danh sách lớp",
        "Câu trả lời AI bị báo cáo",
    ];
    const inList = (student) => (hasClassList ? (student.listed ? "Có" : "Không") : "");
    const stopCells = (student, stop) => [
        student.name,
        student.email,
        stop.title,
        stop.timeSec === null ? "" : formatTime(stop.timeSec),
    ];
    const rows = students.flatMap((student) =>
        stops.flatMap((stop) => {
            const record = records.find((item) => item.student === student._id && item.stop === stop._id);
            if (!record) {
                if (!student.listed || stop.removed) return [];
                const status = student.registered ? "Chưa làm" : "Chưa đăng ký";
                const blank = (count) => Array(count).fill("");
                return [[...stopCells(student, stop), stop.question, status, ...blank(9), inList(student), ""]];
            }
            return [
                [
                    ...stopCells(student, stop),
                    record.question || stop.question,
                    STATUS[statusOf(record)].label,
                    turnsOf(record) || "",
                    secondsOf(record),
                    dateTime(record.openedAt),
                    dateTime(record.answeredAt),
                    record.answer,
                    record.messages
                        .map((message) => `${message.role === "student" ? "Học sinh" : "Trợ lý"}: ${message.text}`)
                        .join("\n"),
                    record.promptTokens || "",
                    record.completionTokens || "",
                    record.model,
                    inList(student),
                    reportsIn(record) || "",
                ],
            ];
        })
    );
    // The byte order mark tells Excel the file is UTF-8, or Vietnamese comes out garbled.
    return `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
