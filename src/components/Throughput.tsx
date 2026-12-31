import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion, useVisibleFrame } from '../hooks'

const LANES = 12
type Packet = { lane: number; x: number }

export default function Throughput() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const counter = useRef<HTMLSpanElement>(null)
  const packets = useRef<Packet[]>([])
  const wait = useRef(0)
  const done = useRef(0)
  const [parallel, setParallel] = useState(false)
  const reduced = useReducedMotion()

  const draw = useCallback(
    (dt: number) => {
      const c = canvas.current
      if (!c) return
      const W = c.clientWidth
      const H = c.clientHeight
      const dpr = Math.min(devicePixelRatio, 2)
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
        c.width = Math.round(W * dpr)
        c.height = Math.round(H * dpr)
      }
      const g = c.getContext('2d')!
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      const css = getComputedStyle(c)
      const ink = css.getPropertyValue('--ink')
      const fill = css.getPropertyValue('--c')
      const ground = css.getPropertyValue('--d')

      const lane = H / LANES
      const s = lane * 0.62
      const mid = W / 2
      const gate = Math.min(W * 0.16, 130)
      const speed = 260

      wait.current -= dt
      if (wait.current <= 0) {
        wait.current += 0.32
        const lanes = parallel ? [...Array(LANES).keys()] : [LANES / 2]
        for (const l of lanes) packets.current.push({ lane: l, x: -s - (parallel ? (l * 37) % 80 : 0) })
      }
      g.strokeStyle = ink
      g.lineWidth = 1
      g.globalAlpha = 0.35
      g.beginPath()
      for (let l = 0; l < LANES; l++) {
        g.moveTo(0, (l + 0.5) * lane)
        g.lineTo(W, (l + 0.5) * lane)
      }
      g.stroke()
      g.globalAlpha = 1
      g.lineWidth = 2.5
      for (const p of packets.current) {
        const before = p.x
        p.x += speed * dt
        if (before < mid && p.x >= mid) done.current++
        const y = p.lane * lane + (lane - s) / 2
        g.fillStyle = p.x > mid ? fill : ground
        g.fillRect(p.x, y, s, s)
        g.strokeRect(p.x, y, s, s)
      }
      packets.current = packets.current.filter((p) => p.x < W + s)

      g.fillStyle = ink
      const gh = parallel ? H : lane * 3
      const gy = parallel ? 0 : LANES / 2 * lane + lane / 2 - gh / 2
      g.fillRect(mid - gate / 2, gy, gate, gh)
      if (counter.current) counter.current.textContent = done.current.toLocaleString('en')
    },
    [parallel],
  )
  useVisibleFrame(canvas, draw, !reduced)

  useEffect(() => {
    if (!reduced) return
    // No animation: show one still frame of the current mode.
    packets.current = []
    for (let i = 0; i < 90; i++) draw(0.05)
  }, [reduced, draw])

  return (
    <section className="throughput" aria-labelledby="tp">
      <div className="throughput-head">
        <h2 id="tp">I made a batch job <span className="nowrap">10–15x</span> faster.</h2>
        <div>
          <p>
            It was a Spring Batch backend that anonymizes data. What did it: resolving hashes in memory,
            processing columns side by side, and writing in batches.
          </p>
          <div className="switch" role="group" aria-label="Processing mode">
            <button aria-pressed={!parallel} onClick={() => setParallel(false)}>One at a time</button>
            <button aria-pressed={parallel} onClick={() => setParallel(true)}>In parallel</button>
          </div>
        </div>
      </div>
      <canvas ref={canvas} role="img" aria-label={parallel ? 'Twelve lanes of records passing through a processor' : 'One lane of records passing through a processor'} />
      <p className="throughput-foot">
        <span ref={counter} className="count">0</span> records through since you got here. The drawing runs at 12×.
      </p>
    </section>
  )
}
