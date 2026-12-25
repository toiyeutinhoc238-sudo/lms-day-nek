import { Component } from "react";

/**
 * Shows a recovery screen instead of a blank page when rendering fails, including when a page
 * chunk can no longer be downloaded after a new deployment.
 */
class ErrorBoundary extends Component {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error) {
        console.error(error);
    }

    componentDidUpdate(previous) {
        // Moving to another page gives the app another chance.
        if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
    }

    render() {
        if (!this.state.failed) return this.props.children;

        return (
            <div role="alert" className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-4 text-center">
                <h1 className="text-3xl font-semibold">Đã xảy ra lỗi</h1>
                <p className="text-base-content/75">Tải lại trang thường sẽ khắc phục được.</p>
                <div className="flex flex-wrap justify-center gap-3">
                    <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
                        Tải lại
                    </button>
                    <a href="/" className="btn btn-ghost">
                        Về trang chủ
                    </a>
                </div>
            </div>
        );
    }
}

export default ErrorBoundary;
