import { glyphs, layout } from '../../glyphs'
import { groups, skills, usedIn, work, type Group } from '../../data'
import { createNebula } from './nebula'
import { createPlanets } from './planets'

// One star per LeetCode problem: the first 77 are the hard ones, the next 300 medium.
export const STARS = 575
const HARD = 77
const MEDIUM = 377

type P = [number, number]
type Path = P[]
type Form = {
  w: number
  h: number
  /** 1 puts the figure right of the text on wide screens, -1 left, 0 centre. */
  side: number
  at: (i: number, t: number) => [x: number, y: number, bright: number]
  paths?: Path[]
  extra?: (g: CanvasRenderingContext2D, to: (x: number, y: number) => P, t: number, alpha: number) => void
}

const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}
const TAU = Math.PI * 2
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const GOLD = Math.PI * (3 - Math.sqrt(5))

/** Spreads an index around a list so big and small stars mix instead of bunching up. */
const shuffle = (i: number, n: number) => (i * 227 + 41) % n

/** Bright stars land on the corners, the rest space themselves evenly along the lines. */
function along(paths: Path[], n: number): P[] {
  const corners = [...new Map(paths.flat().map((p) => [p.map((v) => v.toFixed(3)).join(), p])).values()]
  // More corners than bright stars? Share the bright ones out evenly.
  const every = Math.max(1, corners.length / HARD)
  const chosen = new Set(Array.from({ length: Math.min(HARD, corners.length) }, (_, i) => corners[Math.floor(i * every)]))
  const out = [...chosen, ...corners.filter((p) => !chosen.has(p))]
  const segs = paths.flatMap((path) => path.slice(1).map((b, i) => ({ a: path[i], b, len: Math.hypot(b[0] - path[i][0], b[1] - path[i][1]) })))
  const total = segs.reduce((s, x) => s + x.len, 0)
  const rest = n - out.length
  const line: P[] = []
  let k = 0
  let walked = 0
  for (let i = 0; i < rest; i++) {
    const want = ((i + 0.5) / rest) * total
    while (k < segs.length - 1 && walked + segs[k].len < want) walked += segs[k++].len
    const { a, b, len } = segs[k]
    const u = (want - walked) / len
    line.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u])
  }
  // Stepping by a number coprime with the length visits every point once.
  let step = Math.round(rest * 0.618)
  while (gcd(rest, step) > 1) step++
  for (let i = 0; i < rest; i++) out.push(line[(i * step) % rest])
  return out
}

function lettering(rows: string[], side: number): Form {
  const step = 1.36
  const top = (-(rows.length - 1) * step) / 2
  const paths = rows.flatMap((row, r) =>
    layout(row, 1, 0.17).flatMap((l) => glyphs[l.ch].lines.map((line) => line.map(([x, y]): P => [l.x + x * l.w, top + r * step + 0.5 - y]))),
  )
  const pts = along(paths, STARS)
  const w = Math.max(...rows.map((r) => layout(r, 1, 0.17)[0].total))
  return { w, h: step * (rows.length - 1) + 1, side, paths, at: (i) => [...pts[i], 1] as [number, number, number] }
}

// The sphere: every solved problem. Drag to turn it.
const globe = { yaw: 0, speed: 0.16 }
const sphere: Form = {
  w: 2.1,
  h: 2.1,
  side: 1,
  at: (i) => {
    const n = shuffle(i, STARS)
    const y = 1 - (2 * (n + 0.5)) / STARS
    const r = Math.sqrt(1 - y * y)
    const a = n * GOLD + globe.yaw
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    return [x, y * 0.93 - z * 0.36, 0.4 + 0.6 * ((z * 0.93 + y * 0.36 + 1) / 2)]
  },
  extra: (g, to, _t, alpha) => {
    const ring = (f: (a: number) => [number, number, number]) => {
      for (const front of [false, true]) {
        g.globalAlpha = alpha * (front ? 0.5 : 0.16)
        g.beginPath()
        let pen = false
        for (let k = 0; k <= 72; k++) {
          const [x, y, z] = f((k / 72) * TAU)
          if (z * 0.93 + y * 0.36 > 0 !== front) {
            pen = false
            continue
          }
          const [px, py] = to(x, y * 0.93 - z * 0.36)
          if (pen) g.lineTo(px, py)
          else g.moveTo(px, py)
          pen = true
        }
        g.stroke()
      }
    }
    for (const lat of [-60, -30, 0, 30, 60]) {
      const y = Math.sin((lat * Math.PI) / 180)
      const r = Math.sqrt(1 - y * y)
      ring((a) => [Math.cos(a) * r, y, Math.sin(a) * r])
    }
    for (let m = 0; m < 6; m++) {
      const turn = (m / 6) * Math.PI - globe.yaw
      ring((a) => [Math.cos(a) * Math.cos(turn), Math.sin(a), Math.cos(a) * Math.sin(turn)])
    }
  },
}

