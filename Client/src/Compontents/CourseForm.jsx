import { useState } from "react";
import toast from "react-hot-toast";
import { BsArrowLeft, BsImage } from "react-icons/bs";
import { Link } from "react-router";

import { optimizedImage } from "../Helpers/cloudinary";
import { shrinkImage } from "../Helpers/image";
import { useObjectUrl } from "../Helpers/useObjectUrl";
import FileDrop from "./FileDrop";
import { TextAreaField, TextField } from "./FormFields";

// Mirrors the limits in Server/models/course.model.js
const LIMITS = { title: [8, 60], description: [8, 200] };
const FIELD_LABELS = { title: "Tiêu đề", description: "Mô tả" };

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
            await onSubmit({ ...values, thumbnail: thumbnail && (await shrinkImage(thumbnail, 1280)) });
        } finally {
            setSubmitting(false);
        }
    }

    const field = (name, label, placeholder) => (
        <TextField
            label={label}
            type="text"
            name={name}
            required
            placeholder={placeholder}
            maxLength={LIMITS[name]?.[1]}
            value={values[name]}
            onChange={handleUserInput}
        />
    );

    return (
        <section className="mx-auto max-w-4xl px-4 py-8">
            <Link to={backTo} className="btn btn-ghost btn-sm mb-4">
                <BsArrowLeft aria-hidden="true" /> Quay lại
            </Link>

            <form noValidate onSubmit={handleSubmit} className="surface p-6 sm:p-8">
                <h1 className="text-2xl font-bold tracking-tight">{heading}</h1>

                <div className="mt-6 grid gap-6 lg:grid-cols-2">
                    <div className="space-y-2">
                        <p className="text-sm font-medium">Ảnh bìa</p>
                        <FileDrop
                            label="Chọn ảnh bìa khóa học"
                            accept=".jpg,.jpeg,.png,.webp"
                            onFile={(thumbnail) => setValues((current) => ({ ...current, thumbnail }))}
                        >
                            {preview ? (
                                <img className="aspect-video w-full object-cover" src={preview} alt="Xem trước ảnh bìa khóa học" />
                            ) : (
                                <span className="flex aspect-video flex-col items-center justify-center gap-2 px-4 text-center">
                                    <BsImage className="size-8 text-primary" aria-hidden="true" />
                                    <span className="font-medium">Kéo thả hoặc bấm để chọn ảnh</span>
                                </span>
                            )}
                        </FileDrop>
                        <p className="text-sm text-base-content/70">JPG, PNG hoặc WebP. Ảnh lớn được tự thu nhỏ.</p>
                    </div>

                    <div className="space-y-4">
                        {field("title", "Tiêu đề khóa học", "Nhập tiêu đề khóa học")}
                        {field("createdBy", "Giảng viên", "Nhập tên giảng viên")}
                        {field("category", "Danh mục", "Nhập danh mục khóa học")}
                        <TextAreaField
                            label="Mô tả khóa học"
                            name="description"
                            required
                            placeholder="Nhập mô tả khóa học"
                            maxLength={LIMITS.description[1]}
                            value={values.description}
                            onChange={handleUserInput}
                            className="h-28"
                        />
                    </div>
                </div>

                <button type="submit" disabled={submitting} className="btn btn-primary btn-block mt-6">
                    {submitting && <span className="loading loading-spinner loading-sm" />}
                    {submitting ? "Đang lưu..." : submitLabel}
                </button>
            </form>
        </section>
    );
}

export default CourseForm;
