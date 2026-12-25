import { useSelector } from "react-redux";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import { optimizedImage } from "../../Helpers/cloudinary";
import HomeLayout from "../../Layouts/HomeLayout";

const actionClass =
    "bg-yellow-600 text-xl rounded-md font-bold px-5 py-3 w-full hover:bg-yellow-500 transition-all ease-in-out duration-300";

function CourseDescripition() {
    const location = useLocation();
    const { state } = location;
    const navigate = useNavigate();
    const { isLoggedIn } = useSelector((state) => state.auth);

    if (!state?._id) return <Navigate to="/courses" replace />;

    return (
        <HomeLayout>
            <div className="min-h-[90vh] pt-12 px-4 md:px-20 flex flex-col items-center justify-center text-white">
                <div className="flex flex-col items-center justify-center md:shadow-[0_0_10px_black] w-full md:w-[50rem]">
                    <h1 className="mt-5 text-3xl font-bold text-yellow-500 mb-2 text-center">{state.title}</h1>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-10 py-10 w-full md:w-[80%]">
                        <div className="space-y-3">
                            <img
                                className="w-full h-64 object-cover"
                                alt={`${state.title} thumbnail`}
                                src={optimizedImage(state.thumbnail?.secure_url, 800)}
                            />
                            <div className="flex flex-col items-center justify-center text-xl font-semibold">
                                <p>Total lectures : {state.numberOfLectures}</p>
                                <p>Instructor : {state.createdBy}</p>
                            </div>
                        </div>

                        <div className="space-y-3 text-xl">
                            <p className="text-yellow-500">Course description:</p>
                            <p className="lg:h-60">{state.description}</p>
                            {isLoggedIn ? (
                                <button
                                    onClick={() => navigate("/course/displaylecture", { state: { ...state } })}
                                    className={actionClass}
                                >
                                    Watch lectures
                                </button>
                            ) : (
                                <button
                                    onClick={() => navigate("/login", { state: { from: location } })}
                                    className={actionClass}
                                >
                                    Login to watch lectures
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </HomeLayout>
    );
}

export default CourseDescripition;
