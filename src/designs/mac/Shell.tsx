import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { allSkills, leetcode, links, social, work } from '../../data'
import { useReducedMotion } from '../../hooks'
import Glass from './glass'
import Icon from './Icon'
import { Mark } from './Boot'
import { apps } from './apps'
import { useOS, type AppId } from './os'
import { wallpapers } from './Wallpaper'

/* Menu bar */
type Entry = [label: string, act: () => void, keys?: string] | null

export function MenuBar({ picker, time, onSearch, onControl, control }: { picker: ReactNode; time: Date; onSearch: () => void; onControl: () => void; control: boolean }) {
  const os = useOS()
  const [open, setOpen] = useState<number | null>(null)
  const bar = useRef<HTMLElement>(null)
  const app = os.front
  useEffect(() => {
    if (open === null) return
    const away = (e: Event) => !bar.current!.contains(e.target as Node) && setOpen(null)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    addEventListener('pointerdown', away)
    addEventListener('keydown', esc)
    return () => {
      removeEventListener('pointerdown', away)
      removeEventListener('keydown', esc)
    }
  }, [open])

  const menus: { label: ReactNode; name: string; items: Entry[]; core?: boolean }[] = [
    {
      name: 'System', label: <Mark />, core: true,
      items: [['About Me', () => os.open('about')], null, ['Settings', () => os.open('settings')], ['Change wallpaper', () => os.open('settings', 'Wallpaper')], null, ['Sleep', () => os.power('sleep')], ['Restart', () => os.power('boot')], ['Lock screen', () => os.power('lock')]],
    },
    {
      name: 'App', label: <strong>{app ? apps[app].name : 'Finder'}</strong>,
      items: app ? [[`Minimize ${apps[app].name}`, () => os.minimize(app)], [`Close ${apps[app].name}`, () => os.close(app)]] : [['New Finder window', () => os.open('finder')]],
    },
    {
      name: 'Go', label: 'Go',
      items: [['Work', () => os.open('notes')], ['Projects', () => os.open('finder', 'Projects')], ['Skills', () => os.open('skills')], ['Resume', () => os.open('preview')], ['Contact', () => os.open('mail')], null, ...social.slice(0, 3).map((s): Entry => [s.name, () => void window.open(s.href, '_blank', 'noreferrer')])],
    },
    {
      name: 'Window', label: 'Window',
      items: app ? [['Zoom', () => os.zoom(app)], ['Tile left', () => os.tile(app, 'left')], ['Tile right', () => os.tile(app, 'right')], null, ...os.wins.map((w): Entry => [apps[w.app].name, () => os.focus(w.app)])] : [['No open windows', () => {}]],
    },
  ]
  return (
    <header ref={bar} className="menubar">
      {picker}
      <nav aria-label="Menu bar">
        {menus.map((m, i) => (
          <div key={m.name} className={m.core ? 'menu core' : 'menu'}>
            <button aria-label={m.name === 'App' ? undefined : m.name} aria-haspopup="menu" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} onPointerEnter={(e) => e.pointerType === 'mouse' && open !== null && setOpen(i)}>{m.label}</button>
            {open === i && (
              <Glass radius={14} bend={24} className="dropdown" role="menu">
                {m.items.map((it, k) => it ? <button key={k} role="menuitem" onClick={() => { setOpen(null); it[1]() }}>{it[0]}</button> : <hr key={k} />)}
              </Glass>
            )}
          </div>
        ))}
      </nav>
      <div className="extras">
        <button aria-label="Search" onClick={onSearch}><svg viewBox="0 0 20 20"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4.5 4.5" /></svg></button>
        <button aria-label="Control Center" aria-expanded={control} data-control onClick={onControl}><svg viewBox="0 0 20 20"><rect x="2.5" y="3.5" width="15" height="5.5" rx="2.75" /><rect x="2.5" y="11.5" width="15" height="5.5" rx="2.75" /><circle cx="14.5" cy="6.25" r="1.2" /><circle cx="5.5" cy="14.25" r="1.2" /></svg></button>
        <time>{time.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}<span>{time.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span></time>
      </div>
    </header>
  )
}

/* Dock */
const docked: AppId[] = ['finder', 'about', 'notes', 'skills', 'packetdrop', 'chapter', 'browser', 'terminal', 'mail', 'preview', 'settings']

