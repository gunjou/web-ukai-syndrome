import { lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import { Toaster } from "../components/ui/Notify";
import "leaflet/dist/leaflet.css";

import useAntiInspect from "../hooks/useAntiInspect";
import ProtectedRoute from "./ProtectedRoute";
import RedirectByRole from "./RedirectByRole";
import Header from "../components/layout/Header";
import { PageSkeleton } from "../components/ui";
import DaftarPayroll from "../features/keuangan/pages/DaftarPayroll";
import DaftarVideoR2 from "../features/konten/pages/DaftarVideoR2";

// LAZY LOAD (IMPORTANT)
const LoginPage = lazy(() => import("../features/auth/pages/LoginPage"));

// ADMIN
const HomeAdmin = lazy(() => import("../features/dashboard/pages/HomeAdmin"));
const KomponenUI = lazy(() => import("../features/dev/pages/KomponenUI"));
const DaftarAkunPublik = lazy(() => import("../features/pengguna/pages/DaftarAkunPublik"));
const PesertaPage = lazy(() => import("../features/pengguna/pages/DaftarPeserta"));
const DaftarMentor = lazy(() => import("../features/pengguna/pages/DaftarMentor"));
const DaftarBatch = lazy(() => import("../features/akademik/pages/DaftarBatch"));
const DaftarKelompok = lazy(() => import("../features/akademik/pages/DaftarKelompok"));
const DaftarBooster = lazy(() => import("../features/booster/pages/DaftarBooster"));
const DetailBooster = lazy(() => import("../features/booster/pages/DetailBooster"));
const DaftarKelas = lazy(() => import("../features/akademik/pages/DaftarKelas"));
const DaftarJadwal = lazy(() => import("../features/jadwal/pages/Daftarjadwal"));
const PertukaranJadwalAdmin = lazy(() =>
  import("../features/jadwal/pages/PertukaranJadwalAdmin"),
);
const DaftarAbsen = lazy(() => import("../features/jadwal/pages/Daftarabsen"));
const MonitoringMateri = lazy(() => import("../features/jadwal/pages/MonitoringMateri"));
const DaftarPrivate = lazy(() => import("../features/akademik/pages/DaftarPrivate"));
const DaftarModul = lazy(() => import("../features/konten/pages/DaftarModul"));
const DaftarMateri = lazy(() => import("../features/konten/pages/DaftarMateri"));
const TryoutPage = lazy(() => import("../features/konten/pages/TryoutPage"));
const LaporanPage = lazy(() => import("../features/laporan/pages/LaporanPage"));

function AppRoutes() {
  const { pathname } = useLocation();
  const isAdminRoute = [
    "/admin-home",
    "/komponen-ui",
    "/akun-publik",
    "/peserta",
    "/mentor",
    "/batch",
    "/kelompok",
    "/kelas",
    "/booster",
    "/jadwal",
    "/daftarabsen",
    "/monitoring-materi",
    "/private",
    "/modul",
    "/materi",
    "/tryout",
    "/video-cdn",
    "/video-r2",
    "/laporan",
    "/payroll",
  ].some((route) => pathname === route || pathname.startsWith(`${route}/`));

  useAntiInspect(!isAdminRoute);

  return (
    <div className={isAdminRoute ? "admin-page" : ""}>
      <Suspense
        fallback={
          isAdminRoute && pathname !== "/admin-home" ? (
            <PageSkeleton header={<Header />} />
          ) : (
            <div className="text-center p-10">Loading...</div>
          )
        }
      >
        <Routes>
          {/* ROOT REDIRECT */}
          <Route path="/" element={<RedirectByRole />} />

          {/* AUTH */}
          <Route path="/login" element={<LoginPage />} />

          {/* ================= ADMIN ================= */}
          <Route
            path="/komponen-ui"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <KomponenUI />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin-home"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <HomeAdmin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/akun-publik"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarAkunPublik />
              </ProtectedRoute>
            }
          />

          <Route
            path="/peserta"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <PesertaPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/mentor"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarMentor />
              </ProtectedRoute>
            }
          />

          <Route
            path="/batch"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarBatch />
              </ProtectedRoute>
            }
          />

          <Route
            path="/kelompok"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarKelompok />
              </ProtectedRoute>
            }
          />

          <Route
            path="/booster"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarBooster />
              </ProtectedRoute>
            }
          />

          <Route
            path="/booster/:idBooster"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DetailBooster />
              </ProtectedRoute>
            }
          />

          <Route
            path="/kelas"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarKelas />
              </ProtectedRoute>
            }
          />

          <Route
            path="/jadwal"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarJadwal />
              </ProtectedRoute>
            }
          />

          <Route
            path="/jadwal/tukar"
            element={
              <ProtectedRoute allow={["admin"]}>
                <PertukaranJadwalAdmin />
              </ProtectedRoute>
            }
          />

          <Route
            path="/daftarabsen"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarAbsen />
              </ProtectedRoute>
            }
          />

          <Route
            path="/payroll"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarPayroll />
              </ProtectedRoute>
            }
          />

          <Route
            path="/video-cdn"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarVideoR2 />
              </ProtectedRoute>
            }
          />
          {/* alamat lama tetap jalan */}
          <Route path="/video-r2" element={<Navigate to="/video-cdn" replace />} />

          <Route
            path="/monitoring-materi"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <MonitoringMateri />
              </ProtectedRoute>
            }
          />

          <Route
            path="/private"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarPrivate />
              </ProtectedRoute>
            }
          />

          <Route
            path="/modul"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarModul />
              </ProtectedRoute>
            }
          />

          <Route
            path="/materi"
            element={
              <ProtectedRoute allow={["superadmin"]}>
                <DaftarMateri />
              </ProtectedRoute>
            }
          />

          <Route
            path="/tryout"
            element={
              <ProtectedRoute allow={["superadmin", "tryout"]}>
                <TryoutPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/laporan"
            element={
              <ProtectedRoute allow={["superadmin", "tryout"]}>
                <LaporanPage />
              </ProtectedRoute>
            }
          />

          {/* ================= FALLBACK ================= */}
          <Route path="*" element={<RedirectByRole />} />
        </Routes>
      </Suspense>

      <Toaster />
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

export default App;