// The orrery: one planet per piece of work. The view flies to whichever you are reading.
const TILT = 0.5
const orbit = (k: number) => 0.26 + k * 0.106
const onOrbit = (k: number, a: number): P => [Math.cos(a) * orbit(k), Math.sin(a) * orbit(k) * TILT - Math.cos(a) * orbit(k) * 0.16]
const angle = (k: number, t: number) => k * 2.2 + 0.6 + (t * 0.16) / (0.6 + k * 0.4)

function orrery(active: () => number, wide: () => boolean): Form & { step: (dt: number, t: number) => void } {
  const planets = createPlanets()
  const view = { x: 0, y: 0, zoom: 1 }
  const see = ([x, y]: P): P => [(x - view.x) * view.zoom, (y - view.y) * view.zoom]
  // Fade things out before they reach the text beside the figure.
  const edge = (x: number, y: number) => Math.max(0, Math.min(1, (1.12 - Math.hypot(x, y * 1.15)) * 4))
  return {
    w: 2.1,
    h: 1.4,
    side: -1,
    step(dt, t) {
      const k = active()
      const [x, y] = k < 0 ? [0, 0] : onOrbit(k, angle(k, t))
      const q = 1 - Math.exp(-dt * 3.2)
      // Lean toward the sun so the lit side and its light source stay in view.
      view.x += (x * 0.86 - view.x) * q
      view.y += (y * 0.86 - view.y) * q
      view.zoom += ((k < 0 ? 1 : 2.5) - view.zoom) * q
    },
    at: (i, t) => {
      const k = i % work.length
      const a = rand(i) * TAU + (t * 0.05) / (0.4 + k * 0.22)
      const [x, y] = see(onOrbit(k, a))
      const wobble = (rand(i + 210) - 0.5) * 0.03 * view.zoom
      return [x, y + wobble, 0.5 * edge(x, y)]
    },
    extra: (g, to, t, alpha) => {
      const unit = to(1, 0)[0] - to(0, 0)[0]
      const now = active()
      g.lineWidth = 1
      work.forEach((_, k) => {
        g.strokeStyle = k === now ? '#ffb085' : '#9fb4d8'
        for (let s = 0; s < 72; s++) {
          const p = see(onOrbit(k, (s / 72) * TAU))
          const q = see(onOrbit(k, ((s + 1) / 72) * TAU))
          const e = edge(...p)
          if (!e) continue
          g.globalAlpha = alpha * e * (k === now ? 0.8 : 0.24)
          g.beginPath()
          g.moveTo(...to(...p))
          g.lineTo(...to(...q))
          g.stroke()
        }
      })
      const sun = see([0, 0])
      const [sx, sy] = to(...sun)
      const R = unit * 0.075 * view.zoom ** 0.8
      const lit = alpha * Math.max(0.0, edge(sun[0] * 0.8, sun[1] * 0.8))
      g.save()
      g.globalCompositeOperation = 'lighter'
      for (const [size, color] of [[7, 'rgba(255,150,70,0.22)'], [3.2, 'rgba(255,190,110,0.5)'], [1.35, 'rgba(255,244,214,1)']] as const) {
        const glow = g.createRadialGradient(sx, sy, size < 2 ? R * 0.7 : 0, sx, sy, R * size)
        glow.addColorStop(0, color)
        glow.addColorStop(1, 'rgba(255,140,60,0)')
        g.globalAlpha = lit
        g.fillStyle = glow
        g.beginPath()
        g.arc(sx, sy, R * size, 0, TAU)
        g.fill()
      }
      g.restore()
      work
        .map((_, k) => ({ k, p: onOrbit(k, angle(k, t)) }))
        .sort((a, b) => a.p[1] - b.p[1])
        .forEach(({ k, p }) => {
          const q = see(p)
          const [x, y] = to(...q)
          const near = k === now ? 1.45 : 1
          const r = unit * 0.034 * planets.size(k) * view.zoom * (1 + (near - 1) * Math.min(1, (view.zoom - 1) / 1.5))
          planets.draw(g, k, x, y, r * (wide() ? 1 : 1.25), sx - x, sy - y, alpha * edge(q[0] * 0.9, q[1] * 0.9))
        })
    },
  }
}