export function Dock() {
  const os = useOS()
  const row = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [hop, setHop] = useState<AppId | null>(null)
  const base = os.small ? 46 : os.settings.dock
  const swell = os.settings.magnify && !os.small && !reduced

  const size = (x: number | null) => {
    const items = [...row.current!.querySelectorAll<HTMLElement>('[data-dock]')]
    // Measure against resting positions, so icons don't chase the pointer.
    const gap = 6
    const total = items.length * (base + gap)
    const left = innerWidth / 2 - total / 2
    items.forEach((el, i) => {
      const d = x === null ? 999 : Math.abs(x - (left + (i + 0.5) * (base + gap)))
      const k = d < base * 2.6 ? Math.cos((d / (base * 2.6)) * (Math.PI / 2)) ** 2 : 0
      el.style.setProperty('--s', `${base * (1 + k * 0.72)}px`)
    })
  }
  useEffect(() => size(null), [base, os.small])

  const click = (app: AppId) => {
    const win = os.wins.find((w) => w.app === app)
    if (win && !win.min && os.front === app) return os.minimize(app)
    if (!win && !reduced) {
      setHop(app)
      setTimeout(() => setHop(null), 620)
    }
    os.open(app)
  }
  return (
    <nav className="dock" aria-label="Dock" onPointerMove={(e) => swell && e.pointerType === 'mouse' && size(e.clientX)} onPointerLeave={() => size(null)}>
      <Glass radius={os.small ? 24 : base * 0.46} bend={64} className="dock-glass">
        <div ref={row} className="dock-row">
          {[...docked, 'trash' as const].map((app) => (
            <button key={app} data-dock={app} className={hop === app ? 'hop' : ''} aria-label={apps[app].name} onClick={() => click(app)}>
              <span className="tip">{apps[app].name}</span>
              <Icon id={app} />
              {os.wins.some((w) => w.app === app) && <i className="dot" />}
            </button>
          ))}
        </div>
      </Glass>
    </nav>
  )
}

/* Search */
type Hit = { name: string; kind: string; icon: AppId; go: () => void }
export function Search({ onClose }: { onClose: () => void }) {
  const os = useOS()
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const all = useMemo<Hit[]>(
    () => [
      ...(Object.keys(apps) as AppId[]).map((a) => ({ name: apps[a].name, kind: 'App', icon: a, go: () => os.open(a) })),
      ...work.map((w) => ({ name: `${w.title}: ${w.figure}`, kind: 'Work', icon: 'notes' as const, go: () => os.open('notes', w.title) })),
      ...allSkills.map((s) => ({ name: s.name, kind: s.group, icon: 'skills' as const, go: () => os.open('skills', s.name) })),
      ...social.map((s) => ({ name: s.name === 'Resume' ? 'Resume in a new tab' : s.name, kind: 'Link', icon: 'browser' as const, go: () => void window.open(s.href, '_blank', 'noreferrer') })),
    ],
    [os.open],
  )
  const words = q.trim().toLowerCase()
  const hits = (words ? all.filter((h) => `${h.name} ${h.kind}`.toLowerCase().includes(words)).sort((a, b) => +b.name.toLowerCase().startsWith(words) - +a.name.toLowerCase().startsWith(words)) : all.slice(0, 7)).slice(0, 7)
  const run = (h?: Hit) => { if (h) { onClose(); h.go() } }
  useEffect(() => void list.current?.children[at]?.scrollIntoView({ block: 'nearest' }), [at])
  return (
    <div className="search-wrap" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <Glass radius={30} bend={60} className="search" role="dialog" aria-label="Search">
        <input
          autoFocus
          value={q}
          placeholder="Search apps, work and skills"
          aria-label="Search apps, work and skills"
          onChange={(e) => { setQ(e.target.value); setAt(0) }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose()
            if (e.key === 'Enter') run(hits[at])
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              setAt((i) => Math.max(0, Math.min(hits.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))))
            }
          }}
        />
        <ul ref={list}>
          {hits.map((h, i) => (
            <li key={h.kind + h.name}><button className={i === at ? 'on' : ''} onPointerEnter={() => setAt(i)} onClick={() => run(h)}><Icon id={h.icon} /><span>{h.name}</span><small>{h.kind}</small></button></li>
          ))}
          {!hits.length && <li className="none">Nothing found for “{q}”.</li>}
        </ul>
      </Glass>
    </div>
  )
}

