import React, { useState, useEffect, useRef } from "react";
import { FiAlertTriangle, FiArrowRight, FiEye, FiEyeOff, FiLock, FiMail } from "react-icons/fi";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ReactComponent as LogoSyndrome } from "../../../assets/logo-syndrome.svg";
import { adminHomePath } from "../../../app/RedirectByRole";
import { Alert, Button, Checkbox } from "../../../components/ui";
import Api from "../../../services/Api";

// ---- LocalStorage Safe ----
const safeLocalStorage = {
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  remove: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};

const currentAdmin = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user"));
    return localStorage.getItem("token") && user?.role === "admin" ? user : null;
  } catch {
    return null;
  }
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [capsLock, setCapsLock] = useState(false);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sesiHabis = params.get("sesi") === "habis";
  const mounted = useRef(true);
  const passwordRef = useRef(null);

  useEffect(() => {
    mounted.current = true;
    const saved = safeLocalStorage.get("savedEmail");
    const rememberFlag = safeLocalStorage.get("remember") === "true";

    if (saved && rememberFlag) {
      setEmail(saved);
      setRemember(true);
      setTimeout(() => passwordRef.current?.focus(), 0); // email sudah terisi → langsung ke password
    }

    return () => (mounted.current = false);
  }, []);

  // Admin yang masih login tidak perlu melihat form lagi.
  const admin = currentAdmin();
  if (admin) return <Navigate to={adminHomePath(admin)} replace />;

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await Api.post("/auth/login/web", { email, password });
      const { access_token, id_user, nama, nickname, role } = res.data || {};

      // Aplikasi ini khusus admin; mentor & peserta punya aplikasi sendiri.
      if (role !== "admin") {
        setErrorMsg("Akun ini bukan akun admin. Mentor dan peserta masuk lewat aplikasi masing-masing.");
        return;
      }

      // 1. Simpan data dasar ke localStorage
      safeLocalStorage.set("token", access_token);
      safeLocalStorage.set("user", JSON.stringify({ id_user, nama, nickname, role }));

      // Logika Remember Me
      if (remember) {
        safeLocalStorage.set("savedEmail", email);
        safeLocalStorage.set("remember", "true");
      } else {
        safeLocalStorage.remove("savedEmail");
        safeLocalStorage.remove("remember");
      }

      navigate(adminHomePath({ nickname }));
    } catch (err) {
      const errorData = err.response?.data;
      if (errorData && errorData.status) {
        setErrorMsg(errorData.status);
      } else {
        setErrorMsg("Server tidak bisa dihubungi. Periksa koneksi lalu coba lagi.");
      }
      setPassword("");
      passwordRef.current?.focus();
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  const cekCaps = (e) => setCapsLock(!!e.getModifierState?.("CapsLock"));

  const row = "group/row flex items-center gap-3 px-3.5";
  const rowIcon = "shrink-0 text-fg-subtle transition-colors group-focus-within/row:text-accent-dark";
  const rowLabel = "block text-[11px] font-bold uppercase tracking-[.08em] text-fg-subtle transition-colors group-focus-within/row:text-accent-dark";
  const rowInput = "block w-full bg-transparent pb-2.5 pt-0.5 text-[15px] text-fg outline-none placeholder:text-fg-subtle/70";

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-brand font-['Plus_Jakarta_Sans',ui-sans-serif,system-ui,sans-serif]">
      {/* Pola titik halus memudar ke bawah, agar latar merah tidak datar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:radial-gradient(rgb(255_255_255)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
      />

      <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-4 py-4 sm:px-5">
        <div className="w-full max-w-[400px]">
          <div className="mb-4 flex items-center justify-center gap-3 sm:mb-6">
            <LogoSyndrome aria-hidden="true" className="h-10 w-10 text-accent sm:h-11 sm:w-11" />
            <p className="text-lg font-bold text-white">Syndrome Ukai</p>
          </div>

          <div className="rounded-xl border border-line bg-white text-fg shadow-[0_24px_48px_-28px_rgba(20,6,6,.6)]">
            {/* Kepala etiket */}
            <div className="border-b border-dashed border-line px-6 pb-4 pt-5 sm:px-7 sm:pt-6">
              <p className="text-[11px] font-bold uppercase tracking-widest text-accent-dark">Panel admin</p>
              <h1 className="mt-1 text-[22px] font-extrabold tracking-tight sm:text-2xl">Masuk ke akun admin</h1>
            </div>

            <form className="space-y-4 px-6 pb-6 pt-5 sm:px-7 sm:pb-7" onSubmit={handleLogin}>
              {sesiHabis && !errorMsg && (
                <Alert tone="warning" title="Sesi berakhir">Demi keamanan kamu otomatis keluar. Silakan masuk lagi.</Alert>
              )}

              {/* Grup isian bertumpuk: satu bingkai, label di dalam baris */}
              <div className="overflow-hidden rounded-[10px] border border-line transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/20">
                <label htmlFor="login-email" className={row}>
                  <FiMail aria-hidden="true" className={rowIcon} />
                  <span className="min-w-0 flex-1 pt-2.5">
                    <span className={rowLabel}>Email</span>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="username"
                      inputMode="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      required
                      autoFocus={!email}
                      className={rowInput}
                    />
                  </span>
                </label>
                <div className="border-t border-line" />
                <label htmlFor="login-password" className={row}>
                  <FiLock aria-hidden="true" className={rowIcon} />
                  <span className="min-w-0 flex-1 pt-2.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className={rowLabel}>Password</span>
                      {capsLock && (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-warning">
                          <FiAlertTriangle aria-hidden="true" /> Caps Lock aktif
                        </span>
                      )}
                    </span>
                    <input
                      ref={passwordRef}
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={cekCaps}
                      onKeyDown={cekCaps}
                      placeholder="Masukkan password"
                      autoComplete="current-password"
                      required
                      className={rowInput}
                    />
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                    aria-pressed={showPassword}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-fg-subtle hover:bg-surface hover:text-fg"
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </label>
              </div>

              <Checkbox label="Ingat email saya" checked={remember} onChange={() => setRemember(!remember)} />

              {errorMsg && <Alert tone="danger">{errorMsg}</Alert>}

              <Button type="submit" loading={loading} className="group h-11 w-full rounded-lg text-[15px]">
                {loading ? "Memeriksa…" : (
                  <>
                    Masuk <FiArrowRight aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </Button>
            </form>
          </div>

          <p className="mt-4 text-center text-[13px] leading-relaxed text-[#f3dada] sm:mt-5">
            Khusus admin. Mentor dan peserta masuk lewat aplikasi masing-masing.
            <br />
            Lupa password? <span className="font-semibold text-accent-hover">Hubungi super admin.</span>
          </p>
        </div>
      </main>

      <footer className="relative shrink-0 pb-4 pt-1 text-center text-xs text-[#f3dada]/60">
        © {new Date().getFullYear()} Outlook Project
      </footer>
    </div>
  );
}
