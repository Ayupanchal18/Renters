import axios from "axios";
import { enhanceApiClient } from "../utils/errorHandling";
import { getToken } from "../utils/auth";

const RAW_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const API_BASE_URL = RAW_API_BASE_URL.endsWith("/api")
    ? RAW_API_BASE_URL.slice(0, -4)
    : RAW_API_BASE_URL;

const baseApiClient = axios.create({
    baseURL: API_BASE_URL || undefined,
    timeout: 30000,
    transformResponse: [(data) => {
        if (typeof data === "string") {
            try {
                return JSON.parse(data);
            } catch {
                return data;
            }
        }
        return data;
    }],
});

baseApiClient.interceptors.request.use(
    (config) => {
        const token = getToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

const apiClient = enhanceApiClient(baseApiClient);

export default apiClient;
