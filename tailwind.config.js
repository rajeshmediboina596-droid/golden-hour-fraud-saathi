/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: { 900: '#0B1F3A', 800: '#132C4F', 700: '#1E3A64' },
        brand: { 50: '#EFF6FF', 100: '#DBEAFE', 600: '#1D4ED8', 700: '#1E40AF', 500: '#3B6CF0' },
        ok: { 50: '#F0FDF4', 600: '#16A34A', 700: '#15803D' },
        warn: { 50: '#FFFBEB', 500: '#F59E0B', 700: '#B45309' },
        danger: { 50: '#FEF2F2', 600: '#DC2626', 700: '#B91C1C' },
      },
      fontFamily: {
        // Latin: Plus Jakarta Sans (headings) + Inter (body). Indic glyphs fall through to Baloo / Anek.
        display: ['"Plus Jakarta Sans Variable"', '"Baloo 2"', '"Baloo Tammudu 2"', '"Baloo Tamma 2"', '"Inter Variable"', 'system-ui', 'sans-serif'],
        sans: [
          '"Inter Variable"',
          '"Inter Fallback"',
          '"Anek Devanagari"',
          '"Anek Telugu"',
          '"Anek Kannada"',
          '"Noto Sans"',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      fontSize: { base: ['18px', '1.6'] },
      boxShadow: {
        card: '0 1px 2px rgba(11,31,58,0.06), 0 4px 16px rgba(11,31,58,0.06)',
        lift: '0 8px 30px rgba(29,78,216,0.25)',
      },
      keyframes: {
        pulsering: {
          '0%': { transform: 'scale(1)', opacity: '0.55' },
          '100%': { transform: 'scale(1.55)', opacity: '0' },
        },
        bar: {
          '0%, 100%': { transform: 'scaleY(0.3)' },
          '50%': { transform: 'scaleY(1)' },
        },
        pop: {
          '0%': { transform: 'scale(0.4)', opacity: '0' },
          '70%': { transform: 'scale(1.15)', opacity: '1' },
          '100%': { transform: 'scale(1)' },
        },
        rise: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.55' },
          '50%': { transform: 'scale(1.08)', opacity: '0.9' },
        },
        float: {
          '0%, 100%': { translate: '0 0' },
          '50%': { translate: '0 -6px' },
        },
        dot: {
          '0%, 80%, 100%': { transform: 'translateY(0)', opacity: '0.35' },
          '40%': { transform: 'translateY(-4px)', opacity: '1' },
        },
      },
      animation: {
        pulsering: 'pulsering 1.6s ease-out infinite',
        bar: 'bar 0.9s ease-in-out infinite',
        pop: 'pop 0.35s ease-out',
        rise: 'rise 0.3s ease-out',
        breathe: 'breathe 3.2s ease-in-out infinite',
        dot: 'dot 1.1s ease-in-out infinite',
        float: 'float 3.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
