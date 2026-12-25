import axios from "axios";

// Local development goes through the Vite proxy; hosted builds set VITE_API_URL (see .env.example).
const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "/api/v1",
    withCredentials: true,
});

export default axiosInstance;
