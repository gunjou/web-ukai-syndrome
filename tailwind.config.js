/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "custom-bg": "#d1dfec",
        "biru-gelap": "#081e35",
        "custom-merah": "#a6282b",
        "custom-biru": "#1c80f0",
        // Palet resmi = token v2-landing-ukaisyndrome (src/index.css @theme), supaya satu brand lintas layanan.
        // Jangan pakai hex lepas di komponen. Lihat docs/UI-ROADMAP.md.
        brand: { DEFAULT: "#a11d1d", dark: "#531d1d", 100: "#f9dede", 50: "#fdf3f3" }, // merah Syndrome
        accent: { DEFAULT: "#eab308", hover: "#facc15", dark: "#a16207", 50: "#fefbe8" }, // kuning Syndrome: CTA & aktif
        ink: "#1f1a1a", // teks di atas kuning
        surface: "#f7f6f5", // latar area kerja
        line: "#e9e6e3", // garis/border
        fg: { DEFAULT: "#1f1a1a", muted: "#5f5755", subtle: "#736b68" }, // teks
        // status (landing hanya punya success; sisanya ditambahkan, hue dijauhkan dari merah & kuning brand)
        success: { DEFAULT: "#16a34a", 50: "#f0fdf4" },
        info: { DEFAULT: "#2673c0", 50: "#eef6ff" },
        danger: { DEFAULT: "#d02a3a", 50: "#fff2f1" },
        warning: { DEFAULT: "#c9690c", 50: "#fff2eb" },
      },
      fontFamily: {
        poppins: ["poppins", "sans-serif"],
      },
    },
  },
  plugins: [],
};
