// Single-line lettering in a unit box (y up). The Factory builds 3D letters from it,
// the Datasheet traces it on an oscilloscope.
export type Point = [number, number]
type Glyph = { w: number; lines: Point[][] }

const P: Point[] = [[0, 0], [0, 1], [0.74, 1], [1, 0.86], [1, 0.6], [0.74, 0.46], [0, 0.46]]

export const glyphs: Record<string, Glyph> = {
  P: { w: 1, lines: [P] },
  R: { w: 1, lines: [P, [[0.5, 0.46], [1, 0]]] },
  I: { w: 0.55, lines: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]], [[0, 0], [1, 0]]] },
  Y: { w: 1.05, lines: [[[0, 1], [0.5, 0.48], [1, 1]], [[0.5, 0.48], [0.5, 0]]] },
  A: { w: 1.1, lines: [[[0, 0], [0.5, 1], [1, 0]], [[0.17, 0.34], [0.83, 0.34]]] },
  N: { w: 1, lines: [[[0, 0], [0, 1], [1, 0], [1, 1]]] },
  S: { w: 0.95, lines: [[[1, 0.86], [0.76, 1], [0.24, 1], [0, 0.86], [0, 0.64], [0.24, 0.5], [0.76, 0.5], [1, 0.36], [1, 0.14], [0.76, 0], [0.24, 0], [0, 0.14]]] },
  H: { w: 1, lines: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]] },
  U: { w: 1, lines: [[[0, 1], [0, 0.18], [0.24, 0], [0.76, 0], [1, 0.18], [1, 1]]] },
  M: { w: 1.25, lines: [[[0, 0], [0, 1], [0.5, 0.36], [1, 1], [1, 0]]] },
  L: { w: 0.85, lines: [[[0, 1], [0, 0], [1, 0]]] },
  V: { w: 1.1, lines: [[[0, 1], [0.5, 0], [1, 1]]] },
}

/** Lays a word out centred on x = 0. `unit` is letter height, widths scale with it. */
export function layout(word: string, unit: number, gap: number) {
  const widths = [...word].map((c) => glyphs[c].w * unit * 0.62)
  const total = widths.reduce((a, b) => a + b, 0) + gap * (word.length - 1)
  let x = -total / 2
  return [...word].map((ch, i) => {
    const at = { ch, x, w: widths[i], total }
    x += widths[i] + gap
    return at
  })
}
