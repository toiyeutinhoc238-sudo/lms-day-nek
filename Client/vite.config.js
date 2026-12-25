import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), "");
    // Same origin in development: no CORS setup and no cross-site cookies needed.
    const proxy = { "/api": { target: env.DEV_API_TARGET || "http://localhost:5000", changeOrigin: true } };

    return {
        plugins: [react(), tailwindcss()],
        server: { proxy },
        preview: { proxy },
    };
});
