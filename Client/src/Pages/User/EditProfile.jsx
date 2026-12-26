import { useState } from "react";
import toast from "react-hot-toast";
import { BsCamera, BsPerson } from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router";

import AuthCard from "../../Compontents/AuthCard";
import Avatar from "../../Compontents/Avatar";
import { TextField } from "../../Compontents/FormFields";
import { shrinkImage } from "../../Helpers/image";
import { useObjectUrl } from "../../Helpers/useObjectUrl";
import { usePageTitle } from "../../Helpers/usePageTitle";
import { getUserData, updateProfile } from "../../Redux/Slices/AuthSlice";

function EditProfile() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const user = useSelector((state) => state.auth.data);
    usePageTitle("Sửa hồ sơ");

    const [fullName, setFullName] = useState(user?.fullName ?? "");
    const [avatar, setAvatar] = useState(null);
    const [saving, setSaving] = useState(false);
    const preview = useObjectUrl(avatar) || user?.avatar?.secure_url;

    async function onFormSubmit(event) {
        event.preventDefault();

        if (fullName.trim().length < 2) {
            toast.error("Họ tên cần ít nhất 2 ký tự");
            return;
        }
        if (!avatar && fullName.trim().toLowerCase() === user?.fullName) {
            toast.error("Chưa có thay đổi nào");
            return;
        }

        setSaving(true);
        const formData = new FormData();
        formData.append("fullName", fullName);
        if (avatar) formData.append("avatar", await shrinkImage(avatar, 512));

        const response = await dispatch(updateProfile(formData));
        setSaving(false);

        if (updateProfile.fulfilled.match(response)) {
            await dispatch(getUserData());
            navigate("/user/profile");
        }
    }

    return (
        <AuthCard
            title="Sửa hồ sơ"
            footer={
                <Link to="/user/profile" className="link link-primary font-medium">
                    Về trang hồ sơ
                </Link>
            }
        >
            <form noValidate onSubmit={onFormSubmit} className="space-y-4">
                <div className="text-center">
                    <input
                        onChange={(event) => setAvatar(event.target.files[0] ?? null)}
                        className="peer sr-only"
                        type="file"
                        id="image_uploads"
                        accept=".jpg,.jpeg,.png,.webp"
                    />
                    <label
                        htmlFor="image_uploads"
                        className="inline-flex cursor-pointer flex-col items-center gap-2 rounded-box p-1 peer-focus-visible:outline-2 peer-focus-visible:outline-primary"
                    >
                        <span className="relative">
                            <Avatar src={preview} size={320} className="size-28 border-4 border-base-300" />
                            <span className="absolute -right-1 -bottom-1 grid size-9 place-items-center rounded-full bg-primary text-primary-content">
                                <BsCamera aria-hidden="true" />
                            </span>
                        </span>
                        <span className="text-sm font-medium text-primary">Đổi ảnh</span>
                    </label>
                </div>

                <TextField
                    label="Họ và tên"
                    icon={BsPerson}
                    type="text"
                    name="fullName"
                    required
                    maxLength={50}
                    placeholder="Nhập họ và tên..."
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                />
                <button type="submit" disabled={saving} className="btn btn-primary btn-block">
                    {saving && <span className="loading loading-spinner loading-sm" />}
                    Cập nhật hồ sơ
                </button>
            </form>
        </AuthCard>
    );
}

export default EditProfile;
