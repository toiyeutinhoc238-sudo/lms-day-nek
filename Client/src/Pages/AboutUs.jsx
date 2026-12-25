import { Link } from "react-router";

import { usePageTitle } from "../Helpers/usePageTitle";

const STEPS = [
    { title: "Tạo tài khoản", text: "Chỉ cần một địa chỉ email." },
    { title: "Chọn khóa học", text: "Xem danh mục, tìm theo tên hoặc lọc theo chủ đề bạn quan tâm." },
    { title: "Xem bài giảng", text: "Mở bài giảng video và học theo nhịp độ của riêng bạn." },
];

function AboutUs() {
    usePageTitle("Giới thiệu");

    return (
        <section className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
            <div className="text-center">
                <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
                    <span className="text-gradient">Giới thiệu</span>
                </h1>
                <p className="mx-auto mt-5 max-w-2xl text-lg text-base-content/75">
                    Nơi tập hợp các khóa học và bài giảng video. Chọn một khóa học, đăng nhập và học theo nhịp độ của
                    riêng bạn.
                </p>
            </div>

            <ol className="mt-12 grid gap-5 sm:grid-cols-3">
                {STEPS.map((step, index) => (
                    <li key={step.title} className="surface p-6">
                        <span className="grid size-11 place-items-center rounded-full bg-linear-to-br from-primary to-secondary text-lg font-bold text-primary-content">
                            {index + 1}
                        </span>
                        <h2 className="mt-4 text-lg font-semibold">{step.title}</h2>
                        <p className="mt-1.5 text-sm text-base-content/70">{step.text}</p>
                    </li>
                ))}
            </ol>

            <div className="mt-12 text-center">
                <Link to="/courses" className="btn btn-primary btn-lg">
                    Khám phá khóa học
                </Link>
            </div>
        </section>
    );
}

export default AboutUs;
