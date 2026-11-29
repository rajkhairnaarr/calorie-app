// Public-domain paintings, National Gallery of Art open access (CC0), served by NGA IIIF. Always shown blurred.
const UUIDS = ['a2e6da57-3cd1-4235-b20e-95dcaefed6c8', '4eea1722-7227-4a93-97fd-fe679520cf5b', '763eb3f5-53c8-419d-91b3-1686e4e23140']
const FALLBACKS = ['oklch(0.62 0.07 310)', 'oklch(0.6 0.08 60)', 'oklch(0.55 0.06 230)', 'oklch(0.5 0.06 160)']

/** Paintings rotate per screen and per day. */
export function art(slot: number, now = new Date()) {
  const day = Math.floor(now.getTime() / 86_400_000)
  const i = slot + day
  return {
    url: `https://api.nga.gov/iiif/${UUIDS[i % UUIDS.length]}/full/!800,800/0/default.jpg`,
    fallback: FALLBACKS[i % FALLBACKS.length],
  }
}
