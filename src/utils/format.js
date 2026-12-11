// Inisial avatar: buang gelar depan (apt./dr./drs.), ambil 2 huruf.
export const initials = (name = "") =>
  name.replace(/^(apt|dr|drs)\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
