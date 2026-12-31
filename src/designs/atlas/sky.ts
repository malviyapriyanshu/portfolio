import { glyphs, layout } from '../../glyphs'
import { groups, skills, work } from '../../data'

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

// The sphere: every solved problem, turning slowly.
const sphere: Form = {
  w: 2.1,
  h: 2.1,
  side: 1,
  at: (i, t) => {
    const n = shuffle(i, STARS)
    const y = 1 - (2 * (n + 0.5)) / STARS
    const r = Math.sqrt(1 - y * y)
    const a = n * GOLD + t * 0.16
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    return [x, y * 0.93 - z * 0.36, 0.4 + 0.6 * ((z * 0.93 + y * 0.36 + 1) / 2)]
  },
  extra: (g, to, t, alpha) => {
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
      const turn = (m / 6) * Math.PI + t * 0.16
      ring((a) => [Math.cos(a) * Math.cos(turn), Math.sin(a), Math.cos(a) * Math.sin(turn)])
    }
  },
}

// The orrery: one orbit per piece of work.
const TILT = 0.5
const orbit = (k: number) => 0.24 + k * 0.108
const orrery = (active: () => number): Form => ({
  w: 2.1,
  h: 1.4,
  side: -1,
  at: (i, t) => {
    const k = i % work.length
    const a = rand(i) * TAU + (t * 0.16) / (0.4 + k * 0.22)
    const r = orbit(k)
    return [Math.cos(a) * r, Math.sin(a) * r * TILT - Math.cos(a) * r * 0.16, k === active() ? 1 : 0.5]
  },
  extra: (g, to, t, alpha) => {
    work.forEach((_, k) => {
      const on = k === active()
      g.globalAlpha = alpha * (on ? 1 : 0.28)
      g.lineWidth = on ? 2 : 1
      g.beginPath()
      for (let s = 0; s <= 90; s++) {
        const a = (s / 90) * TAU
        g.lineTo(...to(Math.cos(a) * orbit(k), Math.sin(a) * orbit(k) * TILT - Math.cos(a) * orbit(k) * 0.16))
      }
      g.stroke()
      const a = k * 2.2 + (t * 0.5) / (0.6 + k * 0.4)
      const [x, y] = to(Math.cos(a) * orbit(k), Math.sin(a) * orbit(k) * TILT - Math.cos(a) * orbit(k) * 0.16)
      g.globalAlpha = alpha
      g.beginPath()
      g.arc(x, y, on ? 13 : 6, 0, TAU)
      g.fill()
    })
    g.lineWidth = 1
    const [cx, cy] = to(0, 0)
    g.beginPath()
    g.arc(cx, cy, 17, 0, TAU)
    g.fill()
  },
})

