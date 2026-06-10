import type { Config } from 'tailwindcss';

/**
 * Kinetic Precision tokens — see docs/design-system/kinetic-precision.md.
 * Deep navy structure, white cards on a light slate background, semantic
 * emerald/amber/red status colors (Tailwind defaults cover those).
 */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          700: '#2a3754',
          800: '#1c2740',
          900: '#131b2e',
          950: '#0d1322',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      boxShadow: {
        // Level 1 — cards/tables (ambient)
        card: '0 1px 3px rgba(15, 23, 42, 0.08)',
        // Level 2 — dropdowns/modals/floating overlays
        overlay: '0 10px 15px -3px rgba(15, 23, 42, 0.12)',
      },
      maxWidth: {
        content: '1440px',
      },
    },
  },
  plugins: [],
};

export default config;
