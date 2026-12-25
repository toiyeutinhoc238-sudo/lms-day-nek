import { BsPlayCircle } from "react-icons/bs";
import { Link } from "react-router";

import CourseImage from "./CourseImage";

// Vietnamese given names come last: "Nguyễn Văn An" is shown as "A".
const initialOf = (name = "") => [...(name.trim().split(/\s+/).at(-1) ?? "")][0]?.toUpperCase() ?? "?";

function CourseCard({ data, heading: Heading = "h2" }) {
    return (
        <Link
            to="/course/description"
            state={{ ...data }}
            className="surface group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
            <div className="relative aspect-video overflow-hidden">
                <CourseImage
                    src={data.thumbnail?.secure_url}
                    width={640}
                    className="size-full transition-transform duration-500 group-hover:scale-105"
                />
                {data.category && (
                    <span className="absolute top-3 left-3 max-w-[85%] truncate rounded-full bg-neutral/85 px-3 py-1 text-xs font-semibold text-neutral-content backdrop-blur-sm">
                        {data.category}
                    </span>
                )}
            </div>

            <div className="flex flex-1 flex-col gap-2 p-5">
                <Heading className="line-clamp-2 text-lg leading-snug font-semibold group-hover:text-primary">
                    {data.title}
                </Heading>
                <p className="line-clamp-2 text-sm text-base-content/70">{data.description}</p>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-base-300 pt-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                        <span
                            aria-hidden="true"
                            className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/12 text-xs font-bold text-primary"
                        >
                            {initialOf(data.createdBy)}
                        </span>
                        <span className="truncate">{data.createdBy}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-base-content/70">
                        <BsPlayCircle aria-hidden="true" />
                        {data.numberOfLectures} bài giảng
                    </span>
                </div>
            </div>
        </Link>
    );
}

export function CourseCardSkeleton() {
    return (
        <div className="surface overflow-hidden" aria-hidden="true">
            <div className="skeleton aspect-video w-full rounded-none" />
            <div className="space-y-3 p-5">
                <div className="skeleton h-5 w-3/4" />
                <div className="skeleton h-4 w-full" />
                <div className="skeleton h-4 w-1/2" />
            </div>
        </div>
    );
}

export default CourseCard;
