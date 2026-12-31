import { useEffect, useRef } from 'react'
import Matter from 'matter-js'
import { skills, type Group } from '../data'
import { useReducedMotion } from '../hooks'

const groups = Object.keys(skills) as Group[]
const all = groups.flatMap((g, gi) => skills[g].map((name) => ({ name, gi })))

export default function Skills() {
  const pit = useRef<HTMLUListElement>(null)
  const kick = useRef<(gi: number) => void>(() => {})
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = pit.current
    if (!el || reduced) return
    const { Engine, Bodies, Body, Composite, Constraint } = Matter
    let cleanup = () => {}
    let started = false

    const start = () => {
      cleanup()
      el.classList.add('live')
      const W = el.clientWidth
      const H = el.clientHeight
      const chips = [...el.children] as HTMLElement[]
      const engine = Engine.create({ gravity: { x: 0, y: 1 } })
      const wall = { isStatic: true, friction: 0.6 }
      Composite.add(engine.world, [
        Bodies.rectangle(W / 2, H + 50, W * 3, 100, wall),
        Bodies.rectangle(-50, H / 2 - 1000, 100, H + 3000, wall),
        Bodies.rectangle(W + 50, H / 2 - 1000, 100, H + 3000, wall),
      ])
      const bodies = chips.map((chip, i) => {
        const w = chip.offsetWidth
        const h = chip.offsetHeight
        const x = w / 2 + Math.random() * Math.max(1, W - w)
        const b = Bodies.rectangle(x, -80 - i * 55, w, h, { restitution: 0.35, friction: 0.5, angle: (Math.random() - 0.5) * 1.2, chamfer: { radius: 4 } })
        return Object.assign(b, { w, h })
      })
      Composite.add(engine.world, bodies)
      kick.current = (gi) =>
        bodies.forEach((b, i) => {
          if (all[i].gi !== gi) return
          Body.setVelocity(b, { x: (Math.random() - 0.5) * 12, y: -14 - Math.random() * 8 })
          Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.4)
        })

      let grab: Matter.Constraint | null = null
      const at = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        return { x: e.clientX - r.left, y: e.clientY - r.top }
      }
      const release = () => {
        if (grab) Composite.remove(engine.world, grab)
        grab = null
      }
      const down = (e: PointerEvent) => {
        const i = chips.indexOf((e.target as HTMLElement).closest('li') as HTMLElement)
        if (i < 0) return
        e.preventDefault()
        release()
        const p = at(e)
        const b = bodies[i]
        grab = Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, length: 0, stiffness: 0.15, damping: 0.1 })
        Composite.add(engine.world, grab)
      }
      const move = (e: PointerEvent) => {
        if (grab) grab.pointA = at(e)
      }
      el.addEventListener('pointerdown', down)
      addEventListener('pointermove', move)
      addEventListener('pointerup', release)
      addEventListener('pointercancel', release)

      let raf = 0
      let last = performance.now()
      let debt = 0
      const STEP = 1000 / 60
      const tick = (now: number) => {
        debt = Math.min(debt + now - last, 60)
        last = now
        for (; debt >= STEP; debt -= STEP) Engine.update(engine, STEP)
        bodies.forEach((b, i) => {
          // A hard throw can tunnel through a wall; bring it back.
          if (b.position.y > H + 60 || b.position.x < -60 || b.position.x > W + 60) {
            Body.setPosition(b, { x: W / 2, y: -60 })
            Body.setVelocity(b, { x: 0, y: 0 })
          }
          chips[i].style.transform = `translate(${b.position.x - b.w / 2}px, ${b.position.y - b.h / 2}px) rotate(${b.angle}rad)`
        })
        raf = requestAnimationFrame(tick)
      }
      const vis = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(raf)
        if (entry.isIntersecting) {
          last = performance.now()
          raf = requestAnimationFrame(tick)
        }
      })
      vis.observe(el)

      cleanup = () => {
        vis.disconnect()
        cancelAnimationFrame(raf)
        el.removeEventListener('pointerdown', down)
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', release)
        removeEventListener('pointercancel', release)
        Engine.clear(engine)
        el.classList.remove('live')
        chips.forEach((c) => (c.style.transform = ''))
        kick.current = () => {}
      }
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started) return
        started = true
        document.fonts.ready.then(() => started && start())
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    let width = el.clientWidth
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      if (started) start()
    })
    ro.observe(el)
    return () => {
      started = false
      io.disconnect()
      ro.disconnect()
      cleanup()
    }
  }, [reduced])

  return (
    <section className="skills" id="skills" aria-labelledby="skills-h">
      <div className="skills-head">
        <h2 id="skills-h">Tools I throw around.</h2>
        <p>{reduced ? 'Coloured by type.' : 'You can throw them too. Or kick a whole category:'}</p>
        <div className="legend">
          {groups.map((g, gi) => (
            <button key={g} className={`chip g${gi}`} onClick={() => kick.current(gi)} disabled={reduced}>{g}</button>
          ))}
        </div>
      </div>
      <ul ref={pit} className="pit">
        {all.map((s) => (
          <li key={s.name} className={`chip g${s.gi}`}>{s.name}</li>
        ))}
      </ul>
    </section>
  )
}
