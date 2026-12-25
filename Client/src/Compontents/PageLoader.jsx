function PageLoader({ label = "Đang tải..." }) {
    return (
        <div role="status" className="flex min-h-[50vh] items-center justify-center text-primary">
            <span className="loading loading-spinner loading-lg" />
            <span className="sr-only">{label}</span>
        </div>
    );
}

export default PageLoader;
