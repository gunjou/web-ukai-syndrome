import axios from "axios";

// const baseURL = "http://127.0.0.1:5001";
const baseURL = process.env.REACT_APP_API_URL;

export const CDN_ASSET_URL = process.env.REACT_APP_CDN_ASSET_URL;

const Api = axios.create({
  baseURL: baseURL,

  headers: {
    "Content-Type": "application/json",
  },
});

// ============================================================================
// 1. INTERCEPTOR REQUEST
// ============================================================================

Api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Jika request menggunakan FormData,
    // jangan gunakan application/json.
    //
    // Biarkan browser/Axios menentukan multipart boundary.
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    return config;
  },

  (error) => Promise.reject(error),
);

// ============================================================================
// 2. INTERCEPTOR RESPONSE
// ============================================================================

Api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const { config, response } = error;
    const originalRequest = config;

    // Jangan intercept logout jika ini request login
    if (config.url.includes("/auth/login")) {
      return Promise.reject(error);
    }

    // Token rusak / tanda tangan tidak valid: flask_jwt_extended menjawab 422 berisi { msg } saja.
    // 422 lain dari aplikasi (validasi) selalu punya status/message → tidak boleh memicu logout.
    const data = response?.data;
    const isJwt422 =
      response?.status === 422 && data && typeof data.msg === "string" && data.status === undefined && data.message === undefined;
    if (isJwt422) {
      handleForceLogout();
      return Promise.reject(error);
    }

    if (response?.status === 401) {
      const isExpired =
        response.data?.message?.includes("expired") ||
        response.data?.status === "Token expired";

      if (isExpired && !originalRequest._retry) {
        // ... logika refresh token Anda tetap di sini
      } else if (!originalRequest._retry) {
        handleForceLogout();
      }
    }

    return Promise.reject(error);
  },
);

// ============================================================================
// FORCE LOGOUT
// ============================================================================

const handleForceLogout = () => {
  // Flag agar banyak request gagal bersamaan hanya memicu satu pengalihan.
  if (!window.isLoggingOut) {
    window.isLoggingOut = true;

    // Hapus sesi saja; email yang diingat ("Ingat email saya") tetap ada.
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    // Pesan ditampilkan di kartu login (lihat LoginPage), bukan alert().
    window.location.href = "/login?sesi=habis";
  }
};

export default Api;
