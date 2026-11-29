import type { Config } from 'tailwindcss'

// dusk tokens: the single source for colour, type, radius and spacing.
const hatch = 'repeating-linear-gradient(135deg, rgba(242,241,236,.6) 0 3px, rgba(242,241,236,.18) 3px 6px)'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#13110f', bg: '#1e1b18', sheet: '#282623', surface: '#302d2b', active: '#3a3a35',
        track: '#3a3835', steady: '#403d39',
        ink: '#f2f1ec', ink2: '#c9c9bf', ink3: '#9a9a90', onlight: '#131312', dots: '#77776e',
        line1: '#34342e', line2: '#3c3c36', line3: '#4a4a44',
        glass: 'rgba(255,255,255,0.22)', glassdark: 'rgba(16,16,14,0.62)',
        card: 'rgba(255,255,255,0.06)', tint: 'rgba(255,255,255,0.09)',
        scrim: 'rgba(16,16,12,0.55)',
      },
      fontFamily: { sans: ['"Familjen Grotesk"', 'sans-serif'] },
      fontSize: {
        display: ['64px', { lineHeight: '1', fontWeight: '700', letterSpacing: '-0.04em' }],
        stepper: ['52px', { lineHeight: '1', fontWeight: '700', letterSpacing: '-0.03em' }],
        headline: ['33px', { lineHeight: '1.08', fontWeight: '500', letterSpacing: '-0.02em' }],
        title: ['26px', { lineHeight: '1.1', fontWeight: '600' }],
        stat: ['22px', { lineHeight: '1', fontWeight: '700' }],
        item: ['16px', { lineHeight: '1', fontWeight: '600' }],
        eyebrow: ['15px', { lineHeight: '1.3', fontWeight: '500' }],
        body: ['15px', { lineHeight: '1.4' }],
        small: ['14px', { lineHeight: '1.3' }],
        caption: ['13px', { lineHeight: '1', fontWeight: '500' }],
        micro: ['12px', { lineHeight: '1', fontWeight: '500' }],
      },
      borderRadius: { art: '36px', sheet: '32px', option: '26px', card: '18px', cardlg: '20px', row: '10px', bar: '12px' },
      spacing: { 4.5: '18px', 5.5: '22px', 6.5: '26px', 8.5: '34px', 11: '44px', 13: '52px', 14: '56px' },
      backgroundImage: {
        hatch,
        art: 'linear-gradient(180deg, rgba(0,0,0,.18) 0%, rgba(0,0,0,0) 30%, rgba(14,14,10,.6) 100%)',
        artfull: 'linear-gradient(180deg, rgba(0,0,0,.12) 0%, rgba(14,14,10,.64) 100%)',
      },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(8px)' } },
        fade: { from: { opacity: '0' } },
        up: { from: { transform: 'translateY(100%)' } },
        down: { from: { transform: 'translateY(-100%)' } },
        grow: { from: { transform: 'scaleX(0)' } },
      },
      animation: {
        rise: 'rise 280ms ease-out both',
        fade: 'fade 200ms ease-out both',
        up: 'up 280ms cubic-bezier(.2,.8,.2,1) both',
        down: 'down 280ms cubic-bezier(.2,.8,.2,1) both',
        grow: 'grow 400ms ease-out both',
      },
    },
  },
} satisfies Config
