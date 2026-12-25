import { Link } from "react-router-dom";

import HomeLayout from "../Layouts/HomeLayout";

const buttonClass =
    "inline-block px-5 py-3 rounded-md font-semibold text-lg hover:bg-yellow-600 transition-all ease-in-out duration-300";

function HomePage() {
    return (
        <HomeLayout>
            <div className="flex flex-col items-center justify-center gap-6 px-6 min-h-[90vh] text-center text-white">
                <h1 className="text-4xl sm:text-5xl font-semibold">
                    Học cùng <span className="text-yellow-500 font-bold">khóa học trực tuyến</span>
                </h1>
                <p className="max-w-2xl text-lg sm:text-xl text-gray-200">
                    Xem danh mục khóa học, đăng nhập và học các bài giảng video miễn phí.
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                    <Link to="/courses" className={`${buttonClass} bg-yellow-500`}>
                        Khám phá khóa học
                    </Link>
                    <Link to="/contact" className={`${buttonClass} border border-yellow-500`}>
                        Liên hệ
                    </Link>
                </div>
            </div>
        </HomeLayout>
    );
}

export default HomePage;
