import { useSelector } from "react-redux";
import { Link } from "react-router-dom";

import { optimizedImage } from "../../Helpers/cloudinary";
import { ROLE_LABELS } from "../../Helpers/labels";
import HomeLayout from "../../Layouts/HomeLayout";

const linkClass =
    "flex-1 bg-yellow-600 hover:bg-yellow-500 transition-all ease-in-out duration-300 text-center rounded-md font-semibold py-2";

function Profile() {
    const userData = useSelector((state) => state.auth.data);
    const isGoogleAccount = userData?.authProvider === "google";

    return (
        <HomeLayout>
            <div className="min-h-[90vh] flex items-center justify-center">
                <div className="my-10 flex flex-col gap-4 rounded-lg p-4 text-white w-[80vw] sm:w-96 shadow-[0_0_10px_black]">
                    <img
                        className="w-40 h-40 object-cover m-auto rounded-full border border-black"
                        src={optimizedImage(userData?.avatar?.secure_url, 320)}
                        alt="Ảnh đại diện của bạn"
                    />

                    <h1 className="text-xl font-semibold text-center capitalize">{userData?.fullName}</h1>

                    <div className="grid grid-cols-[auto_1fr] gap-x-4 break-all">
                        <p>Email:</p>
                        <p>{userData?.email}</p>
                        <p>Vai trò:</p>
                        <p>{ROLE_LABELS[userData?.role]}</p>
                        <p>Đăng nhập:</p>
                        <p>{isGoogleAccount ? "Google" : "Email và mật khẩu"}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                        {!isGoogleAccount && (
                            <Link to="/change-password" className={linkClass}>
                                Đổi mật khẩu
                            </Link>
                        )}
                        <Link to="/user/editprofile" className={linkClass}>
                            Sửa hồ sơ
                        </Link>
                    </div>
                </div>
            </div>
        </HomeLayout>
    );
}

export default Profile;
