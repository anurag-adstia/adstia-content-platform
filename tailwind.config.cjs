/** @type {import('tailwindcss').Config} */
module.exports = {
  experimental: {
    optimizeUniversalDefaults: true,
  },
  content: ["./src/app/**/*.{js,ts,jsx,tsx}", "./src/components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        heading: ["var(--font-heading)"],
        body: ["var(--font-body)"],
      },
      colors: {
        primary: {
          600: "var(--primary-600)",
          500: "var(--primary-500)",
          400: "var(--primary-400)",
          300: "var(--primary-300)",
          200: "var(--primary-200)",
          100: "var(--primary-100)",
          50: "var(--primary-50)",
        },
        secondary: {
          500: "var(--secondary-500)",
          400: "var(--secondary-400)", // Assuming var exists or mapped
          300: "var(--secondary-300)",
          200: "var(--secondary-200)",
          100: "var(--secondary-100)",
          50: "var(--secondary-50)",
        },
        neutrals: {
          900: "var(--neutrals-900)",
          800: "var(--neutrals-800)",
          700: "var(--neutrals-700)",
          600: "var(--neutrals-600)",
          500: "var(--neutrals-500)",
          400: "var(--neutrals-400)",
          300: "var(--neutrals-300)",
          200: "var(--neutrals-200)",
          100: "var(--neutrals-100)",
          50: "var(--neutrals-50)",
        },
        success: {
          500: "var(--success-500)",
          400: "var(--success-400)",
          300: "var(--success-300)",
          200: "var(--success-200)",
          100: "var(--success-100)",
        },
        error: {
          500: "var(--error-500)",
          400: "var(--error-400)",
          300: "var(--error-300)",
          200: "var(--error-200)",
          100: "var(--error-100)",
        },
      },
    },
  },
  plugins: [],
};
