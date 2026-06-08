import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#d9e6ff",
          500: "#3b6fff",
          600: "#2b57e6",
          700: "#1f43bf",
        },
      },
    },
  },
  plugins: [],
};

export default config;
