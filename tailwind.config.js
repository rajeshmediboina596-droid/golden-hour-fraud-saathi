import colors from 'tailwindcss/colors';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // calm neutral base: Tailwind slate for every grey (text, borders, surfaces)
        slate: colors.slate,
        // ink: header and headings (slate 900 / 800 / 700)
        ink: { 900: '#0F172A', 800: '#1E293B', 700: '#334155' },
        // one brand blue: primary actions, links, focus (#1D4ED8 is 6.7:1 on white, #1E40AF 8.7:1)
        brand: { 50: '#EFF6FF', 100: '#DBEAFE', 400: '#60A5FA', 500: '#2563EB', 600: '#1D4ED8', 700: '#1E40AF' },
        ok: { 50: '#F0FDF4', 600: '#16A34A', 700: '#15803D' },
        warn: { 50: '#FFFBEB', 500: '#F59E0B', 700: '#B45309' },
        danger: { 50: '#FEF2F2', 500: '#EF4444', 600: '#DC2626', 700: '#B91C1C' },
      },
      fontFamily: {
        // Latin: Manrope (headings) + Inter (body). Indic glyphs fall through to Baloo / Anek per script.
        display: ['Manrope', '"Baloo 2"', '"Baloo Tammudu 2"', '"Baloo Tamma 2"', '"Anek Tamil"', '"Anek Malayalam"', '"Anek Bangla"', '"Anek Gujarati"', '"Anek Gurmukhi"', '"Anek Odia"', '"Inter Variable"', 'system-ui', 'sans-serif'],
        sans: [
          '"Inter Variable"',
          '"Inter Fallback"',
          '"Anek Devanagari"',
          '"Anek Telugu"',
          '"Anek Kannada"',
          '"Anek Tamil"',
          '"Anek Malayalam"',
          '"Anek Bangla"',
          '"Anek Gujarati"',
          '"Anek Gurmukhi"',
          '"Anek Odia"',
          '"Noto Sans"',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      // one type scale, in px so it does not depend on the root size: 14 (captions only), 16 (smallest body),
      // 18 (body), 20, 24, 28, 32, 40, 48
      fontSize: {
        xs: ['14px', '1.45'],
        sm: ['16px', '1.5'],
        base: ['18px', '1.6'],
        lg: ['20px', '1.5'],
        xl: ['24px', '1.3'],
        '2xl': ['28px', '1.25'],
        '3xl': ['32px', '1.15'],
        '4xl': ['40px', '1.1'],
        '5xl': ['48px', '1.05'],
      },
      boxShadow: {
        // one quiet elevation for cards; no coloured glow
        card: '0 1px 2px rgba(15,23,42,0.06), 0 1px 3px rgba(15,23,42,0.04)',
        lift: '0 1px 2px rgba(15,23,42,0.08)',
      },
      keyframes: {
        fill: {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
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
        // the golden-hour band fills once on load
        fill: 'fill 1.1s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both',
      },
    },
  },
  plugins: [],
};
