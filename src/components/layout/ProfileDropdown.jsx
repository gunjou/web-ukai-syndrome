import React, { useEffect, useRef, useState } from "react";
import { FiCheck, FiChevronUp, FiEye, FiEyeOff, FiLock, FiLogOut, FiX } from "react-icons/fi";
import { Modal, Button, Field, Input, toast } from "../ui";
import { initials } from "../../utils/format";
import Api from "../../services/Api";

const cn = (...c) => c.filter(Boolean).join(" ");
const EMPTY = { password_lama: "", password_baru: "", konfirmasi_password_baru: "" };
const ROLE_LABEL = { superadmin: "Super Admin", tryout: "Admin Tryout" };

// Input password dengan tombol lihat/sembunyikan.
function PasswordInput({ value, onChange, autoComplete, autoFocus, invalid }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        type={show ? "text" : "password"}
        required
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        invalid={invalid}
        className="pr-11"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Sembunyikan password" : "Lihat password"}
        className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-fg-subtle hover:bg-surface hover:text-fg"
      >
        {show ? <FiEyeOff /> : <FiEye />}
      </button>
    </div>
  );
}

// Kartu profil admin di kaki sidebar: menu (ubah password, logout) membuka ke atas.
const ProfileDropdown = ({ onLogout }) => {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch {
      return null;
    }
  })();
  const nama = user?.nama || "Admin";
  const roleLabel = ROLE_LABEL[user?.nickname] || "Admin";

  // Tutup menu saat klik di luar / Esc (modal punya penutup sendiri).
  useEffect(() => {
    if (!open) return;
    const close = (e) => (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const mismatch = form.konfirmasi_password_baru !== "" && form.password_baru !== form.konfirmasi_password_baru;
  const match = form.konfirmasi_password_baru !== "" && !mismatch;
  const sameAsOld = form.password_baru !== "" && form.password_baru === form.password_lama;

  const closeModal = () => {
    if (loading) return;
    setShowModal(false);
    setForm(EMPTY);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (form.password_baru !== form.konfirmasi_password_baru) {
      toast.error("Konfirmasi password tidak sama");
      return;
    }
    try {
      setLoading(true);
      await Api.put("/profile/password", form);
      toast.success("Password berhasil diganti");
      setShowModal(false);
      setForm(EMPTY);
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.status || "Gagal mengganti password");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const menuItem = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex w-full min-w-0 items-center gap-3 rounded-xl p-1.5 pr-2.5 text-left text-white transition-colors",
          open ? "bg-white/15" : "hover:bg-white/10",
        )}
      >
        <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-extrabold text-ink">
          {initials(nama)}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[13px] font-semibold">{nama}</span>
          <span className="block truncate text-[11px] text-[#f3dada]/80">{roleLabel}</span>
        </span>
        <FiChevronUp size={16} className={cn("shrink-0 text-[#f3dada] transition-transform", !open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute bottom-full left-0 right-0 z-50 mb-2 overflow-hidden rounded-2xl border border-line bg-white text-ink shadow-[0_16px_36px_-12px_rgba(31,26,26,.35),0_2px_6px_rgba(31,26,26,.08)]"
        >
          <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3.5">
            <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-dark text-sm font-extrabold text-[#f3dada]">
              {initials(nama)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-fg">{nama}</span>
              <span className="mt-0.5 inline-flex rounded-full border border-[#fde68a] bg-accent-50 px-2 py-px text-[11px] font-semibold text-accent-dark">
                {roleLabel}
              </span>
            </span>
          </div>
          <div className="p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setShowModal(true);
              }}
              className={cn(menuItem, "text-fg hover:bg-surface")}
            >
              <FiLock className="text-fg-subtle" /> Ubah Password
            </button>
            {onLogout && <div className="mx-2 my-1 border-t border-line" />}
            {onLogout && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className={cn(menuItem, "text-danger hover:bg-danger-50")}
              >
                <FiLogOut /> Logout
              </button>
            )}
          </div>
        </div>
      )}

      <Modal
        open={showModal}
        onClose={closeModal}
        dismissible={!loading}
        size="sm"
        icon={<FiLock />}
        eyebrow="Akun admin"
        title="Ubah Password"
        description="Gunakan password yang kuat dan belum pernah dipakai."
        footer={
          <>
            <Button variant="secondary" onClick={closeModal} disabled={loading}>
              Batal
            </Button>
            <Button type="submit" form="form-ubah-password" loading={loading} disabled={mismatch}>
              {loading ? "Menyimpan…" : "Simpan Password"}
            </Button>
          </>
        }
      >
        <form id="form-ubah-password" onSubmit={handleChangePassword} className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-surface px-3.5 py-3">
            <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-dark text-xs font-extrabold text-[#f3dada]">
              {initials(nama)}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold text-fg">{nama}</span>
              <span className="block text-xs text-fg-subtle">{roleLabel}</span>
            </span>
          </div>
          <Field label="Password lama" required>
            <PasswordInput value={form.password_lama} onChange={set("password_lama")} autoComplete="current-password" autoFocus />
          </Field>
          <Field
            label="Password baru"
            required
            error={sameAsOld ? "Password baru sama dengan password lama." : undefined}
          >
            <PasswordInput value={form.password_baru} onChange={set("password_baru")} autoComplete="new-password" invalid={sameAsOld} />
          </Field>
          <Field label="Ulangi password baru" required>
            <PasswordInput
              value={form.konfirmasi_password_baru}
              onChange={set("konfirmasi_password_baru")}
              autoComplete="new-password"
              invalid={mismatch}
            />
            {(mismatch || match) && (
              <p className={cn("flex items-center gap-1.5 text-xs font-medium", mismatch ? "text-danger" : "text-success")}>
                {mismatch ? <FiX /> : <FiCheck />}
                {mismatch ? "Password belum sama." : "Password sudah sama."}
              </p>
            )}
          </Field>
        </form>
      </Modal>
    </div>
  );
};

export default ProfileDropdown;
