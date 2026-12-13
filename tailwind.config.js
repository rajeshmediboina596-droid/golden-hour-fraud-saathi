import colors from 'tailwindcss/colors';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // soft modern: cool neutral greys (slate), deep-indigo ink, one indigo brand, teal for "done"
        slate: colors.slate,
        // ink: header, hero card, headings (indigo 950 / 900 / 800)
        ink: { 900: '#1E1B4B', 800: '#272463', 700: '#312E81' },
        // brand indigo: primary actions, links, focus (#4F46E5 is 6.3:1 on white, #4338CA 7.9:1)
        brand: { 50: '#EEF2FF', 100: '#E0E7FF', 200: '#C7D2FE', 400: '#818CF8', 500: '#6366F1', 600: '#4F46E5', 700: '#4338CA' },
        // teal: success, collected ticks, the listening pulse (#0F766E is 5.5:1 on white)
        ok: { 50: '#F0FDFA', 100: '#CCFBF1', 400: '#2DD4BF', 600: '#0F766E', 700: '#115E59' },
        // the page: a very light lavender grey
        mist: { 50: '#F6F6FB', 100: '#EEEEF7' },
        warn: { 50: '#FFFBEB', 500: '#F59E0B', 700: '#B45309' },
        danger: { 50: '#FEF2F2', 500: '#EF4444', 600: '#DC2626', 700: '#B91C1C' },
      },
      fontFamily: {
        // Latin: Plus Jakarta Sans (headings) + Inter (body). Indic glyphs fall through to Baloo / Anek per script.
        display: ['"Plus Jakarta Sans"', '"Baloo 2"', '"Baloo Tammudu 2"', '"Baloo Tamma 2"', '"Anek Tamil"', '"Anek Malayalam"', '"Anek Bangla"', '"Anek Gujarati"', '"Anek Gurmukhi"', '"Anek Odia"', '"Inter Variable"', 'system-ui', 'sans-serif'],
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
      // softer shapes: controls 14px, cards 24px, large panels 28px
      borderRadius: { xl: '14px', '2xl': '24px', '3xl': '28px' },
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
        // soft, layered elevation tinted with the ink colour
        card: '0 1px 2px rgba(30,27,75,0.04), 0 8px 24px -12px rgba(30,27,75,0.14)',
        lift: '0 2px 4px rgba(30,27,75,0.06), 0 16px 40px -16px rgba(30,27,75,0.22)',
        // the mic: a soft indigo glow under the primary action
        glow: '0 12px 32px -8px rgba(79,70,229,0.55)',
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
