import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import '@fontsource-variable/inter/index.css'
import './mac.css'
import { apps } from './apps'
import { Boot, Lock } from './Boot'
import Glass from './glass'
import Icon from './Icon'
import { accents, Ctx, room, type AppId, type OS, type Settings, type Win } from './os'
import { Control, Dock, MenuBar, Search, Widgets } from './Shell'
import Wallpaper from './Wallpaper'
import Window from './Window'

type Phase = 'boot' | 'lock' | 'sleep' | 'desktop'
const KEY = 'desktop-settings'

function saved(): Settings {
  const fresh: Settings = { dark: matchMedia('(prefers-color-scheme: dark)').matches, accent: accents.Blue, wallpaper: 0, glass: 'clear', magnify: true, dock: 54, bright: 100 }
  try {
    return { ...fresh, ...JSON.parse(localStorage.getItem(KEY) ?? '{}'), bright: 100 }
  } catch {
    return fresh
  }
}

/** Files on the desktop. */
const files: { name: string; icon: AppId; app: AppId; arg?: string }[] = [
  { name: 'Resume.pdf', icon: 'preview', app: 'preview' },
  { name: 'Work', icon: 'finder', app: 'finder', arg: 'Work' },
  { name: 'Projects', icon: 'finder', app: 'finder', arg: 'Projects' },
]

export default function Mac({ picker }: { picker: ReactNode }) {
  const [phase, setPhase] = useState<Phase>('boot')
  const [wins, setWins] = useState<Win[]>([])
  const [settings, setSettings] = useState(saved)
  const [small, setSmall] = useState(() => innerWidth < 760)
  const [search, setSearch] = useState(false)
  const [control, setControl] = useState(false)
  const [banner, setBanner] = useState(false)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [picked, setPicked] = useState('')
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
      tile: (app: AppId, side: 'left' | 'right') => innerWidth >= 760 && toggle(app, (r) => ({ ...r, w: r.w / 2 - 3, x: side === 'left' ? r.x : r.x + r.w / 2 + 3 }), true),
    }
  }, [])

  const power = useCallback((p: 'boot' | 'lock' | 'sleep') => {
    setControl(false)
    setSearch(false)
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

  const enter = useCallback(() => {
    setPhase('desktop')
    if (greeted.current) return
    greeted.current = true
    if (innerWidth >= 760) setTimeout(() => act.open('about'), 500)
    setTimeout(() => setBanner(true), 1500)
    setTimeout(() => setBanner(false), 9500)
  }, [act])

  useEffect(() => {
    if (phase !== 'desktop') return
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch((s) => !s)
      }
      if (e.key === 'Escape') setMenu(null)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [phase])

  const booted = useCallback(() => setPhase('lock'), [])
  const shown = wins.filter((w) => !w.min)
  const front = shown.length ? shown.reduce((a, b) => (a.z > b.z ? a : b)).app : null
  const os: OS = { wins, front, settings, set, small, power, ...act }
  const on = phase === 'desktop'

  return (
    <Ctx.Provider value={os}>
      <main className={`mac ${settings.dark ? 'dark' : 'light'} ${settings.glass}`} data-phase={phase} style={{ '--accent': settings.accent, '--dock': `${settings.dock}px` } as CSSProperties}>
        <h1 className="sr">Priyanshu Malviya, software engineer</h1>
        <div className="desk"><Wallpaper index={settings.wallpaper} dark={settings.dark} id="desk" /></div>

        {phase !== 'boot' && (
          <div
            className="desktop"
            inert={!on}
            onPointerDown={(e) => {
              if (!(e.target as Element).closest('.context')) setMenu(null)
              if (!(e.target as Element).closest('.file')) setPicked('')
            }}
            onContextMenu={(e) => {
              if ((e.target as Element).closest('.window, .dock, .menubar, .widget, .control')) return
              e.preventDefault()
              setMenu({ x: Math.min(e.clientX, innerWidth - 230), y: Math.min(e.clientY, innerHeight - 190) })
            }}
          >
            <Widgets time={time} />
            <ul className="desk-files">
              {files.map((f) => (
                <li key={f.name}>
                  <button
                    className={`file${picked === f.name ? ' picked' : ''}`}
                    onClick={(e) => ((e.nativeEvent as PointerEvent).pointerType === 'touch' || e.detail === 0 ? act.open(f.app, f.arg) : setPicked(f.name))}
                    onDoubleClick={() => act.open(f.app, f.arg)}
                  >
                    <Icon id={f.icon} /><span>{f.name}</span>
                  </button>
                </li>
              ))}
            </ul>

            {wins.map((w) => {
              const { View, name, minW, minH, chrome = '' } = apps[w.app]
              return <Window key={w.app} win={w} title={name} minW={minW} minH={minH} chrome={chrome}><View win={w} /></Window>
            })}

            <Dock />
            {control && <Control onClose={() => setControl(false)} />}
            {search && <Search onClose={() => setSearch(false)} />}
            {menu && (
              <div className="context" style={{ left: menu.x, top: menu.y }}>
                <Glass radius={14} bend={24} className="dropdown" role="menu">
                  {([['About Me', () => act.open('about')], ['Open Finder', () => act.open('finder')], ['Change wallpaper', () => act.open('settings', 'Wallpaper')], [settings.dark ? 'Use light mode' : 'Use dark mode', () => set({ dark: !settings.dark })]] as [string, () => void][]).map(([label, go]) => (
                    <button key={label} role="menuitem" onClick={() => { setMenu(null); go() }}>{label}</button>
                  ))}
                </Glass>
              </div>
            )}
            {banner && (
              <div className="banner" role="status">
                <Glass radius={22} bend={36}>
                  <Icon id="mail" />
                  <p><strong>Welcome in</strong>{small ? 'Tap anything in the Dock to open it.' : 'Everything opens and drags. Press ⌘K or Ctrl K to search.'}</p>
                  <button aria-label="Dismiss" onClick={() => setBanner(false)}><svg viewBox="0 0 12 12"><path d="m2 2 8 8m0-8-8 8" /></svg></button>
                </Glass>
              </div>
            )}
          </div>
        )}

        {phase === 'desktop' ? (
          <MenuBar picker={picker} time={time} onSearch={() => setSearch(true)} control={control} onControl={() => setControl((c) => !c)} />
        ) : (
          <div className="menubar bare">{picker}</div>
        )}
        {phase === 'lock' && <Lock time={time} onEnter={enter} />}
        {phase === 'boot' && <Boot onDone={booted} />}
        {phase === 'sleep' && <button className="sleep" autoFocus onClick={() => setPhase('lock')}>Click or press any key to wake</button>}
        <div className="dimmer" style={{ opacity: 1 - settings.bright / 100 }} />
      </main>
    </Ctx.Provider>
  )
}
