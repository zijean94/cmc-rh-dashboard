import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        medical: {
          blue: {
            50: "#eef5ff",
            100: "#d9e9ff",
            200: "#b7d5ff",
            300: "#86b9ff",
            400: "#4f92ff",
            500: "#256bf5",
            600: "#144ede",
            700: "#0f3cb3",
            800: "#123590",
            900: "#142f6f",
            950: "#0d1c45",
          },
          green: {
            50: "#eefdf5",
            100: "#d5f9e4",
            200: "#adf2cc",
            300: "#72e5ab",
            400: "#3ccf87",
            500: "#18b56b",
            600: "#0d9256",
            700: "#0d7448",
            800: "#0f5c3b",
            900: "#0e4c32",
            950: "#052a1c",
          },
          orange: {
            50: "#fff7ed",
            100: "#ffedd4",
            200: "#ffd8a8",
            300: "#ffbb70",
            400: "#ff9337",
            500: "#fd7411",
            600: "#ee5a07",
            700: "#c54308",
            800: "#9c350f",
            900: "#7e2e10",
            950: "#441406",
          },
          violet: {
            50: "#f6f4fe",
            100: "#ede9fd",
            200: "#ddd6fb",
            300: "#c2b5f7",
            400: "#a48af0",
            500: "#8961e6",
            600: "#7640d8",
            700: "#6631bd",
            800: "#552a99",
            900: "#47257b",
            950: "#2c1552",
          },
        },
      },
      boxShadow: {
        card: "0 1px 3px 0 rgb(20 78 222 / 0.08), 0 1px 2px -1px rgb(20 78 222 / 0.08)",
        "card-hover": "0 8px 24px -6px rgb(20 78 222 / 0.18)",
      },
      keyframes: {
        "fade-in": { "0%": { opacity: "0", transform: "translateY(6px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        "slide-in": { "0%": { opacity: "0", transform: "translateX(-8px)" }, "100%": { opacity: "1", transform: "translateX(0)" } },
        "pulse-soft": { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.55" } },
      },
      animation: {
        "fade-in": "fade-in 0.35s ease-out",
        "slide-in": "slide-in 0.3s ease-out",
        "pulse-soft": "pulse-soft 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
