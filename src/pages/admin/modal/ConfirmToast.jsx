import { confirm } from "../../../components/ui/Notify";

// Dipertahankan untuk pemanggil lama: ConfirmToast(pesan, onConfirm, onCancel).
// Sekarang tampil sebagai dialog konfirmasi (components/ui/Notify.jsx); Enter = lanjut, Esc/klik latar = batal.
export const ConfirmToast = (message, onConfirm, onCancel) =>
  confirm({ title: "Konfirmasi", message, onConfirm }).then((ok) => {
    if (!ok) onCancel?.();
    return ok;
  });
