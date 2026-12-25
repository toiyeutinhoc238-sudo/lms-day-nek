import axios from "axios";

// Local development goes through the Vite proxy; hosted builds set VITE_API_URL (see .env.example).
const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "/api/v1",
    withCredentials: true,
    // A request that never gets an answer must end, or the page waits for ever.
    timeout: 60_000,
});

// Uploads take as long as the file and the connection need.
axiosInstance.interceptors.request.use((config) => {
    if (config.data instanceof FormData) config.timeout = 0;
    return config;
});

export default axiosInstance;
