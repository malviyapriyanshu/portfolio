import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { allSkills, leetcode, links, social, work } from '../../data'
import { useReducedMotion } from '../../hooks'
import Glass from './glass'
import Icon, { type IconId } from './Icon'
import { Mark } from './Boot'
import Menu, { type Item } from './Menu'
import { apps } from './apps'
import { Battery, Sym, Wifi, type SymName } from './sym'
import { tick, useOS, type AppId } from './os'

const web = (href: string) => () => void window.open(href, '_blank', 'noreferrer')
const full = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})
const clock = (t: Date) => t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Calls `away` on a click outside `inside`, or on Escape. */
function useAway(inside: string, away: () => void, on = true) {
  useEffect(() => {
    if (!on) return
    const down = (e: Event) => !(e.target as Element).closest(inside) && away()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && away()
    addEventListener('pointerdown', down)
    addEventListener('keydown', esc)
    return () => {
      removeEventListener('pointerdown', down)
      removeEventListener('keydown', esc)
    }
  }, [on, inside, away])
}

/** The real battery where the browser shares it, otherwise full. */
function useBattery() {
  const [level, setLevel] = useState(1)
  useEffect(() => {
    let live = true
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number }> }
    nav.getBattery?.().then((b) => live && setLevel(b.level), () => {})
    return () => {
      live = false
    }
  }, [])
  return level
}

/* Menu bar */
export function Status({ children }: { children?: ReactNode }) {
  const { settings } = useOS()
  const level = useBattery()
  return (
    <>
      <span className="stat" title={`Battery ${Math.round(level * 100)}%`}><Battery level={level} /></span>
      <span className="stat"><Wifi on={settings.wifi} /></span>
      {children}
    </>
  )
}

