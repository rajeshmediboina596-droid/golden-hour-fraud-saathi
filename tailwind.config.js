import colors from 'tailwindcss/colors';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // warm neutrals everywhere (stone, not the blue-tinted slate) so greys sit with charcoal + rust
        slate: colors.stone,
        // charcoal ink: header, hero, headings
        ink: { 900: '#18191A', 800: '#232426', 700: '#303134' },
        // rust: primary actions, links, focus (#87482D is 7:1 on white)
        brand: { 50: '#FBF3EE', 100: '#F3DFD3', 400: '#C0754F', 500: '#A55A39', 600: '#87482D', 700: '#6B3822' },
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
      fontSize: { base: ['18px', '1.6'] },
      boxShadow: {
        card: '0 1px 2px rgba(24,25,26,0.06), 0 4px 16px rgba(24,25,26,0.07)',
        lift: '0 8px 30px rgba(135,72,45,0.28)',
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
