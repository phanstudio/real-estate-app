/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          DEFAULT: "#0A0C0F",
          soft: "#0D1013",
          raised: "#12161B",
        },
        line: {
          DEFAULT: "rgba(255,255,255,0.08)",
          soft: "rgba(255,255,255,0.05)",
          strong: "rgba(255,255,255,0.14)",
        },
        ink: {
          DEFAULT: "#E7E9EC",
          dim: "#9098A3",
          faint: "#565D68",
        },
        signal: {
          DEFAULT: "#E3A23D",
          dim: "#8C6A32",
        },
        online: "#3FBF7F",
        busy: "#E3A23D",
        offline: "#4B5563",
        danger: "#E5654A",
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      backdropBlur: {
        xs: "2px",
      },
      boxShadow: {
        glass: "0 1px 0 0 rgba(255,255,255,0.06) inset, 0 8px 30px -12px rgba(0,0,0,0.6)",
      },
      borderRadius: {
        sm2: "6px",
      },
    },
  },
  plugins: [],
};
