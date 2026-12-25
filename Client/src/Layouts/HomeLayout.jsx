import { Suspense } from "react";
import { Outlet, useLocation } from "react-router";

import ErrorBoundary from "../Compontents/ErrorBoundary";
import Footer from "../Compontents/Footer";
import Navbar from "../Compontents/Navbar";
import PageLoader from "../Compontents/PageLoader";

/** The frame around every page. It stays put while the pages inside it change. */
function HomeLayout() {
    const { pathname } = useLocation();

    return (
        <div className="app-background flex min-h-dvh flex-col">
            <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-field focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-content"
            >
                Bỏ qua đến nội dung
            </a>
            <Navbar />
            <main id="main" tabIndex={-1} className="flex-1 outline-hidden">
                <ErrorBoundary resetKey={pathname}>
                    <Suspense fallback={<PageLoader />}>
                        <div key={pathname} className="animate-fade-in">
                            <Outlet />
                        </div>
                    </Suspense>
                </ErrorBoundary>
            </main>
            <Footer />
        </div>
    );
}

export default HomeLayout;
