import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as PE, type ReactNode } from 'react'
import '@fontsource-variable/inter/index.css'
import './mac.css'
import { apps } from './apps'
import { Boot, Lock } from './Boot'
import Icon, { type IconId } from './Icon'
import Menu from './Menu'
import { accents, Ctx, room, tick, type AppId, type OS, type Settings, type Side, type Win } from './os'
import { Control, Dock, MenuBar, NoticeCard, Notices, Search, Status, Widgets, type Notice } from './Shell'
import Wallpaper from './Wallpaper'
import Window from './Window'

type Phase = 'boot' | 'lock' | 'sleep' | 'desktop'
const KEY = 'desktop-settings-2'

function saved(): Settings {
  const fresh: Settings = { dark: matchMedia('(prefers-color-scheme: dark)').matches, accent: accents.Blue, wallpaper: 0, glass: 'clear', magnify: true, dock: 52, bright: 100, volume: 40, wifi: true, focus: false, icons: 'default' }
  try {
    return { ...fresh, ...JSON.parse(localStorage.getItem(KEY) ?? '{}'), bright: 100, wifi: true }
  } catch {
    return fresh
  }
}

/** Files on the desktop. */
const files: { name: string; icon: IconId; app: AppId; arg?: string }[] = [
  { name: 'Resume.pdf', icon: 'pdf', app: 'preview' },
  { name: 'Work', icon: 'folder', app: 'finder', arg: 'Work' },
  { name: 'Projects', icon: 'folder', app: 'finder', arg: 'Projects' },
]
type Spot = { x: number; y: number }

