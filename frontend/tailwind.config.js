/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        line: {
          DEFAULT: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
        },
        ink: {
          DEFAULT: 'var(--text-primary)',
          muted: 'var(--text-secondary)',
        },
        brand: {
          DEFAULT: 'var(--brand-primary)',
          hover: 'var(--brand-primary-hover)',
          tint: 'var(--brand-tint)',
          fg: 'var(--brand-on-primary)',
        },
        accent: {
          DEFAULT: 'var(--accent-signal)',
          hover: 'var(--accent-signal-hover)',
          fg: 'var(--accent-on-signal)',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'card': '0 4px 18px -2px rgba(21, 128, 61, 0.07), 0 2px 6px -1px rgba(20, 40, 29, 0.04)',
        'card-hover': '0 10px 24px -4px rgba(21, 128, 61, 0.12), 0 4px 10px -2px rgba(20, 40, 29, 0.05)',
        'overlay': '0 12px 28px -6px rgba(20, 40, 29, 0.14)',
      },
    },
  },
  plugins: [],
};
