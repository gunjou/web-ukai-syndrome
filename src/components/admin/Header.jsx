import React, { useState, useMemo, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiMenu, FiX } from "react-icons/fi";
import { toast } from "react-toastify";
import { ReactComponent as LogoSyndrome } from "../../assets/logo-syndrome.svg";
import ProfileDropdown from "../../pages/admin/components/ProfileDropdown.jsx";

const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  }, []);

  const nickname = user?.nickname;

  const navItems = [
    { name: "Akun Publik", href: "/akun-publik" },
    { name: "Peserta", href: "/peserta" },
    { name: "Mentor", href: "/mentor" },
    { name: "Batch", href: "/batch" },
    { name: "Kelompok", href: "/kelompok" },
    { name: "Booster", href: "/booster" },
    { name: "Kelas", href: "/kelas" },
    { name: "Jadwal", href: "/jadwal" },
    { name: "Tukar Jadwal", href: "/jadwal/tukar" },
    { name: "Payroll", href: "/payroll" },
    { name: "Absen", href: "/daftarabsen" },
    { name: "Monitoring", href: "/monitoring-materi" },
    { name: "Private", href: "/private" },
    { name: "Modul", href: "/modul" },
    { name: "Materi", href: "/materi" },
    { name: "Video R2", href: "/video-r2" },
    { name: "Tryout", href: "/tryout" },
    { name: "Laporan", href: "/laporan" },
    // { name: "Peserta Kelas", href: "/peserta/peserta-kelas" },
    // { name: "Peserta Batch", href: "/batch/peserta-batch" },
    // { name: "Mentor Kelas", href: "/mentor/mentor-kelas" },
  ];

  // Kelompok menu sidebar (tampilan saja). Menu yang tidak terdaftar di sini tidak hilang:
  // ia masuk grup "Lainnya".
  const menuGroups = [
    { label: "Pengguna", hrefs: ["/akun-publik", "/peserta", "/mentor"] },
    { label: "Akademik", hrefs: ["/batch", "/kelompok", "/kelas", "/private", "/booster"] },
    { label: "Konten", hrefs: ["/modul", "/materi", "/video-r2", "/tryout"] },
    { label: "Jadwal & Kehadiran", hrefs: ["/jadwal", "/jadwal/tukar", "/daftarabsen", "/monitoring-materi"] },
    { label: "Keuangan & Laporan", hrefs: ["/payroll", "/laporan"] },
  ];

  const menuByNickname = {
    superadmin: ["*"],

    tryout: ["/tryout", "/laporan"],
  };

  const filteredNavItems = useMemo(() => {
    if (!nickname) return [];
    const allowed = menuByNickname[nickname];
    if (!allowed) return [];
    if (allowed.includes("*")) return navItems;
    return navItems.filter((item) => allowed.includes(item.href));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nickname, navItems]);

  // Halaman turunan (mis. /booster/12) ikut menyorot menu induknya,
  // kecuali path itu sendiri punya menu (mis. /jadwal/tukar tetap hanya "Tukar Jadwal").
  const hasExactMenu = navItems.some((item) => item.href === location.pathname);
  const isMenuActive = (item) =>
    location.pathname === item.href ||
    (!hasExactMenu && location.pathname.startsWith(`${item.href}/`));

  const confirmLogout = () => {
    const toastId = toast(
      ({ closeToast }) => (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-gray-800">
            Yakin ingin logout?
          </p>

          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                closeToast();

                // 1️⃣ FRONTEND LOGOUT (langsung)
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                navigate("/");

                // 2️⃣ BACKEND LOGOUT (tidak blocking)
                // Api.post("/auth/logout").catch((err) =>
                //   console.warn("Logout API gagal:", err)
                // );
              }}
              className="px-3 py-1 text-sm bg-red-600 text-white rounded-md hover:bg-red-700"
            >
              Logout
            </button>

            <button
              onClick={closeToast}
              className="px-3 py-1 text-sm bg-gray-200 rounded-md"
            >
              Batal
            </button>
          </div>
        </div>
      ),
      {
        toastId: "confirm-logout",
        autoClose: false,
        closeButton: false,
        draggable: false,
        pauseOnHover: false,
      }
    );

    // OUTSIDE CLICK CLOSE
    const handleOutsideClick = (e) => {
      const toastEl = document.querySelector(".Toastify__toast");
      if (toastEl && !toastEl.contains(e.target)) {
        toast.dismiss(toastId);
        document.removeEventListener("mousedown", handleOutsideClick);
      }
    };

    setTimeout(() => {
      document.addEventListener("mousedown", handleOutsideClick);
    }, 0);
  };

  const groupedItems = useMemo(() => {
    const known = menuGroups.flatMap((g) => g.hrefs);
    const groups = menuGroups.map((g) => ({
      label: g.label,
      items: g.hrefs
        .map((href) => filteredNavItems.find((i) => i.href === href))
        .filter(Boolean),
    }));
    groups.push({
      label: "Lainnya",
      items: filteredNavItems.filter((i) => !known.includes(i.href)),
    });
    return groups.filter((g) => g.items.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredNavItems]);

  // Sidebar tetap di kiri: tandai <body> agar area halaman bergeser (lihat index.css .has-admin-sidebar)
  useEffect(() => {
    document.body.classList.add("has-admin-sidebar");
    return () => document.body.classList.remove("has-admin-sidebar");
  }, []);

  const sidebar = (
    <>
      <Link
        to="/admin-home"
        onClick={() => setIsOpen(false)}
        className="flex items-center gap-3 px-5 pt-6 pb-4"
      >
        <LogoSyndrome aria-hidden="true" className="h-10 w-10 shrink-0 text-accent" />
        <span className="leading-tight">
          <span className="block text-[15.5px] font-bold text-white">Syndrome Ukai</span>
          <span className="block text-xs font-semibold text-[#f3dada]">Admin</span>
        </span>
      </Link>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]">
        {groupedItems.map((group) => (
          <div key={group.label} className="mt-5">
            <h6 className="mb-1.5 flex cursor-default select-none items-center gap-2 px-3 text-[10.5px] font-bold uppercase tracking-[.14em] text-[#f3dada]/60 after:h-px after:flex-1 after:bg-[#f3dada]/20">
              {group.label}
            </h6>
            {group.items.map((item) => {
              const active = isMenuActive(item);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setIsOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`relative my-px ml-3 block rounded-[10px] px-3 py-[7px] text-sm font-medium transition-colors ${
                    active
                      ? "cursor-default bg-accent font-semibold text-ink shadow-[0_6px_14px_-8px_rgba(0,0,0,.6)] hover:bg-accent-hover"
                      : "text-white before:absolute before:-left-1.5 before:-top-px before:-bottom-px before:w-px before:bg-white/20 hover:bg-brand-dark/55"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="m-3 mt-0 flex items-center gap-2 rounded-2xl [&>div]:min-w-0 [&>div]:flex-1 border border-white/10 bg-brand-dark/55 p-2.5">
        <ProfileDropdown variant="sidebar" />
        <button
          onClick={confirmLogout}
          className="shrink-0 rounded-full border border-white/25 px-3 py-1 text-xs text-white transition-colors hover:border-red-700 hover:bg-red-700"
        >
          Logout
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Watermark logo di bingkai merah */}
      <LogoSyndrome
        aria-hidden="true"
        className="pointer-events-none fixed -right-28 -top-56 z-0 h-[520px] w-[520px] text-white opacity-[.07]"
      />

      {/* Sidebar desktop (>= xl 1280px) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] flex-col bg-brand xl:flex">
        {sidebar}
      </aside>

      {/* Bar atas tablet & mobile (< xl) */}
      <header className="sticky top-0 z-40 -mx-4 flex shrink-0 items-center gap-3 bg-brand px-4 py-2.5 xl:hidden">
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Buka menu"
          className="grid h-10 w-10 place-items-center rounded-[10px] bg-white/10 text-white"
        >
          <FiMenu size={20} />
        </button>
        <Link to="/admin-home" className="flex items-center gap-2 font-bold text-white">
          <LogoSyndrome aria-hidden="true" className="h-8 w-8 text-accent" />
          Syndrome Ukai
        </Link>
      </header>

      {/* Drawer tablet & mobile */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-brand shadow-2xl transition-transform duration-200 xl:hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button
          onClick={() => setIsOpen(false)}
          aria-label="Tutup menu"
          className="absolute right-3 top-6 grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10"
        >
          <FiX size={20} />
        </button>
        {sidebar}
      </aside>

      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 xl:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default Header;
