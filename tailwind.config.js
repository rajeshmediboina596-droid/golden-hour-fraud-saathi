import colors from 'tailwindcss/colors';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // black and white glass: neutral zinc greys, near-black ink, black primary actions, teal only for "done"
        slate: colors.zinc,
        // ink: header, panels, headings
        ink: { 900: '#0A0A0A', 800: '#171717', 700: '#262626' },
        // brand = black: primary actions, links, focus (#18181B is 17:1 on white)
        brand: { 50: '#F4F4F5', 100: '#E4E4E7', 200: '#D4D4D8', 400: '#A1A1AA', 500: '#3F3F46', 600: '#18181B', 700: '#27272A' },
        // teal: success, collected ticks, the listening pulse (#0F766E is 5.5:1 on white)
        ok: { 50: '#F0FDFA', 100: '#CCFBF1', 400: '#2DD4BF', 600: '#0F766E', 700: '#115E59' },
        // the page: near white
        mist: { 50: '#FAFAFA', 100: '#F4F4F5' },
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
        // glass depth: a white rim on top, a soft neutral drop below
        card: 'inset 0 1px 0 rgba(255,255,255,0.7), 0 1px 2px rgba(0,0,0,0.04), 0 10px 28px -14px rgba(0,0,0,0.18)',
        lift: 'inset 0 1px 0 rgba(255,255,255,0.8), 0 2px 6px rgba(0,0,0,0.05), 0 24px 48px -20px rgba(0,0,0,0.28)',
        // the mic sphere's floor shadow
        glow: '0 22px 40px -14px rgba(0,0,0,0.55)',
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
