import { Navigate } from "react-router-dom";

// Halaman pertama setelah login (tanpa beranda): menu pertama yang boleh dibuka nickname tsb.
// Selaras dengan menuByNickname di components/layout/Header.jsx.
export const adminHomePath = (user) => (user?.nickname === "tryout" ? "/tryout" : "/peserta");

// Aplikasi khusus admin: selain admin diarahkan ke login.
export default function RedirectByRole() {
  const token = localStorage.getItem("token");
  const userString = localStorage.getItem("user");

  let user = null;
  try {
    user = userString ? JSON.parse(userString) : null;
  } catch {
    user = null;
  }

  if (token && user?.role === "admin") return <Navigate to={adminHomePath(user)} replace />;
  return <Navigate to="/login" replace />;
}
