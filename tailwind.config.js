/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef6ff",
          100: "#d9eaff",
          200: "#bcdaff",
          300: "#8ec2ff",
          400: "#59a0ff",
          500: "#3380fc",
          600: "#1d61f2",
          700: "#1549de",
          800: "#173db4",
          900: "#19388e",
        },
      },
    },
  },
  plugins: [],
};
