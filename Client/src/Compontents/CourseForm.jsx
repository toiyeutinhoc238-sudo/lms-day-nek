import { useState } from "react";
import toast from "react-hot-toast";
import { AiOutlineArrowLeft } from "react-icons/ai";
import { Link } from "react-router-dom";

import { optimizedImage } from "../Helpers/cloudinary";
import { useObjectUrl } from "../Helpers/useObjectUrl";

// Mirrors the limits in Server/models/course.model.js
const LIMITS = { title: [8, 60], description: [8, 200] };
const FIELD_LABELS = { title: "Tiêu đề", description: "Mô tả" };

const inputClass = "bg-transparent px-2 py-1 border";

/** The fields shared by the "create course" and "edit course" pages. */
function CourseForm({ heading, submitLabel, backTo, initialValues = {}, currentImage, onSubmit }) {
    const [values, setValues] = useState({
        title: initialValues.title ?? "",
        createdBy: initialValues.createdBy ?? "",
        category: initialValues.category ?? "",
        description: initialValues.description ?? "",
        thumbnail: null,
    });
    const [submitting, setSubmitting] = useState(false);
    const preview = useObjectUrl(values.thumbnail) || optimizedImage(currentImage, 800);

    function handleUserInput({ target: { name, value } }) {
        setValues((current) => ({ ...current, [name]: value }));
    }

    function handleImageUpload({ target: { files } }) {
        if (files[0]) setValues((current) => ({ ...current, thumbnail: files[0] }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        const { title, createdBy, category, description, thumbnail } = values;
        if (![title, createdBy, category, description].every((value) => value.trim()) || !(thumbnail || currentImage)) {
            toast.error("Vui lòng điền đầy đủ thông tin");
            return;
        }
        for (const [field, [min]] of Object.entries(LIMITS)) {
            if (values[field].trim().length < min) {
                toast.error(`${FIELD_LABELS[field]} khóa học cần ít nhất ${min} ký tự`);
                return;
            }
        }

        setSubmitting(true);
        try {
            await onSubmit(values);
        } finally {
            setSubmitting(false);
        }
    }

    const field = (name, label, placeholder) => (
        <div className="flex flex-col gap-1">
            <label className="text-lg font-semibold" htmlFor={name}>
                {label}
            </label>
            <input
                required
                type="text"
                name={name}
                id={name}
                placeholder={placeholder}
                maxLength={LIMITS[name]?.[1]}
                className={inputClass}
                value={values[name]}
                onChange={handleUserInput}
            />
        </div>
    );

    return (
        <div className="flex items-center justify-center min-h-[100vh] py-10">
            <form
                noValidate
                onSubmit={handleSubmit}
                className="flex flex-col justify-center gap-5 rounded-lg p-4 relative text-white w-[80vw] md:w-[700px] shadow-[0_0_10px_black]"
            >
                <Link to={backTo} aria-label="Quay lại" className="absolute left-4 top-5 text-xl text-accent">
                    <AiOutlineArrowLeft />
                </Link>

                <h1 className="text-center text-2xl font-bold">{heading}</h1>

                <div className="grid lg:grid-cols-2 grid-cols-1 gap-x-10 gap-y-2">
                    <div className="space-y-2">
                        <label htmlFor="image_uploads" className="block cursor-pointer">
                            {preview ? (
                                <img className="w-full h-44 object-cover border" src={preview} alt="Xem trước ảnh bìa khóa học" />
                            ) : (
                                <span className="w-full h-44 flex items-center justify-center border font-bold text-lg">
                                    Tải ảnh bìa khóa học lên
                                </span>
                            )}
                        </label>
                        <input
                            className="sr-only"
                            type="file"
                            id="image_uploads"
                            accept=".jpg,.jpeg,.png,.webp"
                            onChange={handleImageUpload}
                        />
                        {field("title", "Tiêu đề khóa học", "Nhập tiêu đề khóa học")}
                    </div>

                    <div className="flex flex-col gap-2">
                        {field("createdBy", "Giảng viên", "Nhập tên giảng viên")}
                        {field("category", "Danh mục", "Nhập danh mục khóa học")}
                        <div className="flex flex-col gap-1">
                            <label className="text-lg font-semibold" htmlFor="description">
                                Mô tả khóa học
                            </label>
                            <textarea
                                required
                                name="description"
                                id="description"
                                placeholder="Nhập mô tả khóa học"
                                maxLength={LIMITS.description[1]}
                                className={`${inputClass} h-24 resize-none`}
                                value={values.description}
                                onChange={handleUserInput}
                            />
                            <span className="text-xs text-gray-400 text-right">
                                {values.description.length}/{LIMITS.description[1]}
                            </span>
                        </div>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-yellow-600 text-lg hover:bg-yellow-500 transition-all duration-300 ease-in-out py-2 rounded-sm font-semibold disabled:opacity-60 disabled:cursor-wait"
                >
                    {submitting ? "Đang lưu..." : submitLabel}
                </button>
            </form>
        </div>
    );
}

export default CourseForm;
