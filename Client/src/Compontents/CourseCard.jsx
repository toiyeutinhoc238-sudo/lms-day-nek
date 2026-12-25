import { Link } from "react-router-dom";

import { optimizedImage } from "../Helpers/cloudinary";

function CourseCard({ data }) {
    return (
        <Link
            to="/course/description"
            state={{ ...data }}
            className="block text-white w-[20rem] h-[400px] shadow-lg rounded cursor-pointer group overflow-hidden hover:shadow-[0_0_10px_black] focus-visible:outline focus-visible:outline-yellow-500"
        >
            <div className="overflow-hidden rounded-t-lg">
                <img
                    className="h-48 w-full object-cover group-hover:scale-110 transition-transform ease-in-out duration-300"
                    src={optimizedImage(data?.thumbnail?.secure_url, 640)}
                    alt={`${data?.title} thumbnail`}
                    loading="lazy"
                    decoding="async"
                />
            </div>
            <div className="p-5 space-y-1">
                <h2 className="text-xl font-bold text-yellow-500 line-clamp-2">{data?.title}</h2>
                <p className="line-clamp-2">{data?.description}</p>
                <p className="font-semibold">
                    <span className="text-yellow-500 font-bold">Category : </span>
                    {data?.category}
                </p>
                <p className="font-semibold">
                    <span className="text-yellow-500 font-bold">Instructor : </span>
                    {data?.createdBy}
                </p>
            </div>
        </Link>
    );
}

export default CourseCard;
