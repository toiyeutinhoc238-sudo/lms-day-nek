function PageLoader({ label = "Đang tải..." }) {
    return (
        <div role="status" className="min-h-[50vh] flex items-center justify-center text-yellow-500">
            <span className="loading loading-spinner loading-lg" />
            <span className="sr-only">{label}</span>
        </div>
    );
}

export default PageLoader;
