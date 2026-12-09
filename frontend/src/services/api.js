
import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  timeout: 10000,
});

export const getDashboard = () => api.get("/dashboard");
export const getInventory = () => api.get("/inventory");
export const getPredictions = () => api.get("/predictions");
export const getExpiry = () => api.get("/expiry");
export const getRedistribution = () => api.get("/redistribution");
export const getProcurement = () => api.get("/procurement");
export const getInsights = () => api.get("/insights");
export const getFacilities = () => api.get("/facilities");

export const simulateCrisis = () => api.post("/simulate");
export const resetSimulation = () => api.post("/reset");
export const createTransfers = () => api.post("/transfers");

export default api;
export const getTransfers = () => api.get("/transfers");
export const approveTransfer = (id) =>
  api.post(`/transfers/${id}/approve`);

export const rejectTransfer = (id) =>
  api.post(`/transfers/${id}/reject`);