// PacketDrop: a laptop and a phone with a stream between them.
const devices: Path[] = [
  [[-1.5, -0.45], [-0.3, -0.45], [-0.3, 0.38], [-1.5, 0.38], [-1.5, -0.45]],
  [[-1.5, 0.38], [-1.72, 0.62], [-0.08, 0.62], [-0.3, 0.38]],
  [[0.85, -0.55], [1.4, -0.55], [1.4, 0.62], [0.85, 0.62], [0.85, -0.55]],
  [[1.05, 0.5], [1.2, 0.5]],
]
const LINK = 330
const devicePts = along(devices, LINK)
const link: Form = {
  w: 3.3,
  h: 1.9,
  side: 1,
  paths: devices,
  at: (i, t) => {
    if (i < LINK) return [...devicePts[i], 1] as [number, number, number]
    const u = (rand(i) + t * (0.1 + rand(i + 900) * 0.05)) % 1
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
const chart: Form = {
  w: 3.5,
  h: 2.4,
  side: 1,
  paths: joins.map((j) => j.split(',').map((n) => spots[n])),
  at: (i) => (i < names.length ? [...spots[names[i]], 1.4] : [(rand(i) - 0.5) * 7, (rand(i + 60) - 0.5) * 3.6, 0.32]) as [number, number, number],
  extra: (g, to, _t, alpha) => {
    if (innerWidth <= 860) return
    g.globalAlpha = alpha
    g.font = '700 16px "Alegreya Sans", sans-serif'
    g.textBaseline = 'middle'
    for (const n of names) {
      const [x, y] = to(...spots[n])
      g.fillText(n, x + 13, y)
    }
  },
}

export function createSky(host: HTMLElement, sections: HTMLElement[], active: () => number, reduced: boolean) {
  const canvas = document.createElement('canvas')
  host.append(canvas)
  const g = canvas.getContext('2d')!
  const forms = [lettering(['PRIYANSHU', 'MALVIYA'], 0), sphere, orrery(active), link, book, chart, lettering(['SAY', 'HI'], 1)]
  const ivory = '#f4ecd8'
  const apricot = '#ffb085'
  let W = 0
  let H = 0
  const size = () => {
    const dpr = Math.min(devicePixelRatio, 2)
    W = host.clientWidth
    H = host.clientHeight
    canvas.width = W * dpr
    canvas.height = H * dpr
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  const ro = new ResizeObserver(size)
  ro.observe(host)
  size()

  const pointer = { x: -999, y: -999, power: 0, goal: 0 }
  const onMove = (e: PointerEvent) => Object.assign(pointer, { x: e.clientX, y: e.clientY, goal: 1 })
  const onLeave = () => (pointer.goal = 0)
  if (!reduced) {
    addEventListener('pointermove', onMove)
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
    const k = Math.min((W * (wide ? (side ? 0.5 : 0.84) : 0.88)) / f.w, (H * (wide ? 0.68 : 0.29)) / f.h)
    const cx = W / 2 + side * W * 0.215
    const cy = wide ? H * (f === forms[0] ? 0.45 : 0.53) : H * (f === forms[0] ? 0.4 : 0.31)
    return (x: number, y: number): P => [cx + x * k, cy + y * k]
  }

  const ease = (u: number) => u * u * (3 - 2 * u)
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  let cam = where()
  let intro = reduced ? 1 : 0
  let time = 0
  let last = performance.now()
  let raf = 0

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05)
    last = now
    if (document.hidden) return
    if (!reduced) time += dt
    intro = Math.min(1, intro + dt / 2.2)
    const f = where()
    cam += (f - cam) * (reduced ? 1 : 1 - Math.exp(-dt * 8))
    if (Math.abs(cam - f) < 0.0005) cam = f
    pointer.power += (pointer.goal - pointer.power) * (1 - Math.exp(-dt * 6))

    const a = Math.min(Math.floor(cam), forms.length - 2)
    const u = cam - a
    const [A, B] = [forms[a], forms[a + 1]]
    const [toA, toB] = [place(A), place(B)]
    g.clearRect(0, 0, W, H)

    // The chart's rim and degree ticks, turning as you travel.
    const R = Math.hypot(W, H) * 0.46
    g.strokeStyle = ivory
    g.lineWidth = 1
    g.globalAlpha = 0.16
    for (const r of [R, R + 12, R * 0.66]) {
      g.beginPath()
      g.arc(W / 2, H * 0.52, r, 0, TAU)
      g.stroke()
    }
    g.beginPath()
    const spin = cam * 0.35 + time * 0.006
    for (let d = 0; d < 180; d++) {
      const q = (d / 180) * TAU + spin
      const out = R + (d % 15 ? 12 : 26)
      g.moveTo(W / 2 + Math.cos(q) * R, H * 0.52 + Math.sin(q) * R)
      g.lineTo(W / 2 + Math.cos(q) * out, H * 0.52 + Math.sin(q) * out)
    }
    g.stroke()

    for (const [form, to, near] of [[A, toA, 1 - u * 3.2], [B, toB, 1 - (1 - u) * 3.2]] as const) {
      const alpha = clamp(near) * clamp(intro * 3 - 2)
      if (!alpha) continue
      g.strokeStyle = g.fillStyle = apricot
      g.lineWidth = 1
      if (form.paths) {
        g.globalAlpha = alpha * 0.55
        g.beginPath()
        for (const path of form.paths) path.forEach((p, i) => (i ? g.lineTo(...to(...p)) : g.moveTo(...to(...p))))
        g.stroke()
      }
      if (form === chart) g.fillStyle = ivory
      form.extra?.(g, to, time, alpha)
    }

    const base = Math.min(1.45, 0.78 + W / 3000)
    for (let i = STARS - 1; i >= 0; i--) {
      // Every star leaves at its own moment, on a slightly curved path.
      const late = rand(i + 33) * 0.35
      const v = ease(clamp((u - late) / 0.65))
      const pa = A.at(i, time)
      const pb = B.at(i, time)
      const [ax, ay] = toA(pa[0], pa[1])
      const [bx, by] = toB(pb[0], pb[1])
      const bend = Math.sin(v * Math.PI) * (rand(i + 5) - 0.5) * 0.35
      let x = ax + (bx - ax) * v - (by - ay) * bend
      let y = ay + (by - ay) * v + (bx - ax) * bend - Math.sin(v * Math.PI) * (rand(i + 71) - 0.5) * H * 0.3
      if (intro < 1) {
        const q = 1 - (1 - clamp((intro - rand(i + 12) * 0.35) / 0.6)) ** 3
        const ang = rand(i) * TAU
        x = (W / 2 + Math.cos(ang) * W * 0.62) * (1 - q) + x * q
        y = (H / 2 + Math.sin(ang) * H * 0.62) * (1 - q) + y * q
      }
      if (pointer.power > 0.01) {
        const dx = x - pointer.x
        const dy = y - pointer.y
        const push = pointer.power * 34 * Math.exp(-(dx * dx + dy * dy) / 5200)
        const d = Math.hypot(dx, dy) || 1
        x += (dx / d) * push
        y += (dy / d) * push
      }
      const glow = pa[2] + (pb[2] - pa[2]) * v
      g.globalAlpha = clamp(glow * (0.82 + 0.18 * Math.sin(time * 2 + i * 1.7)))
      if (i < HARD) {
        // Hard problems get the six-pointed star of a printed atlas.
        const r = 5.4 * base * Math.min(glow, 1.4)
        g.fillStyle = apricot
        g.beginPath()
        for (let k = 0; k < 12; k++) {
          const q = (k / 12) * TAU - Math.PI / 2
          const rr = k % 2 ? r * 0.42 : r
          g.lineTo(x + Math.cos(q) * rr, y + Math.sin(q) * rr)
        }
        g.fill()
      } else {
        g.fillStyle = ivory
        g.beginPath()
        g.arc(x, y, (i < MEDIUM ? 1.9 : 1.15) * base, 0, TAU)
        g.fill()
      }
    }
    g.globalAlpha = 1
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    canvas.remove()
  }
}
