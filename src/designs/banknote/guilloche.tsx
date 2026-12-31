import { useCallback, useEffect, useRef } from 'react'
import { useReducedMotion, useVisibleFrame } from '../../hooks'

const TAU = Math.PI * 2

/** Turns any text into 32 repeatable bytes. A SHA-256 hash is used as is. */
export function toBytes(seed: string): number[] {
  if (/^[0-9a-f]{64}$/.test(seed)) return seed.match(/../g)!.map((h) => parseInt(h, 16))
  let h = 2166136261
  return Array.from({ length: 32 }, (_, i) => {
    for (const c of seed + i) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
    return (h >>> 13) & 255
  })
}

/** Prepares a canvas for one frame and hands back its size and the design's current inks. */
export function setup(c: HTMLCanvasElement) {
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
  const inks = ['--t1', '--t2', '--t3'].map((v) => css.getPropertyValue(v))
  return { g, W, H, inks, ink: css.getPropertyValue('--ink') }
}

/** The rosette: rings of phase-shifted waves whose counts and depths come from the bytes. */
export function drawRosette(g: CanvasRenderingContext2D, cx: number, cy: number, R: number, b: number[], inks: string[], t: number) {
  g.lineWidth = Math.max(0.6, R / 420)
  const rings = 4
  for (let r = 0; r < rings; r++) {
    const [p, q, s, d] = b.slice(r * 4, r * 4 + 4)
    const petals = 6 + (p % 15)
    const beat = 3 + (q % 8)
    const mid = [0.8, 0.56, 0.36, 0.17][r]
    const depth = [0.19, 0.17, 0.14, 0.12][r] * (0.75 + (s / 255) * 0.5)
    const copies = 9 + (d % 6)
    const turn = t * (r % 2 ? -0.05 : 0.05)
    g.strokeStyle = inks[(r + b[31]) % inks.length]
    for (let k = 0; k < copies; k++) {
      const shift = (k / copies) * TAU
      g.beginPath()
      const steps = petals * 22
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * TAU
        const rad = R * (mid + depth * Math.sin(petals * a + shift) * (0.62 + 0.38 * Math.cos(beat * a - shift + t * 0.4)))
        g.lineTo(cx + Math.cos(a + turn) * rad, cy + Math.sin(a + turn) * rad)
      }
      g.stroke()
    }
  }
}

export function Rosette({ seed, className = '' }: { seed: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(0)
  const now = useRef<number[]>(toBytes(seed))
  const grow = useRef(1)
  const reduced = useReducedMotion()

  useEffect(() => {
    const next = toBytes(seed)
    if (next.join() === now.current.join()) return
    now.current = next
    grow.current = 0
  }, [seed])

  const draw = useCallback((dt: number) => {
    const c = canvas.current
    if (!c) return
    time.current += dt
    grow.current = Math.min(1, grow.current + dt / 0.9)
    const { g, W, H, inks } = setup(c)
    const e = 1 - (1 - grow.current) ** 3
    drawRosette(g, W / 2, H / 2, (Math.min(W, H) / 2) * 0.99 * e, now.current, inks, time.current)
  }, [])
  useVisibleFrame(canvas, draw, !reduced)
  useStill(canvas, () => {
    grow.current = 1
    draw(0)
  }, reduced, seed)
  return <canvas ref={canvas} className={`rosette ${className}`} aria-hidden="true" />
}

/** A woven strip, the kind that borders a note. */
export function Band({ seed }: { seed: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(0)
  const reduced = useReducedMotion()
  const draw = useCallback(
    (dt: number) => {
      const c = canvas.current
      if (!c) return
      time.current += dt
      const b = toBytes(seed)
      const { g, W, H, inks } = setup(c)
      g.lineWidth = 0.9
      const f = 0.012 + (b[0] / 255) * 0.012
      const m = 0.003 + (b[1] / 255) * 0.004
      for (let layer = 0; layer < 2; layer++) {
        g.strokeStyle = inks[(b[2] + layer) % 3]
        for (let k = 0; k < 9; k++) {
          g.beginPath()
          const s = (k / 9) * Math.PI
          for (let x = 0; x <= W + 5; x += 5)
            g.lineTo(x, H / 2 + (H / 2 - 2) * Math.sin(x * f * (layer + 1) + s + time.current * 0.25) * Math.cos(x * m - s * 0.6 + layer))
          g.stroke()
        }
      }
    },
    [seed],
  )
  useVisibleFrame(canvas, draw, !reduced)
  useStill(canvas, () => draw(0), reduced, seed)
  return <canvas ref={canvas} className="band" aria-hidden="true" />
}

/** With reduced motion: draw once, and again when the size, seed or UV light changes. */
export function useStill(ref: React.RefObject<HTMLCanvasElement | null>, draw: () => void, on: boolean, key: string) {
  const latest = useRef(draw)
  latest.current = draw
  useEffect(() => {
    if (!on) return
    const go = () => latest.current()
    const ro = new ResizeObserver(go)
    ro.observe(ref.current!)
    const mo = new MutationObserver(go)
    mo.observe(document.documentElement, { attributes: true })
    go()
    return () => {
      ro.disconnect()
      mo.disconnect()
    }
  }, [on, ref, key])
}
