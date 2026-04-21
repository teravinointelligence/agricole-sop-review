import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      screens: {
        'xs': '560px',
        'agri-md': '820px',
        'agri-lg': '1100px',
        '3xl': '1400px',
      },
      colors: {
        // ── Legacy tokens (no tocar — vistas existentes dependen de estos) ──
        agricole: {
          olive: '#5B7A3A',
          'olive-dark': '#4A6630',
          cream: '#FAF8F4',
          brown: '#2D2A26',
          'gray-warm': '#8B8578',
          beige: '#E8E4DC',
          'green-text': '#1E7E34',
          'green-bg': '#C3E6CB',
          'red-text': '#DC3545',
          'red-bg': '#F5C6CB',
          'amber-text': '#856404',
          'amber-bg': '#FFF3CD',
          'blue-text': '#004085',
          'blue-bg': '#CCE5FF',
          'drive-blue': '#4285F4',
        },
        // ── Manuales (formal-orgánico) ───────────────────────────────────
        agri: {
          paper:      '#faf7f1',
          'paper-alt':'#f3eee4',
          'ink-1':    '#2a2620',
          'ink-2':    '#55504a',
          'ink-3':    '#8a857d',
          line:       '#d9d2c5',
          'line-soft':'#e8e1d1',
          olive:      '#7a6b3f',
          'olive-dk': '#5e5230',
          leaf:       '#4a6b3a',
          'leaf-bg':  '#e9eedf',
          wheat:      '#9a6d2a',
          'wheat-bg': '#f5e9d1',
          rust:       '#8a4a32',
          'rust-bg':  '#f2dfd6',
          draft:      '#a69e8f',
          'draft-bg': '#ece6d6',
        },
        // ── Design System v2 ──────────────────────────────────────────────
        ds: {
          // Fondos
          page:      '#FAF9F5',
          card:      '#FFFFFF',
          secondary: '#F5F3ED',
          // Bordes (usar como border-ds-line / border-ds-line-hover)
          line:       'rgba(0, 0, 0, 0.10)',
          'line-hover': 'rgba(0, 0, 0, 0.20)',
          // Texto
          'text-1': '#1A1A1A',
          'text-2': '#5F5E5A',
          'text-3': '#888780',
          // Success
          success:    '#3B6D11',
          'success-mid': '#63991C',
          'success-bg':  '#EAF3DE',
          // Warning
          warning:    '#854F0B',
          'warning-mid': '#EF9F27',
          'warning-bg':  '#FAEEDA',
          // Danger
          danger:     '#A32D2D',
          'danger-mid': '#E24B4A',
          'danger-bg':  '#FCEBEB',
          // Neutral
          neutral:    '#5F5E5A',
          'neutral-mid': '#B4B2A9',
          'neutral-bg':  '#F1EFE8',
          // Brand
          brand:      '#3B6D11',
          // Tipos de checklist
          'apertura-bg': '#E6F1FB',
          'apertura':    '#0C447C',
          'cierre-bg':   '#EEEDFE',
          'cierre':      '#3C3489',
          'diario-bg':   '#E1F5EE',
          'diario':      '#085041',
          'semanal-bg':  '#FBEAF0',
          'semanal':     '#72243E',
          'protocolo-bg':'#F1EFE8',
          'protocolo':   '#444441',
        },
      },
      fontFamily: {
        // Legacy
        serif: ['DM Serif Display', 'serif'],
        sans:  ['Instrument Sans', 'sans-serif'],
        // DS v2
        'ds-sans': ['Inter', 'system-ui', 'sans-serif'],
        'ds-mono': ['"JetBrains Mono"', 'monospace'],
        // Manuales DS
        'agri-serif': ['Fraunces', 'Georgia', 'serif'],
        'agri-sans':  ['Inter', 'system-ui', 'sans-serif'],
        'agri-mono':  ['"JetBrains Mono"', 'monospace'],
      },
      fontSize: {
        'ds-10': ['10px', { lineHeight: '1.4' }],
        'ds-11': ['11px', { lineHeight: '1.4' }],
        'ds-12': ['12px', { lineHeight: '1.5' }],
        'ds-13': ['13px', { lineHeight: '1.5' }],
        'ds-14': ['14px', { lineHeight: '1.5' }],
        'ds-15': ['15px', { lineHeight: '1.5' }],
        'ds-17': ['17px', { lineHeight: '1.4' }],
        'ds-22': ['22px', { lineHeight: '1.3' }],
        'ds-26': ['26px', { lineHeight: '1.25' }],
      },
      borderRadius: {
        'ds-sm':   '6px',
        'ds-md':   '8px',
        'ds-lg':   '12px',
        'ds-xl':   '16px',
        'ds-pill': '20px',
      },
    },
  },
  plugins: [],
}
export default config