type Panel = 'search' | 'control' | 'notices' | null
export function MenuBar({ picker, time, panel, setPanel, onTips }: { picker: ReactNode; time: Date; panel: Panel; setPanel: (p: Panel) => void; onTips: () => void }) {
  const os = useOS()
  const { settings: s } = os
  const [open, setOpen] = useState<number | null>(null)
  const shut = useMemo(() => () => setOpen(null), [])
  useAway('.menubar', shut, open !== null)
  const app = os.front
  const name = app ? apps[app].name : 'Finder'
  const wide = !os.small
  const move = app && wide ? app : null

  const menus: { label: ReactNode; name: string; items: Item[]; core?: boolean; extra?: boolean }[] = [
    {
      name: 'System', label: <Mark />, core: true,
      items: [
        { label: 'About Me', sym: 'info', act: () => os.open('about') }, null,
        { label: 'System Settings…', sym: 'gear', act: () => os.open('settings') },
        { label: 'Change Wallpaper…', sym: 'image', act: () => os.open('settings', 'Wallpaper') }, null,
        { label: 'Sleep', sym: 'moon', act: () => os.power('sleep') },
        { label: 'Restart…', sym: 'restart', act: () => os.power('boot') }, null,
        { label: 'Lock Screen', sym: 'lock', act: () => os.power('lock') },
      ],
    },
    {
      name: 'App', label: <strong>{name}</strong>,
      items: [
        { label: 'About Me', sym: 'info', act: () => os.open('about') }, null,
        { label: 'Settings…', sym: 'gear', act: () => os.open('settings') }, null,
        { label: `Hide ${name}`, sym: 'min', keys: '⌥H', act: app ? () => os.minimize(app) : undefined },
        { label: `Quit ${name}`, sym: 'close', keys: '⌥Q', act: app ? () => os.close(app) : undefined },
      ],
    },
    {
      name: 'File', label: 'File', extra: true,
      items: [
        { label: 'New Finder Window', sym: 'folder', keys: '⌥N', act: () => os.open('finder') },
        { label: 'New Message', sym: 'mail', act: () => os.open('mail') }, null,
        { label: 'Open Resume', sym: 'doc', act: () => os.open('preview') },
        { label: 'Download Resume', sym: 'drop', act: web(links.resume) }, null,
        { label: 'Close Window', sym: 'close', keys: '⌥W', act: app ? () => os.close(app) : undefined },
      ],
    },
    {
      name: 'Edit', label: 'Edit', extra: true,
      items: [
        { label: 'Undo' }, { label: 'Redo' }, null,
        { label: 'Copy Email Address', sym: 'copy', act: () => void navigator.clipboard?.writeText(links.email).catch(() => os.open('mail')) }, null,
        { label: 'Find…', sym: 'search', keys: '⌘K', act: () => setPanel('search') },
      ],
    },
    {
      name: 'View', label: 'View', extra: true,
      items: [
        { label: 'Light', on: !s.dark, act: () => os.set({ dark: false }) }, { label: 'Dark', on: s.dark, act: () => os.set({ dark: true }) }, null,
        { label: 'Clear Icons', on: s.icons === 'clear', act: () => os.set({ icons: s.icons === 'clear' ? 'default' : 'clear' }) },
        { label: 'Dock Magnification', on: s.magnify, act: () => os.set({ magnify: !s.magnify }) }, null,
        { label: 'Enter Full Screen', sym: 'full', act: document.fullscreenEnabled ? full : undefined },
      ],
    },
    {
      name: 'Go', label: 'Go',
      items: [
        { label: 'Work', sym: 'work', act: () => os.open('notes') }, { label: 'Projects', sym: 'folder', act: () => os.open('finder', 'Projects') },
        { label: 'Skills', sym: 'star', act: () => os.open('skills') }, { label: 'Resume', sym: 'doc', act: () => os.open('preview') }, { label: 'Contact', sym: 'mail', act: () => os.open('mail') }, null,
        ...social.filter((x) => x.name !== 'Resume').map((x): Item => ({ label: x.name, sym: 'open', act: web(x.href) })),
      ],
    },
    {
      name: 'Window', label: 'Window',
      items: [
        { label: 'Minimise', sym: 'min', keys: '⌥M', act: app ? () => os.minimize(app) : undefined },
        { label: 'Zoom', sym: 'full', keys: '⌥F', act: move ? () => os.zoom(move) : undefined }, null,
        { label: 'Left Half', sym: 'half', keys: '⌥←', act: move ? () => os.tile(move, 'left') : undefined },
        { label: 'Right Half', sym: 'half', keys: '⌥→', act: move ? () => os.tile(move, 'right') : undefined },
        ...(os.wins.length ? [null] : []),
        ...os.wins.map((w): Item => ({ label: apps[w.app].name, on: w.app === app, act: () => os.focus(w.app) })),
      ],
    },
    { name: 'Help', label: 'Help', extra: true, items: [{ label: 'Search', sym: 'search', keys: '⌘K', act: () => setPanel('search') }, { label: 'Show Tips', sym: 'info', act: onTips }, null, { label: 'Ask Priyanshu', sym: 'mail', act: () => os.open('mail') }] },
  ]
  const flip = (p: Panel) => setPanel(panel === p ? null : p)
  return (
    <header className="menubar">
      {picker}
      <nav aria-label="Menu bar">
        {menus.map((m, i) => (
          <div key={m.name} className={`menu${m.core ? ' core' : ''}${m.extra ? ' extra' : ''}`}>
            <button
              aria-label={m.name === 'App' ? undefined : m.name}
              aria-haspopup="menu"
              aria-expanded={open === i}
              onClick={() => setOpen(open === i ? null : i)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && open !== null && setOpen(i)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowDown') return
                e.preventDefault()
                const box = e.currentTarget.parentElement!
                setOpen(i)
                requestAnimationFrame(() => box.querySelector<HTMLElement>('[role=menuitem]:not(:disabled)')?.focus())
              }}
            >{m.label}</button>
            {open === i && <Menu items={m.items} onDone={shut} />}
          </div>
        ))}
      </nav>
      <div className="extras">
        <Status>
          <button aria-label="Search" onClick={() => flip('search')}><Sym n="search" /></button>
          <button aria-label="Control Center" aria-expanded={panel === 'control'} data-panel onClick={() => flip('control')}><Sym n="control" /></button>
          <button className="clock-btn" aria-label={`Notification Center, ${clock(time)}`} aria-expanded={panel === 'notices'} data-panel onClick={() => flip('notices')}>
            {time.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}<span>{clock(time)}</span>
          </button>
        </Status>
      </div>
    </header>
  )
}

/* Dock */
const docked: AppId[] = ['finder', 'about', 'notes', 'skills', 'packetdrop', 'chapter', 'browser', 'mail', 'preview', 'terminal', 'settings']

