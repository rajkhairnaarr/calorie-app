import type { Config } from 'tailwindcss'

// graphite + signal orange. One accent: the main action and live status dots, nothing else.
const accent = (a: number) => `rgb(255 106 26 / ${a})`
// above plan is a fact, not an alarm: grey stripes plus words, never red
const hatch = 'repeating-linear-gradient(135deg, #8c8981 0 2px, rgba(140,137,129,.25) 2px 5px)'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0a0a09', bg: '#0e0e0d', sheet: '#151513', surface: '#181816', active: '#2a2a27',
        track: '#252522', steady: '#3a3a35',
        ink: '#f3f1ec', ink2: '#aaa79f', ink3: '#8e8b83', onlight: '#140f0a', dots: '#6c6a63',
        line1: '#22221f', line2: '#2f2f2b', line3: '#403f3a',
        accent: 'rgb(255 106 26 / <alpha-value>)',
        card: 'rgba(255,255,255,0.035)', tint: 'rgba(255,255,255,0.06)', scrim: 'rgba(0,0,0,0.6)',
      },
      // Doto is the one type twist: big numbers only, as if printed by the dot grid behind them
      fontFamily: { sans: ['"Inter Tight"', 'system-ui', 'sans-serif'], dot: ['Doto', '"JetBrains Mono"', 'monospace'], mono: ['"JetBrains Mono"', 'monospace'] },
      // nothing heavier than 500
      fontWeight: { semibold: '500', bold: '500' },
      fontSize: {
        hero: ['112px', { lineHeight: '0.85', fontWeight: '300', letterSpacing: '-0.05em' }],
        display: ['72px', { lineHeight: '0.9', fontWeight: '300', letterSpacing: '-0.04em' }],
        stepper: ['52px', { lineHeight: '1', fontWeight: '300', letterSpacing: '-0.03em' }],
        headline: ['44px', { lineHeight: '1.02', fontWeight: '300', letterSpacing: '-0.03em' }],
        title: ['30px', { lineHeight: '1.1', fontWeight: '300', letterSpacing: '-0.02em' }],
        stat: ['28px', { lineHeight: '1', fontWeight: '300' }],
        row: ['17px', { lineHeight: '1.2' }],
        item: ['16px', { lineHeight: '1.2' }],
        eyebrow: ['12px', { lineHeight: '1.3', letterSpacing: '0.04em' }],
        body: ['15px', { lineHeight: '1.45' }],
        small: ['14px', { lineHeight: '1.3' }],
        caption: ['13px', { lineHeight: '1.2' }],
        micro: ['12px', { lineHeight: '1' }],
        number: ['40px', { lineHeight: '1', fontWeight: '300', letterSpacing: '-0.02em' }],
        subtitle: ['26px', { lineHeight: '1.25', fontWeight: '300' }],
        lead: ['24px', { lineHeight: '1.25', fontWeight: '300' }],
      },
      borderRadius: { sheet: '24px', card: '16px', row: '10px', bar: '4px' },
      // the accent ring marks the one place to type; float lifts what sits above the page
      boxShadow: {
        composer: 'inset 0 0 0 1px #2f2f2b',
        'composer-strong': 'inset 0 0 0 1px #403f3a',
        'composer-focus': `inset 0 0 0 1px ${accent(1)}, 0 0 0 4px ${accent(0.14)}`,
        marker: `inset 0 0 0 2px ${accent(1)}`,
        float: '0 12px 32px -8px rgba(0, 0, 0, 0.6)',
      },
      transitionTimingFunction: { 'out-strong': 'cubic-bezier(.23, 1, .32, 1)' },
      spacing: { 1.25: '5px', 15: '60px', 17: '68px', 19: '76px', 4.5: '18px', 5.5: '22px', 6.5: '26px', 8.5: '34px', 11: '44px', 13: '52px', 14: '56px' },
      backgroundImage: { hatch },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(8px)' } },
        fade: { from: { opacity: '0' } },
        up: { from: { transform: 'translateY(100%)' } },
        down: { from: { transform: 'translateY(-100%)' } },
        'fade-out': { to: { opacity: '0' } },
        'up-out': { to: { transform: 'translateY(100%)' } },
        'down-out': { to: { opacity: '0', transform: 'translateY(-100%)' } },
        grow: { from: { transform: 'scaleX(0)' } },
        pop: { from: { opacity: '0', transform: 'scale(.6)' } },
        fall: { from: { opacity: '0', transform: 'translateY(-48px)' } },
      },
      animation: {
        rise: 'rise 280ms ease-out both',
        fade: 'fade 200ms ease-out both',
        up: 'up 280ms cubic-bezier(.2,.8,.2,1) both',
        down: 'down 280ms cubic-bezier(.2,.8,.2,1) both',
        'fade-out': 'fade-out 200ms ease-out both',
        'up-out': 'up-out 200ms cubic-bezier(.2,.8,.2,1) both',
        'down-out': 'down-out 200ms cubic-bezier(.2,.8,.2,1) both',
        grow: 'grow 400ms ease-out both',
        pop: 'pop 180ms cubic-bezier(.23,1,.32,1) both',
        fall: 'fall 600ms cubic-bezier(.23,1,.32,1) both',
      },
    },
  },
} satisfies Config