/* Control Center */
const Tile = ({ on, name, state, act }: { on: boolean; name: string; state: string; act: () => void }) => (
  <button className="tile" aria-pressed={on} onClick={act}><i /><span><strong>{name}</strong>{state}</span></button>
)
export function Control({ onClose }: { onClose: () => void }) {
  const { settings: s, set, open, power } = useOS()
  const box = useRef<HTMLDivElement>(null)
  const [full, setFull] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const away = (e: Event) => !(e.target as Element).closest('.control, [data-control]') && onClose()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const fs = () => setFull(!!document.fullscreenElement)
    addEventListener('pointerdown', away)
    addEventListener('keydown', esc)
    document.addEventListener('fullscreenchange', fs)
    return () => {
      removeEventListener('pointerdown', away)
      removeEventListener('keydown', esc)
      document.removeEventListener('fullscreenchange', fs)
    }
  }, [onClose])
  return (
    <div ref={box} className="control" role="dialog" aria-label="Control Center">
      <Glass radius={26} bend={40} className="control-main">
        <Tile on={s.dark} name="Dark mode" state={s.dark ? 'On' : 'Off'} act={() => set({ dark: !s.dark })} />
        <Tile on={s.glass === 'tinted'} name="Tinted glass" state={s.glass === 'tinted' ? 'On' : 'Off'} act={() => set({ glass: s.glass === 'clear' ? 'tinted' : 'clear' })} />
        <Tile on={s.magnify} name="Dock zoom" state={s.magnify ? 'On' : 'Off'} act={() => set({ magnify: !s.magnify })} />
        {document.fullscreenEnabled && <Tile on={full} name="Full screen" state={full ? 'On' : 'Off'} act={() => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})} />}
        <label className="slider">Brightness<input type="range" min="35" max="100" value={s.bright} style={{ '--v': `${((s.bright - 35) / 65) * 100}%` } as React.CSSProperties} onChange={(e) => set({ bright: +e.target.value })} /></label>
        <div className="row">
          <button className="pill" onClick={() => set({ wallpaper: (s.wallpaper + 1) % wallpapers.length })}>Next wallpaper</button>
          <button className="pill" onClick={() => { onClose(); open('settings') }}>Settings</button>
          <button className="pill" onClick={() => power('lock')}>Lock</button>
        </div>
      </Glass>
    </div>
  )
}

/* Widgets */
export function Widgets({ time }: { time: Date }) {
  const { open } = useOS()
  const y = time.getFullYear()
  const m = time.getMonth()
  const lead = (new Date(y, m, 1).getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  const angle = (time.getHours() % 12) * 30 + time.getMinutes() / 2
  return (
    <div className="widgets">
      <Glass radius={26} bend={36} className="widget clock" role="img" aria-label={`The time is ${time.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}>
        <svg viewBox="0 0 100 100">
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 3 ? 'M50 8v5' : 'M50 8v9'} transform={`rotate(${i * 30} 50 50)`} />)}
          <path className="hand" d="M50 52V28" transform={`rotate(${angle} 50 50)`} />
          <path className="hand thin" d="M50 52V16" transform={`rotate(${time.getMinutes() * 6} 50 50)`} />
          <path className="sec" d="M50 58V13" transform={`rotate(${time.getSeconds() * 6} 50 50)`} />
          <circle cx="50" cy="50" r="3" />
        </svg>
      </Glass>
      <Glass radius={26} bend={36} className="widget month">
        <strong>{time.toLocaleDateString('en-GB', { month: 'long' })}</strong>
        <div aria-hidden="true">
          {[...'MTWTFSS'].map((d, i) => <b key={i}>{d}</b>)}
          {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
          {Array.from({ length: days }, (_, i) => <span key={i} className={i + 1 === time.getDate() ? 'now' : ''}>{i + 1}</span>)}
        </div>
      </Glass>
      <Glass radius={26} bend={36} className="widget leet">
        <a href={links.leetcode} target="_blank" rel="noreferrer">
          <span>LeetCode</span>
          <strong>{leetcode.solved}</strong>
          <span>{leetcode.medium} medium, {leetcode.hard} hard</span>
        </a>
      </Glass>
      <Glass radius={26} bend={36} className="widget job">
        <button onClick={() => open('notes')}>
          <span>Now at</span>
          <strong>Tata Consultancy Services</strong>
          <span>Software Engineer, since July 2024</span>
        </button>
      </Glass>
    </div>
  )
}
