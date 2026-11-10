import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        gomguk: {
          50: "#fdf8f3",
          100: "#f7ecdd",
          200: "#ecd0b0",
          300: "#dfb07f",
          400: "#d08f4d",
          500: "#bd7034",
          600: "#9d5728",
          700: "#7e4423",
          800: "#673821",
          900: "#553020",
        },
      },
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          "'Apple SD Gothic Neo'",
          "'Malgun Gothic'",
          "'Noto Sans KR'",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
