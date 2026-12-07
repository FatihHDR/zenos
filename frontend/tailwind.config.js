/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#08090b",
        shell: "#0c0e11",
        panel: "#111318",
        panel2: "#161920",
        line: "#23262e",
        lineSoft: "#1b1e25",
        ink: "#f4f5f7",
        soft: "#c7cad1",
        muted: "#8b909b",
        faint: "#5d626d",
        accent: "#8b9dff",
        accentSoft: "#aeb9ff",
        success: "#5eead4",
        warn: "#f2c879",
        danger: "#fb7185",
      },
      fontFamily: {
        display: ['"Sora"', '"Poppins"', "system-ui", "sans-serif"],
        body: ['"Inter"', '"Segoe UI"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "Consolas", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(139,157,255,0.25), 0 20px 60px -30px rgba(139,157,255,0.55)",
        card: "0 24px 60px -40px rgba(0,0,0,0.9)",
      },
      borderRadius: {
        xl2: "18px",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.8)", opacity: "0.6" },
          "80%,100%": { transform: "scale(2.2)", opacity: "0" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.2,0.8,0.2,1) both",
        "pulse-ring": "pulse-ring 2.4s cubic-bezier(0.2,0.8,0.2,1) infinite",
        float: "float 8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
