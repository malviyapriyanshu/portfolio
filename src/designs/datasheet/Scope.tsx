import { useCallback, useEffect, useRef, useState } from 'react'
import { glyphs, layout } from '../../glyphs'
import { useReducedMotion, useVisibleFrame } from '../../hooks'

type Dot = { x: number; y: number; lift: boolean }

// Both words as one long beam path, in a 0..1 square (y down).
const beam: Dot[] = ['PRIYANSHU', 'MALVIYA'].flatMap((word, row) =>
  layout(word, 0.2, 0.033).flatMap((l) =>
    glyphs[l.ch].lines.flatMap((line) =>
      line.flatMap(([x, y], i): Dot[] => {
        const map = (px: number, py: number) => ({ x: 0.5 + l.x + px * l.w, y: 0.25 + row * 0.3 + (1 - py) * 0.2 })
        const to = map(x, y)
        if (!i) return [{ ...to, lift: true }]
        const from = map(line[i - 1][0], line[i - 1][1])
        const n = Math.max(2, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 0.006))
        return Array.from({ length: n }, (_, k) => ({ x: from.x + ((to.x - from.x) * (k + 1)) / n, y: from.y + ((to.y - from.y) * (k + 1)) / n, lift: false }))
      }),
    ),
  ),
)
const span = Math.max(...beam.map((d) => d.x)) - Math.min(...beam.map((d) => d.x))

/** An oscilloscope in XY mode drawing the name. The pointer bends the beam like a magnet. */
export default function Scope() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const head = useRef(0)
  const clock = useRef(0)
  const magnet = useRef<{ x: number; y: number } | null>(null)
  const [noise, setNoise] = useState(4)
  const [speed, setSpeed] = useState(55)
  const reduced = useReducedMotion()

  const draw = useCallback(
    (dt: number) => {
      const c = canvas.current
      if (!c) return
      const W = c.clientWidth
      const H = c.clientHeight
      const dpr = Math.min(devicePixelRatio, 2)
      const g = c.getContext('2d')!
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
        c.width = Math.round(W * dpr)
        c.height = Math.round(H * dpr)
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      clock.current += dt
      const t = clock.current
      const k = Math.min((W * 0.88) / span, H * 1.25)
      const place = (d: Dot, i: number) => {
        let x = W / 2 + (d.x - 0.5) * k
        let y = H / 2 + (d.y - 0.5) * k
        const amp = (noise / 100) * k * 0.045
        x += Math.sin(i * 0.9 + t * 31) * amp * 0.6
        y += (Math.sin(i * 0.35 + t * 9) + Math.sin(i * 1.7 - t * 23) * 0.6) * amp
        const m = magnet.current
        if (m) {
          const dx = x - m.x
          const dy = y - m.y
          const r2 = dx * dx + dy * dy
          const pull = 0.55 * Math.exp(-r2 / (k * k * 0.018))
          // Push away and twist, the way a magnet bends a real beam.
          x += dx * pull - dy * pull * 0.9
          y += dy * pull + dx * pull * 0.9
        }
        return [x, y]
      }
      const n = beam.length
      if (reduced) head.current = 0
      else head.current = (head.current + dt * n * (0.12 + speed / 70)) % n

      const pts = beam.map(place)
      g.lineCap = g.lineJoin = 'round'
      // The tail dims behind the beam; draw it in bands of falling brightness.
      const BANDS = 10
      for (let b = 0; b < BANDS; b++) {
        g.beginPath()
        const from = Math.floor(head.current + (n * b) / BANDS)
        const to = Math.floor(head.current + (n * (b + 1)) / BANDS)
        for (let j = from; j <= to; j++) {
          const i = j % n
          if (j === from || beam[i].lift) g.moveTo(pts[i][0], pts[i][1])
          else g.lineTo(pts[i][0], pts[i][1])
        }
        const glow = reduced ? 1 : 0.42 + 0.58 * ((b + 1) / BANDS) ** 2
        g.globalAlpha = glow * 0.28
        g.strokeStyle = '#37d67a'
        g.lineWidth = Math.max(6, k * 0.015)
        g.stroke()
        g.globalAlpha = glow
        g.strokeStyle = '#b9ffd2'
        g.lineWidth = Math.max(1.6, k * 0.0034)
        g.stroke()
      }
      g.globalAlpha = 1
      if (!reduced) {
        const [x, y] = pts[Math.floor(head.current)]
        g.fillStyle = '#fff'
        g.beginPath()
        g.arc(x, y, Math.max(2.5, k * 0.006), 0, 7)
        g.fill()
      }
    },
    [noise, speed, reduced],
  )
  useVisibleFrame(canvas, draw, !reduced)
  useEffect(() => {
    if (!reduced) return
    const ro = new ResizeObserver(() => draw(0))
    ro.observe(canvas.current!)
    return () => ro.disconnect()
  }, [reduced, draw])

  return (
    <figure className="scope">
      <canvas
        ref={canvas}
        aria-hidden="true"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          magnet.current = { x: e.clientX - r.left, y: e.clientY - r.top }
        }}
        onPointerLeave={() => (magnet.current = null)}
      />
      {!reduced && (
        <figcaption>
          <label>Noise<input type="range" min="0" max="100" value={noise} onChange={(e) => setNoise(+e.target.value)} /></label>
          <label>Sweep speed<input type="range" min="0" max="100" value={speed} onChange={(e) => setSpeed(+e.target.value)} /></label>
          <span>Your pointer is a magnet.</span>
        </figcaption>
      )}
    </figure>
  )
}
