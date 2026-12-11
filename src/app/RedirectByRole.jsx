import { Navigate } from "react-router-dom";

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

  if (token && user?.role === "admin") return <Navigate to="/admin-home" replace />;
  return <Navigate to="/login" replace />;
}
