import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        parchment: '#F6F1E7',
        paper: '#EFE8DA',
        paperDeep: '#E6DCC8',
        rule: '#D1C6B0',
        ink: '#1C1917',
        umber: '#4E4741',
        stone: '#736A61',
        vermilion: '#B03A1E',
        vermilionSoft: '#F3DFD7',
        brass: '#8A6518',
        brassSoft: '#F2E7CC',
        teal: '#1B5450',
        tealSoft: '#D9EAE8',
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
