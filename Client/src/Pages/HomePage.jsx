import { Link } from "react-router-dom";

import homeimg from "../Assets/Images/homePageMainImage.webp";
import HomeLayout from "../Layouts/HomeLayout";

const buttonClass =
    "inline-block px-5 py-3 rounded-md font-semibold text-lg hover:bg-yellow-600 transition-all ease-in-out duration-300";

function HomePage() {
    return (
        <HomeLayout>
            <div className="pt-10 text-white flex flex-col md:flex-row items-center justify-center mx-5 gap-10 lg:mx-16 min-h-[90vh] pb-10">
                <div className="mt-16 sm:mt-0 flex flex-col justify-center md:w-1/2 space-y-6">
                    <h1 className="text-4xl sm:text-5xl font-semibold">
                        Find out best <span className="text-yellow-500 font-bold">Online Courses</span>
                    </h1>
                    <p className="text-lg sm:text-xl text-gray-200">
                        We have a large library of courses taught by highly skilled and qualified faculties at a very
                        affordable cost.
                    </p>
                    <div className="flex flex-wrap gap-4">
                        <Link to="/courses" className={`${buttonClass} bg-yellow-500`}>
                            Explore courses
                        </Link>
                        <Link to="/contact" className={`${buttonClass} border border-yellow-500`}>
                            Contact Us
                        </Link>
                    </div>
                </div>
                <div className="lg:w-1/2 flex items-center justify-center">
                    <img src={homeimg} width="612" height="408" alt="Illustration of a student learning online" />
                </div>
            </div>
        </HomeLayout>
    );
}

export default HomePage;
