/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: '#F4F5F7',
        ceramic: '#FFFFFF',
        charcoal: '#141518',
        graphite: '#5A606B',
        mist: '#98A0AD',
        slateAccent: '#1C2128',
        glacial: '#E6ECF2',
      },
      fontFamily: {
        display: ['"Outfit"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
        sans: ['"Noto Sans"', '"Noto Sans SC"', 'system-ui', 'sans-serif'],
        mono: ['"Geist"', '"Outfit"', 'monospace'],
      },
      borderRadius: {
        glass: '24px',
        'glass-sm': '20px',
        'glass-lg': '28px',
      },
      boxShadow: {
        pearl: '0 18px 40px rgba(20, 21, 24, 0.05)',
        'pearl-lg': '0 24px 60px rgba(20, 21, 24, 0.08)',
      },
      transitionTimingFunction: {
        atelier: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      maxWidth: {
        atelier: '1360px',
      },
    },
  },
  plugins: [],
};