// PacketDrop: a laptop and a phone with a stream between them.
const devices: Path[] = [
  [[-1.5, -0.45], [-0.3, -0.45], [-0.3, 0.38], [-1.5, 0.38], [-1.5, -0.45]],
  [[-1.5, 0.38], [-1.72, 0.62], [-0.08, 0.62], [-0.3, 0.38]],
  [[0.85, -0.55], [1.4, -0.55], [1.4, 0.62], [0.85, 0.62], [0.85, -0.55]],
  [[1.05, 0.5], [1.2, 0.5]],
]
const LINK = 330
const devicePts = along(devices, LINK)
const stream = { t: 0, speed: 1 }
const link: Form = {
  w: 3.3,
  h: 1.9,
  side: 1,
  paths: devices,
  at: (i) => {
    if (i < LINK) return [...devicePts[i], 1] as [number, number, number]
    const u = (rand(i) + stream.t * (0.1 + rand(i + 900) * 0.05)) % 1
    const spread = (rand(i + 400) - 0.5) * 0.3 * Math.sin(u * Math.PI)
    return [-0.9 + u * 2.02, -0.1 - Math.sin(u * Math.PI) * 0.85 + spread, Math.min(1, u * 6, (1 - u) * 6)]
  },
}

// Chapter: an open book.
const page = (s: number): Path[] => [
  [[0, -0.55], [s * 0.35, -0.72], [s * 1.3, -0.62], [s * 1.3, 0.6], [s * 0.35, 0.5], [0, 0.68], [0, -0.55]],
  ...Array.from({ length: 6 }, (_, k): Path => {
    const y = -0.42 + k * 0.155
    const end = k === 5 ? 0.75 : 1.14
    return [[s * 0.18, y], [s * 0.4, y - 0.08], [s * end, y - 0.03]]
  }),
]
const bookPaths = [...page(-1), ...page(1)]
const bookPts = along(bookPaths, STARS - 60)
const book: Form = {
  w: 2.8,
  h: 1.9,
  side: -1,
  paths: bookPaths,
  at: (i, t) => {
    if (i < bookPts.length) return [...bookPts[i], 1] as [number, number, number]
    const u = (rand(i) + t * 0.05) % 1
    return [(rand(i + 7) - 0.5) * (0.5 + u * 1.6) + Math.sin(t + i) * 0.03, -0.5 - u * 0.75, Math.min(1, u * 5, (1 - u) * 3)]
  },
}

