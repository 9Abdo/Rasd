import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#5B2C91',
          container: '#F1E8F8',
          hover: '#492273',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          container: '#FFFFFF',
          low: '#FFFFFF',
          lowest: '#FFFFFF',
        },
        'on-surface': {
          DEFAULT: '#292333',
          variant: '#706879',
        },
        muted: '#9A93A2',
        outline: {
          DEFAULT: '#8E44AD',
          variant: '#DDD2E8',
        },
        error: {
          DEFAULT: '#ba1a1a',
          container: '#ffdad6',
        },
        risk: {
          high: {
          bg: '#F1E8F8',
          fg: '#5B2C91',
          },
          medium: {
          bg: '#F1E8F8',
          fg: '#8E44AD',
          },
          low: {
          bg: '#F1E8F8',
          fg: '#6D6878',
          },
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        arabic: ['Tajawal', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
        control: '8px',
        modal: '16px',
        small: '6px',
      },
    },
  },
  plugins: [],
} satisfies Config;

