import axios from "axios"

// One axios instance for every request. import.meta.env.VITE_API_URL reads a setting from a .env
// file in frontend/ (Vite only exposes names that start with VITE_). We use it when deploying.
// Locally we fall back to port 5000, which MUST match PORT in backend/.env.
const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
})

// BEFORE every request: if we have a login token, attach it.
// The server reads "Authorization: Bearer <token>" to know who is calling.
API.interceptors.request.use((config) => {
    const token = localStorage.getItem("plugme_token")
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

export default API