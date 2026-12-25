import { useState } from "react";
import toast from "react-hot-toast";
import { AiOutlineArrowLeft } from "react-icons/ai";
import { BsPersonCircle } from "react-icons/bs";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import { optimizedImage } from "../../Helpers/cloudinary";
import { useObjectUrl } from "../../Helpers/useObjectUrl";
import HomeLayout from "../../Layouts/HomeLayout";
import { getUserData, updateProfile } from "../../Redux/Slices/AuthSlice";

function EditProfile() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const user = useSelector((state) => state.auth.data);

    const [fullName, setFullName] = useState(user?.fullName ?? "");
    const [avatar, setAvatar] = useState(null);
    const [saving, setSaving] = useState(false);
    const preview = useObjectUrl(avatar) || optimizedImage(user?.avatar?.secure_url, 320);

    async function onFormSubmit(event) {
        event.preventDefault();

        if (fullName.trim().length < 5) {
            toast.error("Name cannot be of less than 5 characters");
            return;
        }
        if (!avatar && fullName.trim().toLowerCase() === user?.fullName) {
            toast.error("There is nothing to update");
            return;
        }

        const formData = new FormData();
        formData.append("fullName", fullName);
        if (avatar) formData.append("avatar", avatar);

        setSaving(true);
        const response = await dispatch(updateProfile(formData));
        setSaving(false);

        if (updateProfile.fulfilled.match(response)) {
            await dispatch(getUserData());
            navigate("/user/profile");
        }
    }

    return (
        <HomeLayout>
            <div className="flex items-center justify-center min-h-[100vh] py-10">
                <form
                    noValidate
                    onSubmit={onFormSubmit}
                    className="flex flex-col items-center justify-center gap-5 rounded-lg p-4 text-white w-80 min-h-[26rem] shadow-[0_0_10px_black]"
                >
                    <h1 className="text-center text-2xl font-semibold">Edit Profile</h1>

                    <label className="cursor-pointer" htmlFor="image_uploads">
                        {preview ? (
                            <img className="w-28 h-28 object-cover rounded-full m-auto" src={preview} alt="Avatar preview" />
                        ) : (
                            <BsPersonCircle className="w-28 h-28 rounded-full m-auto" />
                        )}
                        <span className="block text-sm text-accent mt-1">Change photo</span>
                    </label>
                    <input
                        onChange={(event) => setAvatar(event.target.files[0] ?? null)}
                        className="sr-only"
                        type="file"
                        id="image_uploads"
                        accept=".jpg,.jpeg,.png,.webp"
                    />

                    <div className="w-full flex flex-col gap-1">
                        <label htmlFor="fullName" className="font-semibold">
                            Full Name
                        </label>
                        <input
                            type="text"
                            required
                            id="fullName"
                            maxLength={50}
                            placeholder="Enter your FullName...."
                            className="bg-transparent px-2 py-1 border"
                            onChange={(event) => setFullName(event.target.value)}
                            value={fullName}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full mt-2 bg-yellow-600 hover:bg-yellow-500 py-2 font-semibold text-lg cursor-pointer transition-all ease-in-out duration-300 rounded-sm disabled:opacity-60"
                    >
                        Update Profile
                    </button>
                    <Link to="/user/profile" className="link text-accent flex items-center justify-center w-full gap-3">
                        <AiOutlineArrowLeft />
                        Go back to profile
                    </Link>
                </form>
            </div>
        </HomeLayout>
    );
}

export default EditProfile;
