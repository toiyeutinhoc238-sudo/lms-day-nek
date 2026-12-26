import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { BsArrowLeft, BsPeople } from "react-icons/bs";
import { Navigate, useLocation, useNavigate } from "react-router";

import { TextAreaField } from "../../Compontents/FormFields";
import PageHeader from "../../Compontents/PageHeader";
import PageLoader from "../../Compontents/PageLoader";
import { EmptyState, ErrorState } from "../../Compontents/States";
import { errorMessage } from "../../Helpers/apiRequest";
import axiosInstance from "../../Helpers/axiosinstance";
import { usePageTitle } from "../../Helpers/usePageTitle";

const MAX_LENGTH = 40000;
const asText = (students) => students.map(({ name, email }) => (name ? `${name}, ${email}` : email)).join("\n");

function ClassList() {
    const { state } = useLocation();
    const navigate = useNavigate();
    usePageTitle("Danh sách lớp");

    const courseId = state?.course?._id;
    const url = `/course/${courseId}/class`;

    const [load, setLoad] = useState({ status: "loading" });
    const [attempt, setAttempt] = useState(0);
    const [text, setText] = useState("");
    const [restricted, setRestricted] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");

    function show(data) {
        setLoad({ status: "ready", students: data.students });
        setText(asText(data.students));
        setRestricted(data.restricted);
    }

    useEffect(() => {
        if (!courseId) return undefined;
        let cancelled = false;
        axiosInstance
            .get(url)
            .then(({ data }) => {
                if (!cancelled) show(data);
            })
            .catch((failure) => {
                if (cancelled) return;
                setLoad({ status: "failed", error: errorMessage(failure, "Không tải được danh sách lớp") });
            });
        return () => {
            cancelled = true;
        };
    }, [url, attempt, courseId]);

    if (!courseId) return <Navigate to="/courses" replace />;

    function retry() {
        setLoad({ status: "loading" });
        setAttempt((value) => value + 1);
    }

    async function onSubmit(event) {
        event.preventDefault();
        setSaving(true);
        setSaveError("");
        try {
            const { data } = await axiosInstance.put(url, { students: text, restricted });
            show(data);
            toast.success(data.message);
        } catch (failure) {
            setSaveError(errorMessage(failure, "Chưa lưu được danh sách, hãy thử lại"));
        } finally {
            setSaving(false);
        }
    }

    function renderList() {
        const { students } = load;
        if (!students.length) {
            return (
                <EmptyState
                    icon={BsPeople}
                    title="Chưa có danh sách lớp"
                    message="Mọi tài khoản đã đăng nhập đều xem được khóa học này."
                />
            );
        }
        const registered = students.filter((student) => student.registered).length;

        return (
            <div className="space-y-2">
                <p className="text-sm text-base-content/70">
                    {registered}/{students.length} học sinh đã có tài khoản. Hệ thống không xác minh email khi đăng ký bằng
                    mật khẩu, nên nếu tên tài khoản không khớp với học sinh, hãy hỏi lại em đó.
                </p>
                <div className="surface overflow-x-auto" tabIndex={0} role="region" aria-label="Học sinh trong danh sách">
                    <table className="table">
                        <thead>
                            <tr>
                                <th scope="col">Họ tên trong danh sách</th>
                                <th scope="col">Email</th>
                                <th scope="col">Tài khoản</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((student) => (
                                <tr key={student.email}>
                                    <th scope="row" className="font-medium">
                                        {student.name || "—"}
                                    </th>
                                    <td>{student.email}</td>
                                    <td>
                                        {student.registered ? (
                                            <>
                                                <span className="badge badge-sm badge-success">Đã đăng ký</span>
                                                <span className="block text-xs text-base-content/70 capitalize">
                                                    {student.accountName}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="badge badge-sm badge-ghost">Chưa đăng ký</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    return (
        <section className="mx-auto max-w-4xl space-y-6 px-4 py-8">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
                <BsArrowLeft aria-hidden="true" /> Quay lại
            </button>
            <PageHeader title="Danh sách lớp" subtitle={state.course.title} />

            {load.status === "loading" && <PageLoader label="Đang tải danh sách lớp" />}
            {load.status === "failed" && (
                <ErrorState title="Không tải được danh sách lớp" message={load.error} onRetry={retry} />
            )}
            {load.status === "ready" && (
                <>
                    <form noValidate onSubmit={onSubmit} className="surface space-y-4 p-5">
                        <p className="text-sm text-base-content/75">
                            Mỗi học sinh một dòng: chỉ email, hoặc họ tên và email (dán thẳng các cột từ Excel được). Học
                            sinh tự đăng ký tài khoản, hoặc đăng nhập bằng Google, với đúng email trong danh sách.
                        </p>
                        <TextAreaField
                            label="Học sinh trong lớp"
                            placeholder={"Nguyễn Văn A, vana@example.com\nTrần Thị B, thib@example.com"}
                            value={text}
                            maxLength={MAX_LENGTH}
                            onChange={(event) => setText(event.target.value)}
                            className="h-56 font-mono text-sm"
                        />
                        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
                            <input
                                type="checkbox"
                                className="toggle toggle-primary toggle-sm"
                                checked={restricted}
                                onChange={(event) => setRestricted(event.target.checked)}
                            />
                            Chỉ học sinh trong danh sách được xem khóa học này
                        </label>
                        {saveError && (
                            <p role="alert" className="notice [--notice-colour:var(--color-error)]">
                                <span>{saveError}</span>
                            </p>
                        )}
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            {saving && <span className="loading loading-spinner loading-sm" />}
                            Lưu danh sách
                        </button>
                    </form>
                    {renderList()}
                </>
            )}
        </section>
    );
}

export default ClassList;
