import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        parchment: 'rgb(var(--c-parchment) / <alpha-value>)',
        paper: 'rgb(var(--c-paper) / <alpha-value>)',
        paperDeep: 'rgb(var(--c-paper-deep) / <alpha-value>)',
        card: 'rgb(var(--c-card) / <alpha-value>)',
        rule: 'rgb(var(--c-rule) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        umber: 'rgb(var(--c-umber) / <alpha-value>)',
        stone: 'rgb(var(--c-stone) / <alpha-value>)',
        vermilion: 'rgb(var(--c-vermilion) / <alpha-value>)',
        vermilionSoft: 'rgb(var(--c-vermilion-soft) / <alpha-value>)',
        brass: 'rgb(var(--c-brass) / <alpha-value>)',
        brassSoft: 'rgb(var(--c-brass-soft) / <alpha-value>)',
        teal: 'rgb(var(--c-teal) / <alpha-value>)',
        tealSoft: 'rgb(var(--c-teal-soft) / <alpha-value>)',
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
