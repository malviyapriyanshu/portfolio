import { useCallback, useRef } from 'react'
import { allSkills } from '../../data'
import { useReducedMotion, useVisibleFrame } from '../../hooks'
import { drawRosette, setup, toBytes, useStill } from './guilloche'

const names = allSkills.map((s) => s.name)
const LINE = 9
const ZOOM = 3.6
const bytes = toBytes('microprint')
// Long enough to run off the edge of a very wide screen; each line starts at a different skill.
const lines = names.map((_, i) => [...names.slice(i), ...names.slice(0, i)].join('   ').concat('   ').repeat(4))

/** Skills set in 5px type, with a magnifier to read them. */
export default function Microprint() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(0)
  const lens = useRef({ x: 0, y: 0 })
  const hand = useRef<{ x: number; y: number } | null>(null)
  const reduced = useReducedMotion()

  const draw = useCallback((dt: number) => {
    const c = canvas.current
    if (!c) return
    time.current += dt
    const t = time.current
    const { g, W, H, inks, ink } = setup(c)
    const ground = getComputedStyle(c).getPropertyValue('--ground')
    const R = Math.min(W * 0.27, H * 0.36, 180)

    const print = () => {
      g.globalAlpha = 0.42
      drawRosette(g, W * 0.5, H * 0.5, H * 0.62, bytes, inks, 0)
      g.globalAlpha = 1
      g.fillStyle = ink
      g.font = '600 5px "Anek Latin Variable", sans-serif'
      g.textBaseline = 'middle'
      for (let row = 0, y = LINE; y < H; row++, y += LINE) g.fillText(lines[(row * 7) % lines.length], 4 - (row % 3) * 14, y)
    }
    print()

    // Until someone takes hold of it, the magnifier drifts along on its own.
    const goal = hand.current ?? { x: W * (0.5 + 0.34 * Math.sin(t * 0.5)), y: H * (0.5 + 0.2 * Math.sin(t * 0.83)) }
    const pull = lens.current.x ? 1 - Math.exp(-dt * 10) : 1
    lens.current.x += (goal.x - lens.current.x) * pull
    lens.current.y += (goal.y - lens.current.y) * pull
    const { x, y } = lens.current
    g.save()
    g.beginPath()
    g.arc(x, y, R, 0, Math.PI * 2)
    g.fillStyle = ground
    g.fill()
    g.clip()
    g.translate(x, y)
    g.scale(ZOOM, ZOOM)
    g.translate(-x, -y)
    print()
    g.restore()
    g.strokeStyle = ink
    g.lineWidth = 9
    g.beginPath()
    g.arc(x, y, R + 4, 0, Math.PI * 2)
    g.stroke()
    g.lineCap = 'round'
    g.lineWidth = 20
    g.beginPath()
    g.moveTo(x + (R + 14) * 0.707, y + (R + 14) * 0.707)
    g.lineTo(x + (R + 95) * 0.707, y + (R + 95) * 0.707)
    g.stroke()
  }, [])
  useVisibleFrame(canvas, draw, !reduced)
  useStill(canvas, () => draw(0), reduced, 'microprint')

  const take = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    hand.current = { x: e.clientX - r.left, y: e.clientY - r.top }
    if (reduced) {
      lens.current = { ...hand.current }
      draw(0)
    }
  }
  return <canvas ref={canvas} className="microprint" aria-hidden="true" onPointerMove={take} onPointerDown={take} onPointerLeave={() => (hand.current = null)} />
}
