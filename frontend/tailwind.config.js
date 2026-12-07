/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#000000",
        shell: "#060606",
        panel: "#0b0b0b",
        panel2: "#121212",
        line: "#242424",
        lineSoft: "#1a1a1a",
        ink: "#ffffff",
        soft: "#d9d9d9",
        muted: "#909090",
        faint: "#5c5c5c",
        accent: "#ffffff",
        accentSoft: "#e8e8e8",
        success: "#ffffff",
        warn: "#bdbdbd",
        danger: "#ff5c5c",
      },
      fontFamily: {
        display: ['"Oswald"', '"Arial Narrow"', "system-ui", "sans-serif"],
        body: ['"Montserrat"', '"Segoe UI"', "system-ui", "sans-serif"],
        sans: ['"Montserrat"', '"Segoe UI"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "Consolas", "monospace"],
      },
      borderRadius: {
        none: "0px",
        sm: "0px",
        DEFAULT: "0px",
        md: "0px",
        lg: "0px",
        xl: "0px",
        "2xl": "0px",
        "3xl": "0px",
        xl2: "0px",
        full: "9999px",
      },
      boxShadow: {
        glow: "none",
        card: "none",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(0.8)", opacity: "0.7" },
          "80%,100%": { transform: "scale(2.6)", opacity: "0" },
        },
        blink: {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: "0.15" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.2,0.8,0.2,1) both",
        "pulse-ring": "pulse-ring 2.4s cubic-bezier(0.2,0.8,0.2,1) infinite",
        blink: "blink 1.3s steps(1,end) infinite",
      },
    },
  },
  plugins: [],
};
