import { BsCalendar3, BsEnvelope, BsShieldCheck } from "react-icons/bs";
import { useSelector } from "react-redux";
import { Link } from "react-router";

import Avatar from "../../Compontents/Avatar";
import { ROLE_LABELS } from "../../Helpers/labels";
import { usePageTitle } from "../../Helpers/usePageTitle";

function Profile() {
    const userData = useSelector((state) => state.auth.data);
    const isGoogleAccount = userData?.authProvider === "google";
    usePageTitle("Hồ sơ của tôi");

    const details = [
        { icon: BsEnvelope, label: "Email", value: userData?.email },
        { icon: BsShieldCheck, label: "Đăng nhập bằng", value: isGoogleAccount ? "Google" : "Email và mật khẩu" },
        ...(userData?.createdAt
            ? [{ icon: BsCalendar3, label: "Tham gia từ", value: new Date(userData.createdAt).toLocaleDateString("vi-VN") }]
            : []),
    ];

    return (
        <section className="mx-auto max-w-2xl px-4 py-10">
            <div className="surface overflow-hidden">
                <div aria-hidden="true" className="h-32 bg-linear-to-r from-primary to-secondary" />
                <div className="px-6 pb-6">
                    <Avatar
                        src={userData?.avatar?.secure_url}
                        size={320}
                        alt="Ảnh đại diện của bạn"
                        className="-mt-16 size-32 border-4 border-base-100 bg-base-100"
                    />
                    <h1 className="mt-3 text-2xl font-bold break-words capitalize">{userData?.fullName}</h1>
                    <span className="badge badge-soft badge-primary mt-2">{ROLE_LABELS[userData?.role]}</span>

                    <dl className="mt-6 divide-y divide-base-300 border-y border-base-300">
                        {details.map((detail) => (
                            // Stacked on phones, so that addresses are not broken in the middle of a word.
                            <div key={detail.label} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-3">
                                <dt className="flex items-center gap-3 text-sm text-base-content/70 sm:w-44 sm:shrink-0">
                                    <detail.icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                                    {detail.label}
                                </dt>
                                <dd className="min-w-0 pl-7 font-medium wrap-anywhere sm:pl-0">{detail.value}</dd>
                            </div>
                        ))}
                    </dl>

                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link to="/user/editprofile" className="btn btn-primary flex-1">
                            Sửa hồ sơ
                        </Link>
                        {!isGoogleAccount && (
                            <Link to="/change-password" className="btn flex-1 border-base-300 bg-base-100">
                                Đổi mật khẩu
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

export default Profile;
