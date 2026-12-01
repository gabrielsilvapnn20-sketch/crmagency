/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        bg: v('bg'), surface: v('surface'), raised: v('raised'), line: v('line'),
        fg: v('fg'), muted: v('muted'), faint: v('faint'),
        brand: v('brand'), 'brand-fg': v('brand-fg'),
        money: v('money'), warn: v('warn'), danger: v('danger'), gold: v('gold'), silver: v('silver'),
      },
      borderRadius: { xl: '14px', '2xl': '18px' },
      boxShadow: { card: '0 1px 0 rgb(255 255 255 / 0.03) inset, 0 1px 2px rgb(0 0 0 / 0.25)' },
    },
  },
  plugins: [],
}
