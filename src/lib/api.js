import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("zw_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Normalizes the { success, data } / { success, error } contract used across
// every backend route so components can just `await` and catch a clean message.
export async function call(promise) {
  try {
    const res = await promise;
    return res.data.data;
  } catch (err) {
    const message =
      err?.response?.data?.error ||
      (err?.code === "ERR_NETWORK"
        ? "Can't reach the server. Is the backend running on port 5000?"
        : "Something went wrong. Please try again.");
    const wrapped = new Error(message);
    wrapped.status = err?.response?.status;
    throw wrapped;
  }
}

export const authApi = {
  login: (email, password) => call(api.post("/api/auth/login", { email, password })),
  register: (payload) => call(api.post("/api/auth/register", payload)),
  me: () => call(api.get("/api/auth/me"))
};

export const donationsApi = {
  list: (status) => call(api.get("/api/donations", { params: { status } })),
  get: (id) => call(api.get(`/api/donations/${id}`)),
  create: (payload) => call(api.post("/api/donations", payload)),
  claim: (id) => call(api.post(`/api/donations/${id}/claim`)),
  complete: (id) => call(api.patch(`/api/donations/${id}/complete`)),
  remove: (id) => call(api.delete(`/api/donations/${id}`))
};

export const adminApi = {
  stats: () => call(api.get("/api/admin/stats"))
};
