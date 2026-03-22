import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#0EA5E9",
          hover: "#0284C7",
          light: "#E0F2FE",
          dark: "#075985",
        },
        bg: "#F8FAFC",
        surface: "#FFFFFF",
        border: "#E2E8F0",
        "text-primary": "#0F172A",
        "text-muted": "#64748B",
        success: {
          DEFAULT: "#16A34A",
          light: "#DCFCE7",
          dark: "#14532D",
        },
        warning: {
          DEFAULT: "#D97706",
          light: "#FEF3C7",
          dark: "#78350F",
        },
        error: {
          DEFAULT: "#DC2626",
          light: "#FEE2E2",
          dark: "#7F1D1D",
        },
        emergency: {
          DEFAULT: "#991B1B",
          light: "#FEE2E2",
          dark: "#450A0A",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "0.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
