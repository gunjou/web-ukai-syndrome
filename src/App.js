import { lazy, Suspense } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Navigate,
} from "react-router-dom";
import { Toaster } from "./components/ui/Notify";
import "leaflet/dist/leaflet.css";

import useAntiInspect from "./utils/useAntiInspect";
import ProtectedRoute from "./utils/ProtectedRoute";
import RedirectByRole from "./utils/RedirectByRole";
import Header from "./components/admin/Header";
import { PageSkeleton } from "./components/ui";
import PrivateMentorshipLayout from "./pages/mentor/PrivateMentorshipLayout";
import PrivateMateri from "./pages/mentor/PrivateMateri";
import DaftarPayroll from "./pages/admin/DaftarPayroll";
import DaftarVideoR2 from "./pages/admin/DaftarVideoR2";

// LAZY LOAD (IMPORTANT)
const LoginPage = lazy(() => import("./pages/LoginPage"));

// ADMIN
const HomeAdmin = lazy(() => import("./pages/admin/HomeAdmin"));
const KomponenUI = lazy(() => import("./pages/admin/KomponenUI"));
const DaftarAkunPublik = lazy(() => import("./pages/admin/DaftarAkunPublik"));
const PesertaPage = lazy(() => import("./pages/admin/DaftarPeserta"));
const DaftarMentor = lazy(() => import("./pages/admin/DaftarMentor"));
const DaftarBatch = lazy(() => import("./pages/admin/DaftarBatch"));
const DaftarKelompok = lazy(() => import("./pages/admin/DaftarKelompok"));
const DaftarBooster = lazy(() => import("./pages/admin/DaftarBooster"));
const DetailBooster = lazy(() => import("./pages/admin/booster/DetailBooster"));
const DaftarKelas = lazy(() => import("./pages/admin/DaftarKelas"));
const DaftarJadwal = lazy(() => import("./pages/admin/jadwal/Daftarjadwal"));
const PertukaranJadwalAdmin = lazy(() =>
  import("./pages/admin/jadwal/PertukaranJadwalAdmin"),
);
const DaftarAbsen = lazy(() => import("./pages/admin/jadwal/Daftarabsen"));
const MonitoringMateri = lazy(() => import("./pages/admin/MonitoringMateri"));
const DaftarPrivate = lazy(() => import("./pages/admin/DaftarPrivate"));
const DaftarModul = lazy(() => import("./pages/admin/DaftarModul"));
const DaftarMateri = lazy(() => import("./pages/admin/DaftarMateri"));
const TryoutPage = lazy(() => import("./pages/admin/TryoutPage"));
const LaporanPage = lazy(() => import("./pages/admin/LaporanPage"));

// USER
const User = lazy(() => import("./User"));
const HomePageUser = lazy(() => import("./pages/users/HomePage"));
const Pembayaran = lazy(() => import("./pages/users/Pembayaran"));
const MateriPrivateListContent = lazy(() =>
  import("./pages/users/MateriPrivateListContent")
);

// MENTOR
const HomeMentor = lazy(() => import("./pages/mentor/HomeMentor"));
const MentorJs = lazy(() => import("./Mentor"));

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

          {/* ================= USER ================= */}
          <Route
            path="/dashboard/*"
            element={
              <ProtectedRoute allow={["peserta"]}>
                <User />
              </ProtectedRoute>
            }
          />

          <Route path="/home" element={<HomePageUser />} />
          <Route path="/pembayaran" element={<Pembayaran />} />

          <Route
            path="/materi-private"
            element={<MateriPrivateListContent tipe="document" />}
          />

          <Route
            path="/video-private"
            element={<MateriPrivateListContent tipe="video" />}
          />

          {/* ================= MENTOR ================= */}
          <Route
            path="/mentor-home"
            element={
              <ProtectedRoute allow={["mentor"]}>
                <HomeMentor />
              </ProtectedRoute>
            }
          />

          <Route
            path="/mentor-dashboard/*"
            element={
              <ProtectedRoute allow={["mentor"]}>
                <MentorJs />
              </ProtectedRoute>
            }
          />

          <Route
            path="/mentor-dashboard/private"
            element={<PrivateMentorshipLayout />}
          >
            <Route index element={<PrivateMateri />} />
          </Route>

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
