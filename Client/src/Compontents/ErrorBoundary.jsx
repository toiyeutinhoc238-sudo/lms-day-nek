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

    render() {
        if (!this.state.failed) return this.props.children;

        return (
            <main className="h-screen flex flex-col items-center justify-center gap-4 text-white text-center px-4">
                <h1 className="text-3xl font-semibold">Something went wrong</h1>
                <p className="text-gray-300">Reloading the page usually fixes it.</p>
                <button className="btn btn-primary" onClick={() => window.location.reload()}>
                    Reload
                </button>
            </main>
        );
    }
}

export default ErrorBoundary;
