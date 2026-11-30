import type { Config } from 'tailwindcss'

// dusk v3 tokens (design/Dusk v3.dc.html): the single source for colour, type, radius and spacing.
const ok = (l: number, c = 0.006, h = 265) => `oklch(${l} ${c} ${h} / <alpha-value>)`
const lime = (a: number) => `oklch(.88 .19 125 / ${a})`
const hatch = 'repeating-linear-gradient(135deg, oklch(.78 .13 70) 0 3px, oklch(.78 .13 70 / .35) 3px 6px)'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: ok(0.13), bg: ok(0.16), sheet: ok(0.2), surface: ok(0.21), active: ok(0.32),
        track: ok(0.27), steady: ok(0.38),
        ink: '#f2f1ee', ink2: '#a6a8b0', ink3: '#8d9099', onlight: '#14160a', dots: '#6f727c',
        line1: ok(0.27), line2: ok(0.34), line3: ok(0.4),
        lime: ok(0.88, 0.19, 125), amber: ok(0.78, 0.13, 70),
        card: 'rgba(255,255,255,0.05)', tint: 'rgba(255,255,255,0.07)', scrim: 'rgba(0,0,0,0.55)',
      },
      fontFamily: { sans: ['Geist', 'sans-serif'], serif: ['Newsreader', 'serif'], mono: ['"IBM Plex Mono"', 'monospace'] },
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
      borderRadius: { sheet: '28px', card: '18px', row: '10px', bar: '12px' },
      // lime rings mark the one place to type or the current point; float lifts what sits above the page
      boxShadow: {
        composer: `inset 0 0 0 1px ${lime(0.5)}`,
        'composer-strong': `inset 0 0 0 1px ${lime(0.7)}`,
        'composer-focus': `inset 0 0 0 1px ${lime(1)}`,
        marker: `inset 0 0 0 2px ${lime(1)}`,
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