// Skills: five constellations.
const spots: Record<string, P> = {
  SQL: [-0.95, -1.08], Java: [-1.6, -1], TypeScript: [-1.25, -0.72], JavaScript: [-1.55, -0.42],
  Flask: [-0.35, -0.8], WebSockets: [-0.42, -0.36], 'Spring Boot': [0.15, -0.5], RabbitMQ: [0.1, -0.95], 'Spring Batch': [0.75, -0.78],
  'Spring Security': [0.98, -0.45], Microservices: [0.55, -0.12], 'REST APIs': [-0.08, -0.05],
  'React.js': [-1.5, 0.12], Redux: [-1.1, 0.35], HTML5: [-1.52, 0.6], CSS3: [-1.05, 0.78],
  PostgreSQL: [-0.5, 0.4], 'MS SQL Server': [-0.35, 0.75], Redis: [-0.62, 1.05],
  Git: [0.45, 0.32], 'C#/.NET': [0.9, 0.2], RAG: [1.4, 0.38], LLMs: [1.3, 0.72], 'Clean Architecture': [0.4, 0.74], 'Root Cause Analysis': [0.62, 1.06],
}
const joins = [
  'SQL,Java,TypeScript,JavaScript',
  'Flask,WebSockets,Spring Boot,RabbitMQ',
  'Spring Boot,Spring Batch,Spring Security,Microservices,Spring Boot',
  'Microservices,REST APIs',
  'React.js,Redux,HTML5,CSS3',
  'PostgreSQL,MS SQL Server,Redis',
  'Git,C#/.NET,RAG,LLMs',
  'Git,Clean Architecture,Root Cause Analysis',
]
const names = groups.flatMap((k) => skills[k])
const hint = { skill: '', group: null as Group | null }
const groupOf = (n: string) => groups.find((k) => skills[k].includes(n))!
const chart: Form = {
  w: 3.5,
  h: 2.4,
  side: 1,
  at: (i) => (i < names.length ? [...spots[names[i]], 1.4] : [(rand(i) - 0.5) * 7, (rand(i + 60) - 0.5) * 3.6, 0.32]) as [number, number, number],
  extra: (g, to, _t, alpha) => {
    const focus = hint.group ?? (hint.skill ? groupOf(hint.skill) : null)
    const dim = (group: Group) => (focus && focus !== group ? 0.22 : 1)
    g.strokeStyle = '#ffb085'
    for (const j of joins) {
      const path = j.split(',')
      const on = focus === groupOf(path[0])
      g.globalAlpha = alpha * dim(groupOf(path[0])) * (on ? 1 : 0.55)
      g.lineWidth = on ? 1.8 : 1
      g.beginPath()
      path.forEach((n, i) => (i ? g.lineTo(...to(...spots[n])) : g.moveTo(...to(...spots[n]))))
      g.stroke()
    }
    const wide = innerWidth > 860
    g.textBaseline = 'middle'
    for (const n of names) {
      const on = hint.skill === n
      if (!wide && !on) continue
      const [x, y] = to(...spots[n])
      const flip = n === 'REST APIs' || (!wide && x > innerWidth * 0.62)
      g.textAlign = flip ? 'right' : 'left'
      const tx = x + (flip ? -15 : 15)
      g.globalAlpha = alpha * dim(groupOf(n))
      g.fillStyle = on ? '#ffb085' : '#f4ecd8'
      g.font = `700 ${on ? 19 : 16}px "Alegreya Sans", sans-serif`
      g.fillText(n, tx, y)
      if (!on) continue
      const where = Object.keys(usedIn).filter((k) => usedIn[k].includes(n))
      g.fillStyle = '#f4ecd8'
      g.font = '400 15px "Alegreya Sans", sans-serif'
      if (where.length) g.fillText(`Used in ${where.join(', ')}`, tx, y + 18)
      g.strokeStyle = '#ffb085'
      g.lineWidth = 1.5
      g.beginPath()
      g.arc(x, y, 12, 0, TAU)
      g.stroke()
    }
    g.textAlign = 'left'
  },
}

export type Live = { job: number; sending: boolean; group: Group | null }

/** A soft point of light, painted once per colour. */
function sprite(rgb: string, spikes = false) {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const g = c.getContext('2d')!
  const glow = g.createRadialGradient(48, 48, 0, 48, 48, 48)
  glow.addColorStop(0, '#fff')
  glow.addColorStop(0.1, `rgba(${rgb},0.95)`)
  glow.addColorStop(0.26, `rgba(${rgb},0.26)`)
  glow.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = glow
  g.fillRect(0, 0, 96, 96)
  if (spikes)
    // The cross a telescope's mirror mount adds to bright stars.
    for (const turn of [0, Math.PI / 2]) {
      g.save()
      g.translate(48, 48)
      g.rotate(turn)
      const ray = g.createLinearGradient(-48, 0, 48, 0)
      ray.addColorStop(0, `rgba(${rgb},0)`)
      ray.addColorStop(0.5, 'rgba(255,255,255,0.95)')
      ray.addColorStop(1, `rgba(${rgb},0)`)
      g.fillStyle = ray
      g.fillRect(-48, -0.9, 96, 1.8)
      g.restore()
    }
  return c
}

