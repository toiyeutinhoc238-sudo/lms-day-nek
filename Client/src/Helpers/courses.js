/** Lower case without Vietnamese accents, so that typing "lap trinh" finds "Lập trình". */
export function normalizeText(text) {
    return (text ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[đĐ]/g, "d")
        .toLowerCase();
}

/** Totals for the figures on screen, all counted from the courses the server returned. */
export function summarizeCourses(courses) {
    const byCategory = new Map();
    let lectures = 0;
    for (const course of courses) {
        lectures += course.numberOfLectures || 0;
        if (course.category) byCategory.set(course.category, (byCategory.get(course.category) || 0) + 1);
    }
    return {
        courses: courses.length,
        lectures,
        categories: [...byCategory]
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "vi")),
    };
}

export const SORT_OPTIONS = {
    newest: {
        label: "Mới nhất",
        compare: (a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""),
    },
    title: {
        label: "Tên A → Z",
        compare: (a, b) => (a.title || "").localeCompare(b.title || "", "vi"),
    },
    lectures: {
        label: "Nhiều bài giảng nhất",
        compare: (a, b) => (b.numberOfLectures || 0) - (a.numberOfLectures || 0),
    },
};
