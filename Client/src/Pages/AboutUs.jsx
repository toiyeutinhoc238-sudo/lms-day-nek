import { Link } from "react-router-dom";

import HomeLayout from "../Layouts/HomeLayout";

function AboutUs() {
    return (
        <HomeLayout>
            <div className="flex flex-col items-center justify-center gap-8 px-6 min-h-[90vh] text-center text-white">
                <h1 className="text-4xl sm:text-5xl text-yellow-500 font-semibold">Giới thiệu</h1>
                <p className="max-w-2xl text-lg sm:text-xl text-gray-200">
                    Nơi tập hợp các khóa học và bài giảng video. Chọn một khóa học, đăng nhập và học theo nhịp độ của
                    riêng bạn.
                </p>
                <Link
                    to="/courses"
                    className="px-5 py-3 rounded-md font-semibold text-lg bg-yellow-500 hover:bg-yellow-600 transition-all ease-in-out duration-300"
                >
                    Khám phá khóa học
                </Link>
            </div>
        </HomeLayout>
    );
}

export default AboutUs;
