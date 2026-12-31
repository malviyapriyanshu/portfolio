// Eight worlds, one per piece of work. Each surface is painted once from noise,
// then lit every frame from wherever the sun is.
type RGB = [number, number, number]
type World = { kind: 'gas' | 'rock' | 'sea'; colors: RGB[]; seed: number; size: number; ring?: string; air: string }

const worlds: World[] = [
  { kind: 'rock', colors: [[92, 62, 50], [176, 112, 78], [226, 170, 122]], seed: 3, size: 0.8, air: '255,190,140' },
  { kind: 'gas', colors: [[214, 178, 128], [238, 214, 170], [178, 128, 86]], seed: 9, size: 1.15, air: '255,225,180' },
  { kind: 'sea', colors: [[22, 62, 120], [40, 104, 150], [94, 134, 82], [236, 240, 240]], seed: 14, size: 1, air: '130,190,255' },
  { kind: 'rock', colors: [[70, 30, 26], [168, 66, 40], [222, 122, 76]], seed: 21, size: 0.85, air: '255,150,110' },
  { kind: 'gas', colors: [[196, 120, 78], [236, 206, 172], [150, 80, 56]], seed: 33, size: 1.4, air: '255,205,170' },
  { kind: 'gas', colors: [[206, 182, 134], [232, 214, 170], [182, 152, 106]], seed: 41, size: 1.15, ring: '226,204,160', air: '255,235,190' },
  { kind: 'gas', colors: [[118, 188, 200], [158, 214, 220], [96, 164, 182]], seed: 52, size: 1, ring: '150,200,212', air: '180,240,250' },
  { kind: 'gas', colors: [[46, 84, 176], [74, 122, 212], [34, 60, 140]], seed: 67, size: 1, air: '130,170,255' },
]

const hash = (x: number, y: number, s: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453
  return n - Math.floor(n)
}
const noise = (x: number, y: number, s: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  let [u, v] = [x - i, y - j]
  u = u * u * (3 - 2 * u)
  v = v * v * (3 - 2 * v)
  const a = hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u
  const b = hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u
  return a * (1 - v) + b * v
}
const fbm = (x: number, y: number, s: number) => {
  let v = 0
  let a = 0.5
  for (let i = 0; i < 5; i++) {
    v += a * noise(x, y, s + i)
    x *= 2.05
    y *= 2.05
    a *= 0.5
  }
  return v
}
const mix = (cs: RGB[], t: number): RGB => {
  const k = Math.min(0.9999, Math.max(0, t)) * (cs.length - 1)
  const i = Math.floor(k)
  return [0, 1, 2].map((c) => cs[i][c] + (cs[i + 1][c] - cs[i][c]) * (k - i)) as RGB
}

const S = 300
function paint(w: World) {
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')!
  const img = g.createImageData(S, S)
  for (let py = 0; py < S; py++)
    for (let px = 0; px < S; px++) {
      const x = (px + 0.5) / (S / 2) - 1
      const y = (py + 0.5) / (S / 2) - 1
      const rr = x * x + y * y
      if (rr > 1) continue
      const z = Math.sqrt(1 - rr)
      // Tip the axis a little, then read off longitude and latitude.
      const lat = Math.asin(Math.max(-1, Math.min(1, y * 0.95 + x * 0.31)))
      const lon = Math.atan2(x * 0.95 - y * 0.31, z)
      let rgb: RGB
      if (w.kind === 'gas') {
        const swirl = fbm(lon * 2.4, lat * 7, w.seed)
        const bands = 0.5 + 0.5 * Math.sin(lat * 13 + swirl * 3.4 + w.seed)
        rgb = mix(w.colors, bands * 0.72 + fbm(lon * 5, lat * 26, w.seed + 5) * 0.34)
      } else {
        const land = fbm(lon * 2.3 + 5, lat * 2.6 + 5, w.seed)
        if (w.kind === 'sea') {
          rgb = land > 0.52 ? mix([w.colors[2], [150, 128, 88]], (land - 0.52) * 5) : mix([w.colors[0], w.colors[1]], land * 1.8)
          const cap = Math.abs(lat) > 1.12 + land * 0.2
          const cloud = Math.max(0, fbm(lon * 3 + 9, lat * 6 + 2, w.seed + 8) - 0.5) * 3.6
          rgb = mix([rgb, w.colors[3]], cap ? 0.95 : cloud)
        } else {
          rgb = mix(w.colors, land * 1.25 - 0.1)
          const crater = noise(lon * 9, lat * 9, w.seed + 3)
          if (crater > 0.74) rgb = rgb.map((v) => v * 0.78) as RGB
        }
      }
      const limb = 0.5 + 0.5 * Math.pow(z, 0.55)
      const i = (py * S + px) * 4
      img.data[i] = rgb[0] * limb
      img.data[i + 1] = rgb[1] * limb
      img.data[i + 2] = rgb[2] * limb
      img.data[i + 3] = Math.min(1, (1 - Math.sqrt(rr)) * S * 0.5) * 255
    }
  g.putImageData(img, 0, 0)
  return c
}

export function createPlanets() {
  const skins = worlds.map(paint)
  return {
    size: (k: number) => worlds[k].size,
    /** `sx, sy` point from the planet toward the sun. */
    draw(g: CanvasRenderingContext2D, k: number, x: number, y: number, r: number, sx: number, sy: number, alpha: number) {
      const w = worlds[k]
      const d = Math.hypot(sx, sy) || 1
      const [lx, ly] = [sx / d, sy / d]
      g.save()
      g.globalAlpha = alpha
      const ring = (from: number, to: number) => {
        if (!w.ring) return
        for (const [rad, a, width] of [[1.5, 0.5, 0.16], [1.75, 0.75, 0.22], [2.02, 0.35, 0.12]]) {
          g.strokeStyle = `rgba(${w.ring},${a})`
          g.lineWidth = r * width
          g.beginPath()
          g.ellipse(x, y, r * rad, r * rad * 0.3, -0.32, from, to)
          g.stroke()
        }
      }
      ring(Math.PI, Math.PI * 2)
      const air = g.createRadialGradient(x + lx * r * 0.1, y + ly * r * 0.1, r * 0.94, x + lx * r * 0.1, y + ly * r * 0.1, r * 1.16)
      air.addColorStop(0, `rgba(${w.air},0.42)`)
      air.addColorStop(1, `rgba(${w.air},0)`)
      g.fillStyle = air
      g.beginPath()
      g.arc(x, y, r * 1.2, 0, Math.PI * 2)
      g.fill()
      g.drawImage(skins[k], x - r, y - r, r * 2, r * 2)
      // Night side.
      const night = g.createRadialGradient(x + lx * r * 0.75, y + ly * r * 0.75, r * 0.25, x + lx * r * 0.55, y + ly * r * 0.55, r * 1.62)
      night.addColorStop(0, 'rgba(3,6,16,0)')
      night.addColorStop(0.42, 'rgba(3,6,16,0.16)')
      night.addColorStop(0.72, 'rgba(3,6,16,0.82)')
      night.addColorStop(1, 'rgba(3,6,16,0.97)')
      g.fillStyle = night
      g.beginPath()
      g.arc(x, y, r * 1.005, 0, Math.PI * 2)
      g.fill()
      ring(0, Math.PI)
      g.restore()
    },
  }
}
