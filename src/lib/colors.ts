// src/lib/colors.ts

/** Read a CSS variable from :root */
export function cssVar(name: string, fallback = "#fff") {
  // getComputedStyle is safe client-side; if SSR is added later, guard it
  if (typeof window === "undefined") return fallback
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

/** Build the brand palette from your styles.css variables */
export function brandPalette() {
  const brand  = cssVar("--brand",  "#8b2300")
  const accent = cssVar("--accent", "#4db6ff")
  const danger = cssVar("--danger", "#ff6b6b")
  const ink    = cssVar("--ink",    "#ffffff")
  const muted  = cssVar("--muted",  "#c0c0c0")
  const panel  = cssVar("--panel",  "#0a1030")
  const bg     = cssVar("--bg",     "#090017cb")

  const rgba = (hex: string, a = 0.25) => {
    const h = hex.replace("#", "")
    const full = h.length === 3 ? [...h].map(x => x + x).join("") : h
    const r = parseInt(full.slice(0, 2), 16)
    const g = parseInt(full.slice(2, 4), 16)
    const b = parseInt(full.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${a})`
  }

  return {
    brand, accent, danger, ink, muted,
    brandSoft:  rgba(brand,  .22),
    accentSoft: rgba(accent, .22),
    dangerSoft: rgba(danger, .22),
    grid:       rgba(ink,    .12),
    axis:       rgba(ink,    .55),
    paper:      panel,
    backdrop:   bg,
  }
}
