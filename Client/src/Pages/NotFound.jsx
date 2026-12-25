import { useNavigate } from "react-router-dom";

function NotFound() {
    const navigate = useNavigate();
    return (
        <main className="h-screen w-full flex flex-col justify-center items-center bg-[#1A2238]">
            <h1 className="text-9xl font-extrabold text-white tracking-widest">404</h1>
            <div className="bg-black text-white px-2 text-sm rounded rotate-12 absolute">Không tìm thấy trang</div>
            <button
                onClick={() => navigate(-1)}
                className="mt-5 block px-8 py-3 text-sm font-medium text-[#FF6A3D] border border-current active:text-yellow-500 focus:outline-none focus:ring"
            >
                Quay lại
            </button>
        </main>
    );
}

export default NotFound;
