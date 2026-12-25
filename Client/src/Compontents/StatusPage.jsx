import { Link, useNavigate } from "react-router";

/** The "403" and "404" screens. */
function StatusPage({ code, title, message }) {
    const navigate = useNavigate();

    return (
        <section className="flex min-h-[65dvh] flex-col items-center justify-center gap-4 px-4 text-center">
            <p aria-hidden="true" className="text-gradient text-8xl leading-none font-extrabold tracking-tight sm:text-9xl">
                {code}
            </p>
            <h1 className="text-2xl font-semibold">{title}</h1>
            <p className="max-w-md text-base-content/70">{message}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
                <Link to="/" className="btn btn-primary">
                    Về trang chủ
                </Link>
                <button type="button" className="btn border-base-300 bg-base-100" onClick={() => navigate(-1)}>
                    Quay lại
                </button>
            </div>
        </section>
    );
}

export default StatusPage;
