// Tailwind for the studio's screens only (src/studio); see @adstia/config/postcss-studio-scope.
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    '@adstia/config/postcss-studio-scope': {},
  },
};

export default config;
