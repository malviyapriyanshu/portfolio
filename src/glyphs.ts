// Lettering drawn from scratch: each glyph is a function of its box, so letters can be
// squeezed and stretched while the stroke stays clean. Paths overshoot and are clipped.
type Glyph = (w: number, h: number, t: number) => string

const box = (w: number, h: number, t: number) => {
  const L = t / 2
  const R = w - t / 2
  const T = t / 2
  const B = h - t / 2
  const M = h * 0.54
  const r = Math.max(0, Math.min((R - L) / 2, (M - T) / 2, t * 1.1))
  return { L, R, T, B, M, r, cx: w / 2, over: h + t }
}

const bowl: Glyph = (w, h, t) => {
  const { L, R, T, M, r, over } = box(w, h, t)
  return `M${L} ${over}V${T}H${R - r}Q${R} ${T} ${R} ${T + r}V${M - r}Q${R} ${M} ${R - r} ${M}H${L}`
}

export const glyphs: Record<string, Glyph> = {
  P: bowl,
  R: (w, h, t) => {
    const { R, M, cx } = box(w, h, t)
    return `${bowl(w, h, t)}M${cx * 0.9} ${M}L${R + (t * 0.5 * (R - cx)) / (h - M)} ${h + t}`
  },
  I: (w, h, t) => {
    const { T, B, cx } = box(w, h, t)
    return `M0 ${T}H${w}M${cx} ${T}V${B}M0 ${B}H${w}`
  },
  Y: (w, h, t) => {
    const { L, R, M, r, cx, over } = box(w, h, t)
    return `M${L} ${-t}V${M - r}Q${L} ${M} ${L + r} ${M}H${R - r}Q${R} ${M} ${R} ${M - r}V${-t}M${cx} ${M}V${over}`
  },
  A: (w, h, t) => {
    const { L, R, T, r, over } = box(w, h, t)
    const bar = h * 0.62
    return `M${L} ${over}V${T + r}Q${L} ${T} ${L + r} ${T}H${R - r}Q${R} ${T} ${R} ${T + r}V${over}M${L} ${bar}H${R}`
  },
  N: (w, h, t) => {
    const { L, R, over } = box(w, h, t)
    return `M${L} ${over}V${-t}M${R} ${over}V${-t}M${L} 0L${R} ${h}`
  },
  S: (w, h, t) => {
    const { L, R, T, B, r } = box(w, h, t)
    const M = h / 2
    return `M${w + t} ${T}H${L + r}Q${L} ${T} ${L} ${T + r}V${M - r}Q${L} ${M} ${L + r} ${M}H${R - r}Q${R} ${M} ${R} ${M + r}V${B - r}Q${R} ${B} ${R - r} ${B}H${-t}`
  },
  H: (w, h, t) => {
    const { L, R, over } = box(w, h, t)
    return `M${L} ${-t}V${over}M${R} ${-t}V${over}M${L} ${h / 2}H${R}`
  },
  U: (w, h, t) => {
    const { L, R, B, r } = box(w, h, t)
    return `M${L} ${-t}V${B - r}Q${L} ${B} ${L + r} ${B}H${R - r}Q${R} ${B} ${R} ${B - r}V${-t}`
  },
  M: (w, h, t) => {
    const { L, R, cx, over } = box(w, h, t)
    return `M${L} ${over}V${-t}M${R} ${over}V${-t}M${L} 0L${cx} ${h * 0.6}L${R} 0`
  },
  L: (w, h, t) => {
    const { L, B } = box(w, h, t)
    return `M${L} ${-t}V${B}H${w + t}`
  },
  V: (w, h, t) => {
    const { L, R, cx } = box(w, h, t)
    const tip = h - t * 0.4
    const lean = ((cx - L) * t) / tip
    return `M${L - lean} ${-t}L${cx} ${tip}L${R + lean} ${-t}`
  },
}
