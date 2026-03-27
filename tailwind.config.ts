import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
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
      },
      fontFamily: {
        serif: ['DM Serif Display', 'serif'],
        sans: ['Instrument Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
