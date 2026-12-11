import { Navigate } from "react-router-dom";

// Aplikasi khusus admin. `allow` (nickname) dipertahankan di pemanggil sebagai dokumentasi;
// pembatasan menu per nickname ada di Header (perilaku lama: allow tidak dipaksakan di sini).
const ProtectedRoute = ({ children }) => {
  let user = null;
  try {
    const storedUser = localStorage.getItem("user");
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch {
    user = null;
  }

  if (!localStorage.getItem("token") || user?.role !== "admin") {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
