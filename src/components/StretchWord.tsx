import { useCallback, useEffect, useRef, useState } from 'react'
import { glyphs } from '../glyphs'
import { useReducedMotion, useVisibleFrame } from '../hooks'

const COLORS = ['var(--a)', 'var(--b)', 'var(--c)', 'var(--d)']

/** Fills its container with letter tiles that swell toward the pointer. Click a tile to recolour it. */
export default function StretchWord({ rows, seed = 0 }: { rows: string[]; seed?: number }) {
  const svg = useRef<SVGSVGElement>(null)
  const size = useRef({ w: 0, h: 0 })
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const clock = useRef(0)
  const rowWeights = useRef(rows.map(() => 1))
  const colWeights = useRef(rows.map((r) => [...r].map(() => 1)))
  const reduced = useReducedMotion()
  const [colors, setColors] = useState(() => rows.map((r, ri) => [...r].map((_, i) => (i + ri * 2 + seed) % 4)))

  const draw = useCallback(
    (ease: number) => {
      const el = svg.current
      const { w: W, h: H } = size.current
      if (!el || !W || !H) return
      const t = clock.current
      // With nobody touching it, an invisible hand drifts across the letters.
      const p = pointer.current ?? {
        x: W * (0.5 + 0.46 * Math.sin(t * 0.7 - 1.1)),
        y: H * (0.5 + 0.4 * Math.sin(t * 0.43)),
      }
      const rowGoal = rows.map((_, i) => 1 + 0.85 * Math.exp(-(((p.y / H - (i + 0.5) / rows.length) / 0.33) ** 2)))
      rowWeights.current = rowWeights.current.map((v, i) => v + (rowGoal[i] - v) * ease)
      const rowSum = rowWeights.current.reduce((a, b) => a + b, 0)

      let y = 0
      rows.forEach((row, ri) => {
        const h = (rowWeights.current[ri] / rowSum) * H
        const near = rowGoal[ri] - 1
        const weights = colWeights.current[ri]
        for (let i = 0; i < weights.length; i++) {
          const d = (p.x / W - (i + 0.5) / weights.length) / 0.13
          const goal = 1 + (0.7 + 2.4 * near) * Math.exp(-d * d)
          weights[i] += (goal - weights[i]) * ease
        }
        const sum = weights.reduce((a, b) => a + b, 0)
        const group = el.children[ri]
        let x = 0
        weights.forEach((weight, i) => {
          const w = (weight / sum) * W
          const [tile, inner] = group.children[i].children as unknown as [SVGRectElement, SVGSVGElement]
          tile.setAttribute('x', `${x}`)
          tile.setAttribute('y', `${y}`)
          tile.setAttribute('width', `${w + 0.6}`)
          tile.setAttribute('height', `${h + 0.6}`)
          const pad = Math.min(w * 0.1, h * 0.07, 18)
          const iw = w - pad * 2
          const ih = h - pad * 2
          const stroke = Math.min(iw * 0.32, ih * 0.19)
          inner.setAttribute('x', `${x + pad}`)
          inner.setAttribute('y', `${y + pad}`)
          inner.setAttribute('width', `${iw}`)
          inner.setAttribute('height', `${ih}`)
          const path = inner.firstElementChild!
          path.setAttribute('d', glyphs[row[i]](iw, ih, stroke))
          path.setAttribute('stroke-width', `${stroke}`)
          x += w
        })
        y += h
      })
    },
    [rows],
  )

  useEffect(() => {
    const el = svg.current!
    const ro = new ResizeObserver(([entry]) => {
      size.current = { w: entry.contentRect.width, h: entry.contentRect.height }
      draw(1)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [draw])

  const frame = useCallback(
    (dt: number) => {
      clock.current += dt
      draw(1 - Math.exp(-dt * 7))
    },
    [draw],
  )
  useVisibleFrame(svg, frame, !reduced)

  const move = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect()
    pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  return (
    <svg ref={svg} className="stretch" aria-hidden="true" onPointerMove={move} onPointerDown={move} onPointerLeave={() => (pointer.current = null)}>
      {rows.map((row, ri) => (
        <g key={row}>
          {Array.from(row, (_, i) => (
            <g
              key={i}
              onClick={() => setColors((c) => c.map((r, a) => (a === ri ? r.map((v, b) => (b === i ? (v + 1) % 4 : v)) : r)))}
            >
              <rect style={{ fill: COLORS[colors[ri][i]] }} />
              <svg overflow="hidden">
                <path fill="none" stroke="var(--ink)" strokeMiterlimit={12} />
              </svg>
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}
