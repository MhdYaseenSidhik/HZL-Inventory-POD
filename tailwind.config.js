/** Tailwind utilities map to CSS variables in src/styles/tokens.css */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)', surface: 'var(--surface)', surface2: 'var(--surface-2)',
        line: 'var(--border)', lineStrong: 'var(--border-strong)',
        ink: 'var(--text)', muted: 'var(--text-muted)',
        accent: 'var(--accent)', accentSoft: 'var(--accent-soft)', accentInk: 'var(--accent-contrast)',
        success: 'var(--success)', successSoft: 'var(--success-soft)',
        warning: 'var(--warning)', warningSoft: 'var(--warning-soft)',
        danger: 'var(--danger)', dangerSoft: 'var(--danger-soft)',
        info: 'var(--info)', infoSoft: 'var(--info-soft)',
      },
      fontFamily: { sans: 'var(--font-sans)', mono: 'var(--font-mono)' },
      fontSize: {
        xs: 'var(--text-xs)', sm: 'var(--text-sm)', base: 'var(--text-md)',
        lg: 'var(--text-lg)', xl: 'var(--text-xl)', '2xl': 'var(--text-2xl)',
      },
      spacing: {
        1: 'var(--space-1)', 2: 'var(--space-2)', 3: 'var(--space-3)', 4: 'var(--space-4)',
        6: 'var(--space-6)', 8: 'var(--space-8)', 12: 'var(--space-12)',
        ctl: 'var(--control-md)', ctlsm: 'var(--control-sm)', side: 'var(--sidebar-w)',
      },
      borderRadius: { sm: 'var(--radius-sm)', md: 'var(--radius-md)' },
      boxShadow: { 1: 'var(--shadow-1)', 2: 'var(--shadow-2)', 3: 'var(--shadow-3)' },
      maxWidth: { content: 'var(--content-max)' },
      transitionDuration: { DEFAULT: '180ms' },
    },
  },
  plugins: [],
}