export default function Mac({ picker }: { picker: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('boot')
  const [wins, setWins] = useState<Win[]>([])
  const [settings, setSettings] = useState(saved)
  const [small, setSmall] = useState(() => innerWidth < 760)
  const [panel, setPanel] = useState<'search' | 'apps' | 'control' | 'notices' | null>(null)
  const [notices, setNotices] = useState<Notice[]>([])
  const [banner, setBanner] = useState<number | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [moved, setMoved] = useState<Record<string, Spot>>({})
  const [lasso, setLasso] = useState<{ from: Spot; to: Spot } | null>(null)
  const [time, setTime] = useState(() => new Date())
  const top = useRef(10)
  const greeted = useRef(false)

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings))
    } catch {
      // Private windows can refuse storage; the settings still apply until reload.
    }
  }, [settings])

  const set = useCallback((s: Partial<Settings>) => setSettings((old) => ({ ...old, ...s })), [])
  const latest = useRef(settings)
  latest.current = settings

  const act = useMemo(() => {
    const edit = (app: AppId, f: (w: Win) => Win) => setWins((ws) => ws.map((w) => (w.app === app ? f(w) : w)))
    const fill = () => room(latest.current)
    const toggle = (app: AppId, box: (r: ReturnType<typeof room>) => { x: number; y: number; w: number; h: number }, always = false) =>
      edit(app, (w) => {
        if (w.back && !always) return { ...w, ...w.back, back: null, z: ++top.current }
        const { x, y, w: ww, h } = w
        return { ...w, ...box(fill()), back: w.back ?? { x, y, w: ww, h }, z: ++top.current }
      })
    return {
      open(app: AppId, arg?: string) {
        setWins((ws) => {
          const z = ++top.current
          const old = ws.find((w) => w.app === app)
          if (old) return ws.map((w) => (w === old ? { ...w, z, min: false, arg: arg ?? w.arg, ask: arg === undefined ? w.ask : w.ask + 1 } : w))
          const r = fill()
          const phone = innerWidth < 760
          const w = phone ? r.w : Math.min(apps[app].w, r.w)
          const h = phone ? r.h : Math.min(apps[app].h, r.h)
          const n = (ws.length % 5) - 1
          const x = phone ? r.x : Math.max(r.x, Math.min(r.x + r.w - w, r.x + (r.w - w) / 2 + n * 34))
          const y = phone ? r.y : Math.max(r.y, Math.min(r.y + r.h - h, r.y + (r.h - h) * 0.4 + n * 26))
          return [...ws, { app, x, y, w, h, z, min: false, back: null, arg, ask: 0 }]
        })
      },
      close: (app: AppId) => setWins((ws) => ws.filter((w) => w.app !== app)),
      minimize: (app: AppId) => edit(app, (w) => ({ ...w, min: true })),
      focus: (app: AppId) => edit(app, (w) => ({ ...w, min: false, z: ++top.current })),
      move: (app: AppId, to: Partial<Win>) => edit(app, (w) => ({ ...w, ...to })),
      zoom: (app: AppId) => innerWidth >= 760 && toggle(app, (r) => r),
      tile: (app: AppId, side: Side) =>
        innerWidth >= 760 &&
        toggle(app, (r) => {
          if (side === 'left' || side === 'right') return { ...r, w: r.w / 2 - 3, x: side === 'left' ? r.x : r.x + r.w / 2 + 3 }
          return { ...r, h: r.h / 2 - 3, y: side === 'top' ? r.y : r.y + r.h / 2 + 3 }
        }, true),
    }
  }, [])

  const power = useCallback((p: 'boot' | 'lock' | 'sleep') => {
    setPanel(null)
    setBanner(null)
    if (p === 'boot') {
      setWins([])
      greeted.current = false
    }
    setPhase(p)
  }, [])

  // Keep windows reachable when the browser changes size.
  useEffect(() => {
    const fit = () => {
      const phone = innerWidth < 760
      setSmall(phone)
      const r = room(latest.current)
      setWins((ws) =>
        ws.map((w) => {
          if (phone) return { ...w, ...r, back: null }
          const ww = Math.min(w.w, r.w)
          const h = Math.min(w.h, r.h)
          return { ...w, w: ww, h, x: Math.max(r.x, Math.min(w.x, r.x + r.w - ww)), y: Math.max(r.y, Math.min(w.y, r.y + r.h - h)) }
        }),
      )
    }
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [])

  const tell = useCallback((n: Omit<Notice, 'id'>) => {
    const id = Date.now()
    setNotices((all) => [{ ...n, id }, ...all].slice(0, 4))
    if (latest.current.focus) return
    setBanner(id)
    tick(latest.current.volume, 880)
    setTimeout(() => setBanner((b) => (b === id ? null : b)), 7000)
  }, [])
  const tips = useCallback(
    () => tell({ app: 'finder', title: 'Welcome in', text: innerWidth < 760 ? 'Tap anything in the Dock to open it.' : 'Everything opens, drags and snaps. Press ⌘K or Ctrl K to search.' }),
    [tell],
  )
  const enter = useCallback(() => {
    setPhase('desktop')
    if (greeted.current) return
    greeted.current = true
    if (innerWidth >= 760) setTimeout(() => act.open('about'), 500)
    setTimeout(tips, 1500)
  }, [act, tips])

  const shown = wins.filter((w) => !w.min)
  const front = shown.length ? shown.reduce((a, b) => (a.z > b.z ? a : b)).app : null
  const frontRef = useRef(front)
  frontRef.current = front

  useEffect(() => {
    if (phase !== 'desktop') return
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPanel((p) => (p === 'search' ? null : 'search'))
      }
      if (e.key === 'Escape') setMenu(null)
      // The browser keeps ⌘W and friends for itself, so windows use Option.
      if (!e.altKey || e.metaKey || e.ctrlKey || (e.target as Element).closest?.('input, textarea')) return
      const f = frontRef.current
      const run = {
        KeyN: () => act.open('finder'),
        KeyW: () => f && act.close(f), KeyQ: () => f && act.close(f),
        KeyM: () => f && act.minimize(f), KeyH: () => f && act.minimize(f), KeyF: () => f && act.zoom(f),
        ArrowLeft: () => f && act.tile(f, 'left'), ArrowRight: () => f && act.tile(f, 'right'),
      }[e.code]
      if (!run) return
      e.preventDefault()
      run()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [phase, act])

  /** Follows the pointer until it lifts. */
  const follow = (onMove: (e: PointerEvent) => void, onEnd: () => void) => {
    const end = () => {
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerup', end)
      removeEventListener('pointercancel', end)
      onEnd()
    }
    addEventListener('pointermove', onMove)
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
  }
  const select = (e: PE) => {
    if (e.button || e.pointerType !== 'mouse' || !(e.target as Element).closest('.desk-pad')) return
    const from = { x: e.clientX, y: e.clientY }
    follow(
      (ev) => {
        const to = { x: ev.clientX, y: ev.clientY }
        setLasso({ from, to })
        const [l, r, t, b] = [Math.min(from.x, to.x), Math.max(from.x, to.x), Math.min(from.y, to.y), Math.max(from.y, to.y)]
        setPicked([...document.querySelectorAll<HTMLElement>('.file')].filter((el) => {
          const q = el.getBoundingClientRect()
          return q.left < r && q.right > l && q.top < b && q.bottom > t
        }).map((el) => el.dataset.name!))
      },
      () => setLasso(null),
    )
  }
  const dragFile = (e: PE, name: string) => {
    if (e.button || e.pointerType !== 'mouse') return
    const group = picked.includes(name) ? picked : [name]
    setPicked(group)
    const start = { ...moved }
    follow(
      (ev) => {
        const [dx, dy] = [ev.clientX - e.clientX, ev.clientY - e.clientY]
        if (Math.hypot(dx, dy) > 4) setMoved({ ...start, ...Object.fromEntries(group.map((n) => [n, { x: (start[n]?.x ?? 0) + dx, y: (start[n]?.y ?? 0) + dy }])) })
      },
      () => {},
    )
  }

  const closePanel = useCallback(() => setPanel(null), [])
  const booted = useCallback(() => setPhase('lock'), [])
  const note = notices.find((n) => n.id === banner)
  const os: OS = { wins, front, settings, set, small, power, ...act }
  const on = phase === 'desktop'

  return (
    <Ctx.Provider value={os}>
      <main className={`mac ${settings.dark ? 'dark' : 'light'} ${settings.glass}${front ? ' working' : ''}`} data-phase={phase} style={{ '--accent': settings.accent, '--dock': `${settings.dock}px` } as CSSProperties}>
        <h1 className="sr">Priyanshu Malviya, software engineer</h1>
        <div className="desk"><Wallpaper index={settings.wallpaper} dark={settings.dark} id="desk" /></div>

        {phase !== 'boot' && (
          <div
            className="desktop"
            inert={!on}
            onPointerDown={(e) => {
              if (!(e.target as Element).closest('.context')) setMenu(null)
              if (!(e.target as Element).closest('.file')) setPicked([])
              select(e)
            }}
            onContextMenu={(e) => {
              if ((e.target as Element).closest('.window, .dock, .widget, .control, .notices, .search-wrap')) return
              e.preventDefault()
              setMenu({ x: Math.min(e.clientX, innerWidth - 240), y: Math.min(e.clientY, innerHeight - 230) })
            }}
          >
            <div className="desk-pad" />
            <Widgets time={time} />
            <ul className="desk-files">
              {files.map((f) => (
                <li key={f.name}>
                  <button
                    data-name={f.name}
                    className={`file${picked.includes(f.name) ? ' picked' : ''}`}
                    style={moved[f.name] && { translate: `${moved[f.name].x}px ${moved[f.name].y}px` }}
                    onPointerDown={(e) => dragFile(e, f.name)}
                    onClick={(e) => ((e.nativeEvent as PointerEvent).pointerType === 'touch' || e.detail === 0) && act.open(f.app, f.arg)}
                    onDoubleClick={() => act.open(f.app, f.arg)}
                  >
                    <i><Icon id={f.icon} /></i><span>{f.name}</span>
                  </button>
                </li>
              ))}
            </ul>

            {wins.map((w) => {
              const { View, name, minW, minH, chrome = '' } = apps[w.app]
              return <Window key={w.app} win={w} title={name} minW={minW} minH={minH} chrome={chrome}><View win={w} /></Window>
            })}

            {lasso && <div className="lasso" style={{ left: Math.min(lasso.from.x, lasso.to.x), top: Math.min(lasso.from.y, lasso.to.y), width: Math.abs(lasso.to.x - lasso.from.x), height: Math.abs(lasso.to.y - lasso.from.y) }} />}

            <Dock onApps={() => setPanel((p) => (p === 'apps' ? null : 'apps'))} />
            {panel === 'control' && <Control onClose={closePanel} />}
            {panel === 'notices' && <Notices list={notices} time={time} onDrop={(id) => setNotices((all) => all.filter((n) => n.id !== id))} onClose={closePanel} />}
            {(panel === 'search' || panel === 'apps') && <Search key={panel} start={panel === 'apps' ? 'Apps' : null} onClose={closePanel} />}
            {menu && (
              <div className="context" style={{ left: menu.x, top: menu.y }}>
                <Menu
                  onDone={() => setMenu(null)}
                  items={[
                    { label: 'New Finder Window', sym: 'folder', act: () => act.open('finder') },
                    { label: 'Get Info', sym: 'info', act: () => act.open('about') }, null,
                    { label: 'Change Wallpaper…', sym: 'image', act: () => act.open('settings', 'Wallpaper') },
                    { label: 'Clean Up', sym: 'grid', act: Object.keys(moved).length ? () => setMoved({}) : undefined }, null,
                    { label: 'Dark Mode', on: settings.dark, act: () => set({ dark: !settings.dark }) },
                  ]}
                />
              </div>
            )}
            {note && panel !== 'notices' && panel !== 'control' && <div className="banner" role="status"><NoticeCard notice={note} onClose={() => setBanner(null)} onOpen={() => setBanner(null)} /></div>}
          </div>
        )}

        {phase === 'desktop' ? (
          <MenuBar picker={picker} time={time} panel={panel === 'apps' ? null : panel} setPanel={setPanel} onTips={tips} />
        ) : (
          <div className="menubar bare">{picker}{phase === 'lock' && <div className="extras"><Status /></div>}</div>
        )}
        {phase === 'lock' && <Lock time={time} onEnter={enter} />}
        {phase === 'boot' && <Boot onDone={booted} />}
        {phase === 'sleep' && <button className="sleep" autoFocus onClick={() => setPhase('lock')}>Click or press any key to wake</button>}
        <div className="dimmer" style={{ opacity: 1 - settings.bright / 100 }} />
      </main>
    </Ctx.Provider>
  )
}
