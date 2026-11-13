import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          light: "#FBF8F3",
          dark: "#0E1015",
        },
        card: {
          light: "#FFFFFF",
          dark: "#171A21",
        },
        subtle: {
          light: "#F3ECE1",
          dark: "#212530",
        },
        ink: {
          light: "#18181B",
          dark: "#F4F4F5",
        },
        muted: {
          light: "#645F58",
          dark: "#9CA3AF",
        },
        borderBase: {
          light: "#E2D9CA",
          dark: "#2D3341",
        },
        accent: {
          DEFAULT: "#EA580C",
          dark: "#FB923C",
          tint: "#FFEDD5",
          tintDark: "rgba(251, 146, 60, 0.15)",
        },
        semantic: {
          hygiene: "#DC2626",
          hygieneDark: "#EF4444",
          success: "#16A34A",
          successDark: "#22C55E",
          warning: "#D97706",
          warningDark: "#F59E0B",
        },
      },
      fontFamily: {
        display: ["var(--font-syne)", "Syne", "sans-serif"],
        body: ["var(--font-jakarta)", "Plus Jakarta Sans", "sans-serif"],
        hand: ["var(--font-caveat)", "Caveat", "cursive"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        brutal: "3px 3px 0px var(--border-ink)",
        brutalHover: "4px 4px 0px var(--border-ink)",
        brutalSm: "2px 2px 0px var(--border-ink)",
        brutalLg: "5px 5px 0px var(--border-ink)",
      },
    },
  },
  plugins: [],
};

export default config;

