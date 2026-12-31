import * as THREE from 'three'
import { glyphs, layout } from '../../glyphs'
import { allSkills, groups, work } from '../../data'

const C = { white: '#ffffff', pale: '#a9c0ff', navy: '#0a1a66', amber: '#ffb800', coral: '#ff6b4a', mint: '#4fe0b0', sky: '#7fd3ff' }
const GROUP = [C.coral, C.amber, C.sky, C.mint, C.white]

// One stop per page section. `side` is where the scene sits on wide screens: 1 right, -1 left.
const STOPS = [
  { x: 0, y: 3.7, w: 25, h: 12, side: 0, turn: 0, tilt: 0.24 },
  { x: 36, y: 2.4, w: 24, h: 11, side: 1, turn: -0.35, tilt: 0.6 },
  { x: 66, y: 6.5, w: 11, h: 13, side: -1, turn: 0.35, tilt: 0.28 },
  { x: 94, y: 3.6, w: 17, h: 10, side: 1, turn: -0.2, tilt: 0.35 },
  { x: 120, y: 3.8, w: 14, h: 11, side: -1, turn: 0.3, tilt: 0.45 },
  { x: 152, y: 5.8, w: 27, h: 13, side: 1, turn: -0.12, tilt: 0.2 },
  { x: 191, y: 3.4, w: 25, h: 11, side: 1, turn: -0.45, tilt: 0.35 },
]

type Actor = { mesh: THREE.Object3D; home: THREE.Vector3; y: number; vy: number; delay: number; spin: number }

