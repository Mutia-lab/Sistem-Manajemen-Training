import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        pink: {
          50: "#FAF1F3",
          100: "#F6E4E8",
          200: "#EEC0C8", // Primary PRD pink
          300: "#E39CA9",
          400: "#D37486",
          500: "#BE5267",
          600: "#A83E53",
          700: "#9B6672", // Deep rose
          800: "#702A39",
          900: "#501F29",
        },
        brand: {
          pink: "#EEC0C8",
          surface: "#FAF1F3",
          rose: "#9B6672",
          dark: "#25232A",
          muted: "#77727A",
          border: "#EEE7E9",
          success: "#238568",
          warning: "#C58A35",
          danger: "#C65D69",
          info: "#557DA8",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};

export default config;