export function Dock({ onApps }: { onApps: () => void }) {
  const os = useOS()
  const row = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [hop, setHop] = useState<AppId | null>(null)
  const [menu, setMenu] = useState<{ app: AppId; x: number } | null>(null)
  const base = os.small ? 46 : os.settings.dock
  const swell = os.settings.magnify && !os.small && !reduced
  const shut = useMemo(() => () => setMenu(null), [])
  useAway('.dock-menu', shut, !!menu)

  const size = (x: number | null) => {
    const items = [...row.current!.querySelectorAll<HTMLElement>('button')]
    // Measure against resting positions, so icons don't chase the pointer.
    const gap = 4
    const left = innerWidth / 2 - (items.length * (base + gap)) / 2
    items.forEach((el, i) => {
      const d = x === null ? 999 : Math.abs(x - (left + (i + 0.5) * (base + gap)))
      const k = d < base * 2.6 ? Math.cos((d / (base * 2.6)) * (Math.PI / 2)) ** 2 : 0
      el.style.setProperty('--s', `${base * (1 + k * 0.75)}px`)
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
  const tile = (app: AppId) => (
    <button
      key={app}
      data-dock={app}
      className={`${hop === app ? 'hop' : ''}${app === 'trash' ? ' apart' : ''}`}
      aria-label={apps[app].name}
      onClick={() => click(app)}
      onContextMenu={(e) => {
        e.preventDefault()
        const r = e.currentTarget.getBoundingClientRect()
        setMenu({ app, x: r.left + r.width / 2 })
      }}
    >
      <span className="tip">{apps[app].name}</span>
      <Icon id={app} />
      {os.wins.some((w) => w.app === app) && <i className="dot" />}
    </button>
  )
  const running = menu && os.wins.find((w) => w.app === menu.app)
  return (
    <nav className="dock" aria-label="Dock" onPointerMove={(e) => swell && e.pointerType === 'mouse' && size(e.clientX)} onPointerLeave={() => size(null)}>
      <Glass radius={os.small ? 24 : base * 0.5} bend={64} className="dock-glass">
        <div ref={row} className="dock-row">
          {tile('finder')}
          <button aria-label="Apps" onClick={onApps}><span className="tip">Apps</span><Icon id="apps" /></button>
          {docked.slice(1).map(tile)}
          {tile('trash')}
        </div>
      </Glass>
      {menu && (
        <div className="dock-menu" style={{ left: Math.min(Math.max(menu.x, 110), innerWidth - 110) }}>
          <Menu onDone={shut} items={running
            ? [{ label: apps[menu.app].name, on: true, act: () => os.focus(menu.app) }, null, { label: running.min ? 'Show' : 'Hide', act: () => (running.min ? os.focus(menu.app) : os.minimize(menu.app)) }, { label: 'Quit', act: () => os.close(menu.app) }]
            : [{ label: 'Open', act: () => os.open(menu.app) }]}
          />
        </div>
      )}
    </nav>
  )
}

/* Search, and the Apps view inside it */
type Kind = 'Apps' | 'Work' | 'Skills' | 'Links'
type Hit = { name: string; note: string; kind: Kind; icon: IconId; go: () => void }
const kinds: [Kind, SymName][] = [['Apps', 'apps'], ['Work', 'work'], ['Skills', 'star'], ['Links', 'globe']]

export function Search({ start, onClose }: { start: Kind | null; onClose: () => void }) {
  const os = useOS()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState(start)
  const [at, setAt] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const all = useMemo<Hit[]>(
    () => [
      ...(Object.keys(apps) as AppId[]).filter((a) => a !== 'trash').map((a): Hit => ({ name: apps[a].name, note: 'Application', kind: 'Apps', icon: a, go: () => os.open(a) })),
      ...work.map((w): Hit => ({ name: w.title, note: w.figure, kind: 'Work', icon: 'notes', go: () => os.open('notes', w.title) })),
      ...allSkills.map((s): Hit => ({ name: s.name, note: s.group, kind: 'Skills', icon: 'skills', go: () => os.open('skills', s.name) })),
      ...social.map((s): Hit => ({ name: s.name, note: 'Opens in a new tab', kind: 'Links', icon: s.name === 'Resume' ? 'pdf' : 'browser', go: web(s.href) })),
    ],
    [os.open],
  )
  const words = q.trim().toLowerCase()
  const hits = words || kind
    ? all.filter((h) => (!kind || h.kind === kind) && `${h.name} ${h.note}`.toLowerCase().includes(words)).sort((a, b) => (words ? +b.name.toLowerCase().startsWith(words) - +a.name.toLowerCase().startsWith(words) : 0)).slice(0, kind ? 30 : 7)
    : []
  const grid = kind === 'Apps'
  const run = (h?: Hit) => {
    if (!h) return
    onClose()
    h.go()
  }
  useEffect(() => void list.current?.children[at]?.scrollIntoView({ block: 'nearest' }), [at])
  const step = { ArrowDown: grid ? 5 : 1, ArrowUp: grid ? -5 : -1, ...(grid ? { ArrowRight: 1, ArrowLeft: -1 } : {}) } as Record<string, number>
  return (
    <div className="search-wrap" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`search${hits.length || words ? ' full' : ''}`} role="dialog" aria-label="Search">
        <Glass radius={28} bend={60} className="search-main">
          <div className="search-field">
            <Sym n="search" />
            <input
              ref={input}
              autoFocus
              value={q}
              placeholder={kind ? `Search ${kind}` : 'Search'}
              aria-label="Search apps, work and skills"
              onChange={(e) => { setQ(e.target.value); setAt(0) }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onClose()
                if (e.key === 'Enter') run(hits[at])
                if (e.key === 'Backspace' && !q) setKind(null)
                if (!step[e.key]) return
                e.preventDefault()
                setAt((i) => Math.max(0, Math.min(hits.length - 1, i + step[e.key])))
              }}
            />
          </div>
          {(hits.length > 0 || words) && (
            <ul ref={list} className={grid ? 'app-grid' : ''}>
              {hits.map((h, i) => (
                <li key={h.kind + h.name}><button className={i === at ? 'on' : ''} onPointerMove={() => setAt(i)} onClick={() => run(h)}><Icon id={h.icon} /><span>{h.name}</span><small>{h.note}</small></button></li>
              ))}
              {!hits.length && <li className="none">No results for “{q}”</li>}
            </ul>
          )}
        </Glass>
        <div className="kinds" role="group" aria-label="Show only">
          {kinds.map(([k, n]) => (
            <Glass key={k} radius={28} bend={30}><button aria-pressed={kind === k} aria-label={k} title={k} onClick={() => { setKind(kind === k ? null : k); setAt(0); input.current?.focus() }}><Sym n={n} /></button></Glass>
          ))}
        </div>
      </div>
    </div>
  )
}

/* Control Center */
const Slide = ({ label, sym, min, value, on }: { label: string; sym: SymName; min: number; value: number; on: (v: number) => void }) => (
  <label className="slider"><strong>{label}</strong><span><Sym n={sym} /><input type="range" min={min} max="100" value={value} style={{ '--v': `${((value - min) / (100 - min)) * 100}%` } as CSSProperties} onChange={(e) => on(+e.target.value)} /></span></label>
)
export function Control({ onClose }: { onClose: () => void }) {
  const { settings: s, set, open, power } = useOS()
  const [isFull, setFull] = useState(!!document.fullscreenElement)
  useAway('.control, [data-panel]', onClose)
  useEffect(() => {
    const fs = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', fs)
    return () => document.removeEventListener('fullscreenchange', fs)
  }, [])
  const rounds: [string, SymName, boolean, () => void][] = [
    ['Dark mode', 'half', s.dark, () => set({ dark: !s.dark })],
    ['Tinted glass', 'drops', s.glass === 'tinted', () => set({ glass: s.glass === 'clear' ? 'tinted' : 'clear' })],
    ['Full screen', 'full', isFull, full],
    ['Lock screen', 'lock', false, () => power('lock')],
  ]
  return (
    <div className="control" role="dialog" aria-label="Control Center">
      <Glass radius={30} bend={40} className="tile"><button aria-pressed={s.wifi} onClick={() => set({ wifi: !s.wifi })}><i><Wifi on={s.wifi} /></i><span><strong>Wi-Fi</strong>{s.wifi ? 'Home' : 'Off'}</span></button></Glass>
      <Glass radius={30} bend={40} className="tile"><button aria-pressed="true" onClick={() => { onClose(); open('packetdrop') }}><i><Sym n="drop" /></i><span><strong>PacketDrop</strong>Everyone</span></button></Glass>
      <Glass radius={30} bend={40} className="tile"><button aria-pressed={s.focus} onClick={() => set({ focus: !s.focus })}><i><Sym n="moon" /></i><span><strong>Focus</strong>{s.focus ? 'On' : 'Off'}</span></button></Glass>
      <Glass radius={30} bend={40} className="tile"><button onClick={() => { onClose(); open('settings') }}><i><Sym n="gear" /></i><span><strong>Settings</strong>Open</span></button></Glass>
      <div className="rounds">{rounds.map(([n, sym, on, act]) => <Glass key={n} radius={30} bend={40}><button aria-label={n} title={n} aria-pressed={on} onClick={act}><Sym n={sym} /></button></Glass>)}</div>
      <Glass radius={26} bend={40} className="wide"><Slide label="Display" sym="sun" min={35} value={s.bright} on={(bright) => set({ bright })} /></Glass>
      <Glass radius={26} bend={40} className="wide"><Slide label="Sound" sym="sound" min={0} value={s.volume} on={(volume) => { set({ volume }); tick(volume) }} /></Glass>
    </div>
  )
}

/* Notifications */
export type Notice = { id: number; app: AppId; title: string; text: string; go?: () => void }
export const NoticeCard = ({ notice: n, onClose, onOpen }: { notice: Notice; onClose: () => void; onOpen?: () => void }) => (
  <Glass radius={22} bend={36} className="notice">
    <button className="notice-body" onClick={() => { n.go?.(); onOpen?.() }}><Icon id={n.app} /><span><strong>{n.title}<time>now</time></strong>{n.text}</span></button>
    <button className="notice-x" aria-label="Dismiss" onClick={onClose}><Sym n="close" /></button>
  </Glass>
)
export function Notices({ list, time, onDrop, onClose }: { list: Notice[]; time: Date; onDrop: (id: number) => void; onClose: () => void }) {
  useAway('.notices, [data-panel]', onClose)
  return (
    <aside className="notices" aria-label="Notification Center">
      {list.length ? list.map((n) => <NoticeCard key={n.id} notice={n} onClose={() => onDrop(n.id)} onOpen={onClose} />) : <p>No Notifications</p>}
      <Month time={time} />
    </aside>
  )
}

/* Widgets */
function Month({ time }: { time: Date }) {
  const y = time.getFullYear()
  const m = time.getMonth()
  const lead = (new Date(y, m, 1).getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  return (
    <Glass radius={24} bend={36} className="widget month">
      <strong>{time.toLocaleDateString('en-GB', { month: 'long' })}</strong>
      <div aria-hidden="true">
        {[...'MTWTFSS'].map((d, i) => <b key={i}>{d}</b>)}
        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
        {Array.from({ length: days }, (_, i) => <span key={i} className={i + 1 === time.getDate() ? 'now' : ''}>{i + 1}</span>)}
      </div>
    </Glass>
  )
}
export function Widgets({ time }: { time: Date }) {
  const { open } = useOS()
  const turn = (d: number) => `rotate(${d} 50 50)`
  return (
    <div className="widgets">
      <Glass radius={24} bend={36} className="widget clock" role="img" aria-label={`The time is ${clock(time)}`}>
        <svg viewBox="0 0 100 100">
          <circle className="face" cx="50" cy="50" r="42" />
          {Array.from({ length: 12 }, (_, i) => <text key={i} x={50 + Math.sin((i * Math.PI) / 6) * 34} y={50 - Math.cos((i * Math.PI) / 6) * 34 + 3.4}>{i || 12}</text>)}
          <path className="hand" d="M50 50V30" transform={turn((time.getHours() % 12) * 30 + time.getMinutes() / 2)} />
          <path className="hand thin" d="M50 50V17" transform={turn(time.getMinutes() * 6)} />
          <path className="sec" d="M50 58V14" transform={turn(time.getSeconds() * 6)} />
          <circle className="pin" cx="50" cy="50" r="2.4" />
        </svg>
      </Glass>
      <Month time={time} />
      <Glass radius={24} bend={36} className="widget leet">
        <a href={links.leetcode} target="_blank" rel="noreferrer"><span>LeetCode</span><strong>{leetcode.solved}</strong><span>{leetcode.medium} medium<br />{leetcode.hard} hard</span></a>
      </Glass>
      <Glass radius={24} bend={36} className="widget job">
        <button onClick={() => open('notes')}><span>Now at</span><strong>Tata Consultancy Services</strong><span>Since July 2024</span></button>
      </Glass>
    </div>
  )
}
