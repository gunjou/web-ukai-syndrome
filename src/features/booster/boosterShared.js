// Pesan error dari backend booster: message + detail errors per baris (jika ada)
export const getErrorMessage = (requestError, fallback) => {
  const payload = requestError?.response?.data;
  const errors = payload?.data?.errors;
  const detail = Array.isArray(errors)
    ? errors
        .slice(0, 3)
        .map((item) => item?.message)
        .filter(Boolean)
        .join("; ")
    : "";
  const message = payload?.message || fallback;
  return detail ? `${message}: ${detail}` : message;
};

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";
