/** @type {import("prettier").Config} */
const config = {
  printWidth: 120,
  plugins: ["prettier-plugin-tailwindcss"],
  // class lists are sorted against the app's own theme, and inside cx() calls too
  tailwindStylesheet: "./src/styles.css",
  tailwindFunctions: ["cx"],
  // the TV check runs on browsers older than trailing commas in calls (Chrome 58)
  overrides: [{ files: "public/check/*.js", options: { trailingComma: "es5" } }],
};

export default config;
