import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "ui-serif", "Georgia", "serif"],
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      colors: {
        // Opaque header surface — translucency let page content bleed through
        // the fixed navbar; use /NN opacity modifiers where a tint is needed.
        beige: "#f0eee8",
        green: "#1a3e33",
        primary: {
          DEFAULT: "#2d5a41",
          light: "#3d7a56",
          dark: "#1d4a31",
        },
        accent: {
          gold: "#c4a962",
          warm: "#d4c4a8",
        },
      },
    },
  },
  plugins: [],
};
export default config;
