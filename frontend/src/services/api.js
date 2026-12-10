
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api",
  timeout: 10000,
});

// Automatically attach JWT token to every API request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("medstock_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Authentication APIs
export const registerUser = (userData) =>
  api.post("/auth/register", userData);

export const loginUser = (username, password) => {
  const formData = new URLSearchParams();

  formData.append("username", username);
  formData.append("password", password);

  return api.post("/auth/login", formData, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });
};

export const getCurrentUser = () => api.get("/auth/me");

// Save login session
export const saveAuthSession = (data) => {
  localStorage.setItem("medstock_token", data.access_token);
  localStorage.setItem(
    "medstock_user",
    JSON.stringify({
      username: data.username,
      role: data.role,
    })
  );
};

// Clear login session
export const logoutUser = () => {
  localStorage.removeItem("medstock_token");
  localStorage.removeItem("medstock_user");
};

// Get saved user
export const getSavedUser = () => {
  const user = localStorage.getItem("medstock_user");

  return user ? JSON.parse(user) : null;
};

// Dashboard APIs
export const getDashboard = () => api.get("/dashboard");
export const getInventory = () => api.get("/inventory");
export const getPredictions = () => api.get("/predictions");
export const getExpiry = () => api.get("/expiry");
export const getRedistribution = () => api.get("/redistribution");
export const getProcurement = () => api.get("/procurement");
export const getInsights = () => api.get("/insights");
export const getFacilities = () => api.get("/facilities");
export const getBatches = () => api.get("/batches");

// Simulation APIs
export const simulateCrisis = () => api.post("/simulate");
export const resetSimulation = () => api.post("/reset");

// Transfer APIs
export const createTransfers = () => api.post("/transfers");
export const getTransfers = () => api.get("/transfers");

export const approveTransfer = (id) =>
  api.post(`/transfers/${id}/approve`);

export const rejectTransfer = (id) =>
  api.post(`/transfers/${id}/reject`);

export default api;
export const getAuditLogs = () => api.get("/audit-logs");