export function createScene(host: HTMLElement, sections: HTMLElement[], reduced: boolean) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  renderer.shadowMap.enabled = true
  host.append(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 300)
  scene.add(new THREE.HemisphereLight('#ffffff', '#dfe5ff', 2.5))
  const sun = new THREE.DirectionalLight('#ffffff', 2.1)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 24, bottom: -24, near: 1, far: 90 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.04
  scene.add(sun, sun.target)

  // The floor only draws shadows, so it matches the page background exactly.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), new THREE.ShadowMaterial({ color: '#04104f', opacity: 0.42 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.x = 90
  floor.receiveShadow = true
  scene.add(floor)

  const mats = new Map<string, THREE.MeshLambertMaterial>()
  const mat = (color: string) => {
    if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color }))
    return mats.get(color)!
  }
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const box = (parent: THREE.Object3D, w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) =>
    add(parent, new THREE.BoxGeometry(w, h, d), mat(color), x, y, z)
  const at = (x: number, z = 0) => {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    scene.add(g)
    return g
  }

  const textures: THREE.Texture[] = []
  const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    textures.push(t)
    return t
  }

  // Belts: a striped texture that scrolls.
  const belts: { t: THREE.Texture; per: number }[] = []
  const belt = (x0: number, x1: number, z: number, width: number, y = 1) => {
    const len = x1 - x0
    const t = paint(64, 8, (g) => {
      g.fillStyle = C.navy
      g.fillRect(0, 0, 64, 8)
      g.fillStyle = '#1c319a'
      g.fillRect(0, 0, 5, 8)
    })
    t.wrapS = THREE.RepeatWrapping
    t.repeat.x = len / 1.5
    belts.push({ t, per: 1.5 })
    const g = at((x0 + x1) / 2, z)
    const top = add(g, new THREE.PlaneGeometry(len, width), new THREE.MeshLambertMaterial({ map: t }), 0, y + 0.01, 0)
    top.rotation.x = -Math.PI / 2
    top.castShadow = false
    box(g, len, 0.4, width + 0.3, C.pale, 0, y - 0.21, 0)
    for (let i = 0; i <= len / 6; i++) box(g, 0.3, y - 0.4, width, C.pale, -len / 2 + 0.6 + (i * (len - 1.2)) / Math.max(1, Math.floor(len / 6)), (y - 0.4) / 2, 0)
  }
  belt(-60, 184, 3.4, 1.9)

  // The one packet that makes the whole trip with you.
  const hero = at(0, 3.4)
  box(hero, 1.3, 1.1, 1.3, C.amber, 0, 1.56, 0)
  box(hero, 0.28, 1.12, 1.32, C.white, 0, 1.56, 0)

  // Stop 0: the name.
  const actors: Actor[] = []
  const clickable: THREE.Object3D[] = []
  const letter = (ch: string, w: number, h: number, t: number, color: string) => {
    const g = new THREE.Group()
    const depth = 1.1
    const iw = w - t
    const ih = h - t
    for (const line of glyphs[ch].lines) {
      line.forEach(([px, py], i) => {
        const x = px * iw + t / 2 - w / 2
        const y = py * ih + t / 2
        const joint = add(g, new THREE.CylinderGeometry(t / 2, t / 2, depth, 20), mat(color), x, y, 0)
        joint.rotation.x = Math.PI / 2
        if (!i) return
        const x0 = line[i - 1][0] * iw + t / 2 - w / 2
        const y0 = line[i - 1][1] * ih + t / 2
        const seg = box(g, Math.hypot(x - x0, y - y0), t, depth, color, (x + x0) / 2, (y + y0) / 2, 0)
        seg.rotation.z = Math.atan2(y - y0, x - x0)
      })
    }
    return g
  }
  const word = (text: string, baseY: number, z: number, color: string, first: number) =>
    layout(text, 3.7, 0.42).forEach((l, i) => {
      const g = letter(l.ch, l.w, 3.7, 0.74, color)
      const home = new THREE.Vector3(l.x + l.w / 2, baseY, z)
      g.position.copy(home)
      scene.add(g)
      const a: Actor = { mesh: g, home, y: reduced ? 0 : 16 + i * 0.8, vy: 0, delay: first + i * 0.07, spin: 0 }
      g.userData.actor = a
      actors.push(a)
      clickable.push(g)
    })
  box(scene, 25.5, 4.3, 2.4, C.pale, 0, 2.15, -4.2)
  word('PRIYANSHU', 4.3, -4.2, C.white, 0)
  word('MALVIYA', 0, -0.6, C.amber, 0.5)

  // Stop 1: one lane in, twelve lanes out.
  const mill = at(36, -4)
  belt(20, 34, -4, 1.4)
  belt(38, 54, -4, 9.6)
  box(mill, 6.5, 6, 11, C.white, 0, 3, 0)
  box(mill, 6.6, 0.7, 11.1, C.coral, 0, 4.9, 0)
  box(mill, 0.1, 1.7, 2, C.navy, -3.26, 1.9, 0)
  box(mill, 0.1, 1.4, 9.8, C.navy, 3.26, 1.75, 0)
  const gears = [-2.7, 0, 2.7].map((z) => {
    const g = new THREE.Group()
    for (let i = 0; i < 4; i++) box(g, 2.1, 0.45, 0.45, C.navy).rotation.y = (i * Math.PI) / 4
    g.position.set(0, 6.35, z)
    mill.add(g)
    return g
  })
  const LANES = 12
  const PER = 14
  const singles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat(C.white), PER / 2)
  const many = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mat(C.amber), LANES * PER)
  for (const m of [singles, many]) {
    m.castShadow = true
    m.frustumCulled = false
    scene.add(m)
  }
  const M = new THREE.Matrix4()
  const flow = (t: number) => {
    for (let i = 0; i < singles.count; i++) singles.setMatrixAt(i, M.makeTranslation(20 + ((i * 2 + t * 2.4) % 14), 1.33, -4))
    for (let l = 0; l < LANES; l++)
      for (let i = 0; i < PER; i++) many.setMatrixAt(l * PER + i, M.makeTranslation(39 + ((i * (15 / PER) + t * 2.4 + ((l * 7) % 5) * 0.21) % 15), 1.28, -4 + (l - 5.5) * 0.78))
    singles.instanceMatrix.needsUpdate = many.instanceMatrix.needsUpdate = true
  }

  flow(0)

  // Stop 2: a till that prints as you scroll.
  const till = at(66, -2.4)
  box(till, 8, 3.2, 5, C.white, 0, 1.6, 0)
  box(till, 8.1, 0.5, 5.1, C.coral, 0, 2.5, 0)
  box(till, 6.6, 0.12, 0.7, C.navy, 0, 3.24, -0.6)
  box(till, 2.4, 0.16, 1.3, C.navy, -2.3, 3.26, 1.3)
  for (let i = 0; i < 6; i++) box(till, 0.6, 0.3, 0.6, i === 5 ? C.amber : C.pale, 0.6 + (i % 3) * 0.95, 3.3, 0.85 + Math.floor(i / 3) * 0.95)
  const PAPER = 10
  const receipt = paint(768, 1344, (g) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 768, 1344)
    g.fillStyle = C.navy
    g.font = '800 62px "Gabarito Variable", sans-serif'
    g.textAlign = 'center'
    g.fillText('Tata Consultancy', 384, 110)
    g.fillText('Services', 384, 178)
    g.fillRect(48, 222, 672, 6)
    work.forEach((w, i) => {
      const y = 306 + i * 112
      g.textAlign = 'left'
      g.font = '600 38px "Gabarito Variable", sans-serif'
      g.fillText(w.title, 48, y)
      g.textAlign = 'right'
      g.font = '800 38px "Gabarito Variable", sans-serif'
      g.fillText(w.figure, 720, y)
      g.globalAlpha = 0.25
      g.fillRect(48, y + 34, 672, 3)
      g.globalAlpha = 1
    })
    g.font = '800 58px "Gabarito Variable", sans-serif'
    g.textAlign = 'left'
    g.fillText('Reopened', 48, 1254)
    g.textAlign = 'right'
    g.fillText('0', 720, 1254)
  })
  const paper = add(till, new THREE.PlaneGeometry(PAPER * 0.571, PAPER), new THREE.MeshLambertMaterial({ map: receipt, side: THREE.DoubleSide }), 0, 0, -0.6)

  // Stop 3: laptop to phone.
  const lan = at(94, -1.6)
  box(lan, 6.4, 0.35, 4.2, C.white, -4.6, 0.18, 0)
  box(lan, 5.6, 0.06, 1.8, C.pale, -4.6, 0.38, -0.7)
  const lid = new THREE.Group()
  lid.position.set(-4.6, 0.35, -2.1)
  lid.rotation.x = -0.24
  box(lid, 6.4, 4.3, 0.25, C.white, 0, 2.15, 0)
  box(lid, 5.9, 3.8, 0.06, C.navy, 0, 2.15, 0.14)
  for (let i = 0; i < 4; i++) box(lid, 4.6 - i * 0.8, 0.32, 0.06, [C.amber, C.sky, C.mint, C.coral][i], -0.4 - i * 0.4, 3.3 - i * 0.7, 0.19)
  lan.add(lid)
  const phone = new THREE.Group()
  phone.position.set(5.2, 0.1, 0)
  phone.rotation.set(-0.16, -0.35, 0)
  box(phone, 2.7, 5.4, 0.35, C.white, 0, 2.7, 0)
  box(phone, 2.4, 4.9, 0.06, C.navy, 0, 2.7, 0.18)
  const fill = box(phone, 1.9, 1, 0.06, C.mint, 0, 0, 0.23)
  lan.add(phone)
  const flying = Array.from({ length: 9 }, () => box(lan, 0.6, 0.6, 0.6, C.amber))

  // Stop 4: a book giving off flashcards.
  const shelf = at(120, -2)
  box(shelf, 9.4, 0.3, 6.6, C.coral, 0, 0.15, 0)
  for (const s of [-1, 1]) {
    const page = box(shelf, 4.5, 0.7, 6.2, C.white, s * 2.28, 0.75, 0)
    page.rotation.z = s * 0.09
    for (let i = 0; i < 6; i++) {
      const line = box(shelf, i === 5 ? 1.8 : 3.3, 0.04, 0.2, C.pale, s * 2.3 - (i === 5 ? 0.75 : 0), 1.13, -2.1 + i * 0.8)
      line.rotation.z = s * 0.09
      line.castShadow = false
    }
  }
  const cards = [C.amber, C.mint, C.white, C.sky, C.coral].map((c) => box(shelf, 2, 2.7, 0.12, c))

  // Stop 5: every skill is a crate on the rack.
  const rack = at(152, -2.6)
  const CW = 4.9
  const CH = 2
  for (let i = 0; i <= 5; i++) box(rack, 0.22, 12.2, 2.6, C.white, (i - 2.5) * (CW + 0.3), 6.1, -0.2)
  for (let i = 0; i < 5; i++) box(rack, 5 * (CW + 0.3), 0.2, 2.6, C.white, 0, 0.5 + i * 2.4, -0.2)
  const crates = allSkills.map(({ name, group }, i) => {
    const color = GROUP[groups.indexOf(group)]
    const label = paint(512, 208, (g) => {
      g.fillStyle = color
      g.fillRect(0, 0, 512, 208)
      g.fillStyle = C.navy
      let size = 66
      do g.font = `700 ${size--}px "Gabarito Variable", sans-serif`
      while (g.measureText(name).width > 440)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(name, 256, 110)
    })
    const side = mat(color)
    const front = new THREE.MeshLambertMaterial({ map: label })
    const m = add(rack, new THREE.BoxGeometry(CW - 0.3, CH, 2.2), [side, side, side, side, front, side], ((i % 5) - 2) * (CW + 0.3), 1.62 + (4 - Math.floor(i / 5)) * 2.4, 0)
    m.userData.crate = true
    clickable.push(m)
    return m
  })

  // Stop 6: the van.
  const van = at(190, 3.4)
  box(van, 10, 5.6, 5.2, C.white, 0, 4, 0)
  box(van, 0.1, 4.6, 4.4, C.navy, -5, 3.7, 0)
  box(van, 10.05, 0.7, 5.25, C.amber, 0, 2.6, 0)
  box(van, 3.6, 4, 5, C.coral, 7, 3.2, 0)
  box(van, 0.1, 1.6, 4.2, C.navy, 8.8, 4, 0)
  box(van, 1.8, 1.5, 5.05, C.navy, 7.4, 4, 0)
  box(van, 14.4, 0.6, 4.6, C.navy, 1.8, 1, 0)
  const wheels = [-3, 6.6].flatMap((x) =>
    [-2.2, 2.2].map((z) => {
      const w = add(van, new THREE.CylinderGeometry(1.05, 1.05, 0.8, 28), mat('#06103f'), x, 1.05, z)
      w.rotation.x = Math.PI / 2
      add(w, new THREE.CylinderGeometry(0.42, 0.42, 0.84, 16), mat(C.white))
      return w
    }),
  )
  const hello = paint(1024, 400, (g) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 1024, 400)
    g.fillStyle = C.navy
    g.font = '800 190px "Gabarito Variable", sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('Say hello', 512, 210)
  })
  add(van, new THREE.PlaneGeometry(8.4, 3.28), new THREE.MeshLambertMaterial({ map: hello }), 0, 4.85, 2.64).castShadow = false

  // Where are we? Hold at a stop while its section covers the middle of the screen, travel in the gaps.
  const where = () => {
    const mid = innerHeight / 2
    const rects = sections.map((s) => s.getBoundingClientRect())
    for (let i = 0; i < rects.length; i++) {
      if (mid < rects[i].top) {
        if (!i) return { f: 0, p: 0 }
        const a = rects[i - 1].bottom
        const u = (mid - a) / (rects[i].top - a)
        return { f: i - 1 + u * u * (3 - 2 * u), p: 1 }
      }
      if (mid <= rects[i].bottom) return { f: i, p: (mid - rects[i].top) / rects[i].height }
    }
    return { f: rects.length - 1, p: 1 }
  }

  const pointer = new THREE.Vector2(9, 9)
  const ray = new THREE.Raycaster()
  let hovered: THREE.Object3D | null = null
  const findHover = () => {
    ray.setFromCamera(pointer, camera)
    let o: THREE.Object3D | null = ray.intersectObjects(clickable, true)[0]?.object ?? null
    while (o && !o.userData.actor && !o.userData.crate) o = o.parent
    if (o !== hovered && o?.userData.actor) kick(o.userData.actor, 7)
    hovered = o
  }
  const kick = (a: Actor, v: number) => {
    if (a.delay > 0 || a.y > 0.4) return
    a.vy = v
    a.spin = (Math.random() < 0.5 ? -1 : 1) * 0.5
  }
  const onMove = (e: PointerEvent) => {
    if (e.target instanceof Element && e.target.closest('.label, .bar')) return void pointer.set(9, 9)
    pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
  }
  const onDown = (e: PointerEvent) => {
    onMove(e)
    findHover()
    if (hovered?.userData.actor) kick(hovered.userData.actor, 13)
  }
  if (!reduced) {
    addEventListener('pointermove', onMove)
    addEventListener('pointerdown', onDown)
  }

  let W = 0
  let H = 0
  const size = () => {
    W = host.clientWidth
    H = host.clientHeight
    renderer.setSize(W, H)
    camera.aspect = W / H
  }
  const ro = new ResizeObserver(size)
  ro.observe(host)
  size()

  const lerp = THREE.MathUtils.lerp
  let cam = where().f
  let printed = 0
  let time = 0
  let last = performance.now()
  let raf = 0
  const look = new THREE.Vector3()
  const away = new THREE.Vector3()

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (document.hidden) return void (last = now)
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05)
    last = now
    if (!reduced) time += dt
    const { f, p } = where()
    cam += (f - cam) * (reduced ? 1 : 1 - Math.exp(-dt * 7))
    if (Math.abs(cam - f) < 0.0005) cam = f

    const i = Math.min(Math.floor(cam), STOPS.length - 2)
    const u = cam - i
    const a = STOPS[i]
    const b = STOPS[i + 1]
    const wide = W > 860
    const mix = (k: 'x' | 'y' | 'w' | 'h' | 'side' | 'turn' | 'tilt') => lerp(a[k], b[k], u)
    const side = wide ? mix('side') : 0
    const roomW = wide ? lerp(0.88, 0.54, Math.abs(side)) : 0.92
    const roomH = wide ? 0.72 : 0.44
    const half = Math.max(mix('h') / 2 / roomH, mix('w') / 2 / roomW / camera.aspect)
    const dist = half / Math.tan((camera.fov * Math.PI) / 360) + Math.sin(u * Math.PI) * 10
    look.set(mix('x'), mix('y'), -1.5)
    away.set(mix('turn'), mix('tilt'), 1).normalize().multiplyScalar(dist)
    camera.position.copy(look).add(away)
    camera.lookAt(look)
    // Slide the picture sideways (or up, on phones) to leave room for the label.
    camera.setViewOffset(W, H, -side * W * 0.22, wide ? 0 : H * 0.17, W, H)
    camera.updateProjectionMatrix()
    sun.position.set(look.x - 14, 27, 26)
    sun.target.position.set(look.x, 0, -2)

    for (const { t, per } of belts) t.offset.x = -((time * 2.4) / per) % 1
    hero.position.x = lerp(i === 0 ? 11 : a.x, b.x, u)
    hero.position.y = i === 5 ? Math.sin(Math.min(1, Math.max(0, (u - 0.7) / 0.3)) * Math.PI * 0.5) * 1.1 : 0

    for (const l of actors) {
      if (l.delay > 0) {
        l.delay -= dt
      } else if (l.y > 0 || l.vy) {
        l.vy -= 42 * dt
        l.y += l.vy * dt
        if (l.y <= 0) {
          l.y = 0
          l.vy = Math.abs(l.vy) > 3 ? -l.vy * 0.32 : 0
          l.spin *= 0.3
        }
      }
      l.mesh.position.y = l.home.y + l.y
      l.mesh.rotation.z = Math.min(l.y * 0.18, 1) * l.spin
    }

    if (Math.abs(cam - 1) < 1) flow(time)
    gears.forEach((g, n) => (g.rotation.y = time * (n % 2 ? -1.6 : 1.6)))

    const goal = f < 2 ? 0.12 : f > 2 ? 1 : 0.25 + 0.75 * Math.min(1, p * 1.25)
    printed += (goal - printed) * (reduced ? 1 : 1 - Math.exp(-dt * 3))
    // Grow the sheet out of the slot, showing only the part printed so far.
    paper.scale.y = Math.max(printed, 0.001)
    paper.position.y = 3.28 + (printed * PAPER) / 2
    receipt.repeat.y = printed
    receipt.offset.y = 1 - printed

    flying.forEach((m, n) => {
      const t = (n / flying.length + time * 0.22) % 1
      m.position.set(lerp(-3, 5, t), 2.4 + Math.sin(t * Math.PI) * 3.6, lerp(-1.6, 0.3, t))
      m.rotation.set(t * 5, t * 4, 0)
      m.scale.setScalar(Math.min(1, t * 8, (1 - t) * 8))
    })
    const got = reduced ? 1 : (time * 0.12) % 1
    fill.scale.y = 0.05 + got * 4.3
    fill.position.y = 0.5 + (got * 4.3) / 2

    cards.forEach((m, n) => {
      const t = time * 0.35 + n * 1.257
      m.position.set(Math.sin(t) * 3.6, 4.6 + Math.sin(t * 1.7 + n) * 0.7, Math.cos(t) * 1.7)
      m.rotation.y = Math.sin(t * 0.9 + n) * 0.9
    })

    if (!reduced && now % 60 < 20) findHover()
    crates.forEach((m) => (m.position.z += ((m === hovered ? 1.7 : 0) - m.position.z) * (1 - Math.exp(-dt * 10))))

    if (cam > 5) {
      van.position.y = Math.sin(time * 22) * 0.025
      wheels.forEach((w) => (w.position.y = 1.05 - van.position.y))
    }
    renderer.render(scene, camera)
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    removeEventListener('pointermove', onMove)
    removeEventListener('pointerdown', onDown)
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      o.geometry.dispose()
      for (const m of [o.material].flat()) m.dispose()
    })
    textures.forEach((t) => t.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
    renderer.domElement.remove()
  }
}
