/* eslint-disable @typescript-eslint/no-require-imports */
import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  safelist: ["hover:text-white", "hover:text-zinc-950"],
  theme: {
    extend: {
      maxWidth: { "7xl": "1440px" },
      colors: {
        /* Named tokens. Hex mirrors app/globals.css :root so opacity modifiers work. */
        fp: {
          green: "#61b547", "green-ink": "#315b29", leaf: "#b9ed93", "leaf-hover": "#a9db76", mint: "#e8f4df",
          charcoal: "#191c19", "charcoal-raised": "#242a24", canvas: "#f4f6f1", line: "#e4e4e7",
          "line-strong": "#a1a1aa", muted: "#52525b", "on-dark": "#ffffff", "on-dark-muted": "#d4d4d8",
          ink: "#151815", "ink-deep": "#0d100d", lime: "#c5f68a", "off-white": "#f7f9f5", "on-ink-muted": "#a3ada3", "line-ink": "#303830",
        },
        /* Existing utility names, resolved to the same palette. */
        emerald: {
          50: "#f4f6f1", 100: "#e8f4df", 200: "#b9ed93", 300: "#b9ed93", 400: "#61b547", 500: "#315b29",
          600: "#315b29", 700: "#315b29", 800: "#315b29", 900: "#315b29", 950: "#191c19",
        },
        brand: {
          green: "#315b29",
          leaf: "#b9ed93",
          action: "var(--fp-action-light)",
          "action-hover": "var(--fp-action-hover)",
          "action-ink": "var(--fp-ink-action)",
          ink: "#191c19",
          "green-deep": "#191c19",
          cream: "#f4f6f1",
        },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        xl: "calc(var(--radius) + 4px)",
        "2xl": "calc(var(--radius) + 8px)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      animation: {
        "ping-slow": "ping 2s cubic-bezier(0, 0, 0.2, 1) infinite",
      },
    },
    fontFamily: {
      default: ["var(--font-default)"],
      sans: ["var(--font-sans)", "sans-serif"],
      serif: ["var(--font-heading)", "serif"],
      accent: ["var(--font-accent)", "serif"],
      heading: ["var(--font-heading)", "serif"],
    },
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
} satisfies Config;