export function createSky(host: HTMLElement, sections: HTMLElement[], live: Live, reduced: boolean) {
  const nebula = createNebula(host)
  const canvas = document.createElement('canvas')
  host.append(canvas)
  const g = canvas.getContext('2d')!
  let W = 0
  let H = 0
  const system = orrery(() => live.job, () => W > 860)
  const forms: Form[] = [lettering(['PRIYANSHU', 'MALVIYA'], 0), sphere, system, link, book, chart, lettering(['SAY', 'HI'], 1)]
  const bright = sprite('255,176,133', true)
  // Real stars run from blue-white to amber.
  const tints = ['168,198,255', '206,222,255', '255,250,240', '255,232,196', '255,208,160'].map((c) => sprite(c))

  // Faint field stars on three depths, painted once and slid past each other.
  const layers = [0.25, 0.55, 1].map((depth) => ({ depth, tile: document.createElement('canvas') }))
  const TILE = 900
  layers.forEach(({ depth, tile }, l) => {
    tile.width = tile.height = TILE
    const q = tile.getContext('2d')!
    for (let i = 0; i < 230 - l * 70; i++) {
      const r = (0.35 + rand(i + l * 500) ** 6 * 1.5) * (0.7 + depth * 0.5)
      q.globalAlpha = 0.25 + rand(i + 90 + l) * 0.5
      q.fillStyle = ['#c4d6ff', '#fff', '#ffe6c8'][i % 3]
      q.beginPath()
      q.arc(rand(i * 3 + l) * TILE, rand(i * 7 + l + 2) * TILE, r, 0, TAU)
      q.fill()
    }
  })

  const size = () => {
    const dpr = Math.min(devicePixelRatio, 2)
    W = host.clientWidth
    H = host.clientHeight
    canvas.width = W * dpr
    canvas.height = H * dpr
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    nebula?.size(W, H)
  }
  const ro = new ResizeObserver(size)
  ro.observe(host)
  size()

  let cam = 0
  let chartTo: ((x: number, y: number) => P) | null = null
  const pointer = { x: -999, y: -999, power: 0, goal: 0 }
  const look: P = [0, 0]
  let grabbed: number | null = null
  const meteors: { x: number; y: number; a: number; life: number }[] = []
  const free = (e: Event) => !(e.target instanceof Element && e.target.closest('.text, .bar, .rail, a, button'))

  const findSkill = () => {
    hint.skill = ''
    if (!chartTo || Math.abs(cam - 5) > 0.25) return
    let best = W > 860 ? 46 : 34
    for (const n of names) {
      const [x, y] = chartTo(...spots[n])
      const d = Math.hypot(x - pointer.x, y - pointer.y)
      if (d < best) [best, hint.skill] = [d, n]
    }
  }
  const onMove = (e: PointerEvent) => {
    Object.assign(pointer, { x: e.clientX, y: e.clientY, goal: 1 })
    if (grabbed !== null) {
      globe.speed = (e.clientX - grabbed) * -0.25
      globe.yaw -= (e.clientX - grabbed) * 0.006
      grabbed = e.clientX
    }
    free(e) ? findSkill() : (hint.skill = '')
  }
  const onDown = (e: PointerEvent) => {
    if (!free(e)) return
    Object.assign(pointer, { x: e.clientX, y: e.clientY })
    findSkill()
    if (Math.abs(cam - 1) < 0.3) {
      grabbed = e.clientX
      host.parentElement!.classList.add('grabbing')
      if (e.pointerType === 'mouse') e.preventDefault()
    } else if (!hint.skill) meteors.push({ x: e.clientX, y: e.clientY, a: 0.35 + Math.random() * 0.5, life: 1 })
  }
  const onUp = () => {
    grabbed = null
    host.parentElement?.classList.remove('grabbing')
  }
  const onLeave = () => (pointer.goal = 0)
  if (!reduced) {
    addEventListener('pointermove', onMove)
    addEventListener('pointerdown', onDown)
    addEventListener('pointerup', onUp)
    addEventListener('pointercancel', onUp)
    document.documentElement.addEventListener('pointerleave', onLeave)
  }

  // Hold a figure while its section covers the middle of the screen, rearrange in the gaps.
  const where = () => {
    const mid = innerHeight / 2
    let last = 0
    for (let i = 0; i < sections.length; i++) {
      const r = sections[i].getBoundingClientRect()
      if (mid < r.top) return i ? i - 1 + (mid - last) / (r.top - last) : 0
      if (mid <= r.bottom) return i
      last = r.bottom
    }
    return sections.length - 1
  }

  const place = (f: Form) => {
    const wide = W > 860
    const side = wide ? f.side : 0
    const first = f === forms[0]
    const k = Math.min((W * (wide ? (side ? 0.5 : 0.8) : 0.88)) / f.w, (H * (wide ? (first ? 0.44 : 0.68) : 0.29)) / f.h)
    const cx = W / 2 + side * W * 0.215
    const cy = wide ? H * (first ? 0.36 : 0.53) : H * (first ? 0.34 : 0.31)
    return (x: number, y: number): P => [cx + x * k, cy + y * k]
  }

  const ease = (u: number) => u * u * (3 - 2 * u)
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  cam = where()
  let intro = reduced || cam > 0.5 ? 1 : 0
  let time = 0
  let nextMeteor = 5
  let drift = 0
  let last = performance.now()
  let raf = 0

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05)
    last = now
    if (document.hidden) return
    if (!reduced) time += dt
    intro = Math.min(1, intro + dt / 3.4)
    const f = where()
    const before = cam
    cam += (f - cam) * (reduced ? 1 : 1 - Math.exp(-dt * 7))
    if (Math.abs(cam - f) < 0.0005) cam = f
    const speed = dt ? (cam - before) / dt : 0
    drift += speed * dt
    pointer.power += (pointer.goal - pointer.power) * (1 - Math.exp(-dt * 6))
    if (pointer.goal) {
      look[0] += ((pointer.x / W - 0.5) * 2 - look[0]) * (1 - Math.exp(-dt * 2.5))
      look[1] += ((0.5 - pointer.y / H) * 2 - look[1]) * (1 - Math.exp(-dt * 2.5))
    }
    if (grabbed === null) {
      globe.speed += (0.16 - globe.speed) * (1 - Math.exp(-dt * 1.4))
      if (!reduced) globe.yaw += globe.speed * dt
    }
    stream.speed += ((live.sending ? 6 : 1) - stream.speed) * (1 - Math.exp(-dt * 4))
    if (!reduced) stream.t += dt * stream.speed
    hint.group = live.group
    system.step(reduced ? 9 : dt, time)

    const a = Math.min(Math.floor(cam), forms.length - 2)
    const u = cam - a
    const [A, B] = [forms[a], forms[a + 1]]
    const [toA, toB] = [place(A), place(B)]
    chartTo = place(chart)
    const wide = W > 860
    const side = wide ? A.side + (B.side - A.side) * ease(u) : 0
    nebula?.draw({ time, cam, lift: clamp(cam * 1.25), side, look })
    g.clearRect(0, 0, W, H)

    // Field stars: nearer layers slide faster, and stretch when you travel.
    const rush = Math.min(1, Math.abs(speed) * 0.5)
    for (const { depth, tile } of layers) {
      const ox = (((look[0] * -14 * depth) % TILE) + TILE) % TILE
      const oy = (((drift * -520 * depth + look[1] * 14 * depth) % TILE) + TILE) % TILE
      g.globalAlpha = 0.85 * clamp(intro * 2)
      const stretch = 1 + rush * depth * 0.5
      g.save()
      g.scale(1, stretch)
      for (let x = ox - TILE; x < W; x += TILE) for (let y = oy - TILE; y < H; y += TILE) g.drawImage(tile, x, y)
      g.restore()
    }
    // On the ground, the hills hide whatever is below the horizon.
    const lift = clamp(cam * 1.25)
    if (lift < 1 && nebula) {
      g.save()
      g.globalCompositeOperation = 'destination-out'
      const line = H * (0.5 + 0.33 + lift * 1.5)
      const fade = g.createLinearGradient(0, line - H * 0.09, 0, line + H * 0.03)
      fade.addColorStop(0, 'rgba(0,0,0,0)')
      fade.addColorStop(1, 'rgba(0,0,0,1)')
      g.globalAlpha = 1
      g.fillStyle = fade
      g.fillRect(0, line - H * 0.09, W, H)
      g.restore()
    }

    for (const [form, to, near] of [[A, toA, 1 - u * 3.2], [B, toB, 1 - (1 - u) * 3.2]] as const) {
      const alpha = clamp(near) * clamp(intro * 4 - 3)
      if (!alpha) continue
      g.strokeStyle = '#ffb085'
      g.lineWidth = 1
      if (form.paths) {
        g.globalAlpha = alpha * 0.42
        g.beginPath()
        for (const path of form.paths) path.forEach((p, i) => (i ? g.lineTo(...to(...p)) : g.moveTo(...to(...p))))
        g.stroke()
      }
      form.extra?.(g, to, time, alpha)
    }

    g.globalCompositeOperation = 'lighter'
    const base = Math.min(1.35, 0.52 + W / 2500)
    const turn = (1 - ease(intro)) * 1.5
    const [px, py] = [W * 0.5, H * 0.3]
    for (let i = STARS - 1; i >= 0; i--) {
      // Every star leaves at its own moment, on a slightly curved path.
      const late = rand(i + 33) * 0.35
      const v = ease(clamp((u - late) / 0.65))
      const pa = A.at(i, time)
      const pb = B.at(i, time)
      const [ax, ay] = toA(pa[0], pa[1])
      const [bx, by] = toB(pb[0], pb[1])
      const arc = Math.sin(v * Math.PI)
      const bend = arc * (rand(i + 5) - 0.5) * 0.35
      let x = ax + (bx - ax) * v - (by - ay) * bend
      let y = ay + (by - ay) * v + (bx - ax) * bend - arc * (rand(i + 71) - 0.5) * H * 0.3
      const glow = pa[2] + (pb[2] - pa[2]) * v
      const twinkle = 0.8 + 0.2 * Math.sin(time * (1.4 + rand(i) * 2.4) + i * 1.7)
      const alpha = clamp(glow * twinkle)
      if (alpha < 0.01) continue

      if (intro < 1) {
        // Opening: a long exposure. Stars wheel around the pole and settle into place.
        const rad = Math.hypot(x - px, y - py)
        const at = Math.atan2(y - py, x - px) - turn
        const trail = Math.min(0.6, turn * 0.55)
        g.globalAlpha = alpha * 0.6 * clamp(intro * 5)
        g.strokeStyle = i < HARD ? '#ffb085' : ['#a8c6ff', '#e6eeff', '#ffe8c4'][i % 3]
        g.lineWidth = i < MEDIUM ? 1.3 : 0.8
        g.beginPath()
        g.arc(px, py, rad, at - trail, at)
        g.stroke()
        x = px + Math.cos(at) * rad
        y = py + Math.sin(at) * rad
      }
      if (pointer.power > 0.01 && grabbed === null && !hint.skill) {
        const dx = x - pointer.x
        const dy = y - pointer.y
        const push = pointer.power * 26 * Math.exp(-(dx * dx + dy * dy) / 5200)
        const d = Math.hypot(dx, dy) || 1
        x += (dx / d) * push
        y += (dy / d) * push
      }
      const r = (i < HARD ? 13 + 3 * Math.min(glow, 1.4) : i < MEDIUM ? 6.6 : 4.4) * base
      g.globalAlpha = alpha
      g.drawImage(i < HARD ? bright : tints[i % 5], x - r, y - r, r * 2, r * 2)
    }

    // Shooting stars, now and then, or wherever you click.
    if (!reduced && (nextMeteor -= dt) < 0) {
      nextMeteor = 6 + Math.random() * 9
      meteors.push({ x: Math.random() * W * 0.8, y: Math.random() * H * 0.3, a: 0.3 + Math.random() * 0.5, life: 1 })
    }
    for (const m of meteors) {
      m.life -= dt / 0.9
      m.x += Math.cos(m.a) * dt * 950
      m.y += Math.sin(m.a) * dt * 950
      const tail = 170 * Math.min(1, m.life * 2)
      const [tx, ty] = [m.x - Math.cos(m.a) * tail, m.y - Math.sin(m.a) * tail]
      const streak = g.createLinearGradient(m.x, m.y, tx, ty)
      streak.addColorStop(0, 'rgba(255,255,255,0.95)')
      streak.addColorStop(1, 'rgba(160,200,255,0)')
      g.globalAlpha = clamp(m.life * 1.6)
      g.strokeStyle = streak
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(m.x, m.y)
      g.lineTo(tx, ty)
      g.stroke()
    }
    for (let i = meteors.length - 1; i >= 0; i--) if (meteors[i].life <= 0) meteors.splice(i, 1)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    onUp()
    removeEventListener('pointermove', onMove)
    removeEventListener('pointerdown', onDown)
    removeEventListener('pointerup', onUp)
    removeEventListener('pointercancel', onUp)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    nebula?.dispose()
    canvas.remove()
  }
}
