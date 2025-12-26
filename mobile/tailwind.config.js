/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {},
  },
  plugins: [require(
    "daisyui",
    "tailwindcss-safe-area"
  )],
  daisyui: {
    themes: ["night", "dark", "cupcake"], // 'night' is a great high-contrast dark theme
  },
}