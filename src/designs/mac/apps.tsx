import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react'
import FileDrop from '../../FileDrop'
import { useCopyEmail, useFileCheck } from '../../hooks'
import { allSkills, education, groups, intro, leetcode, links, projects, skills, social, usedIn, work, type Group } from '../../data'
import Icon from './Icon'
import Wallpaper, { wallpapers } from './Wallpaper'
import { Mark } from './Boot'
import { accents, useOS, type AppId, type Win } from './os'

type P = { win: Win }

const Title = ({ children, tools }: { children?: ReactNode; tools?: ReactNode }) => (
  <header className="titlebar"><h2>{children}</h2>{tools && <div className="tools">{tools}</div>}</header>
)
const Out = ({ href, children }: { href: string; children: ReactNode }) => <a className="pill" href={href} target="_blank" rel="noreferrer">{children}</a>

/** Keeps a view in step when the app is reopened with something new to show. */
function useArg<T>(win: Win, first: T, read: (arg: string) => T | undefined) {
  const [value, set] = useState<T>(() => (win.arg !== undefined ? read(win.arg) ?? first : first))
  useEffect(() => {
    if (win.arg === undefined) return
    const next = read(win.arg)
    if (next !== undefined) set(next)
  }, [win.ask])
  return [value, set] as const
}

/* About */
function About() {
  const { open } = useOS()
  const rows: [string, string][] = [
    ['Role', 'Software Engineer, Tata Consultancy Services'],
    ['Chip', 'Java and Spring Boot'],
    ['Graphics', 'React and TypeScript'],
    ['Storage', 'PostgreSQL, SQL Server, Redis'],
    ['LeetCode', `${leetcode.solved} solved, peak rating ${leetcode.rating}`],
    ['Education', `${education.degree}, ${education.school}`],
    ['Location', 'Kolkata, India'],
  ]
  return (
    <div className="about">
      <header className="titlebar" />
      <span className="avatar"><Mark /></span>
      <h2>Priyanshu Malviya</h2>
      <p>{intro}</p>
      <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div className="row">
        <button className="pill main" onClick={() => open('notes')}>See my work</button>
        <button className="pill" onClick={() => open('preview')}>Resume</button>
        <button className="pill" onClick={() => open('mail')}>Email me</button>
      </div>
    </div>
  )
}

/* Finder */
type Item = { name: string; icon: AppId; kind: string; go: () => void }
function Finder({ win }: P) {
  const { open, small } = useOS()
  const [place, setPlace] = useArg(win, 'Projects', (a) => a)
  const [picked, setPicked] = useState('')
  const [list, setList] = useState(false)
  const web = (href: string) => () => void window.open(href, '_blank', 'noreferrer')
  const places: Record<string, Item[]> = {
    Projects: [
      { name: 'PacketDrop', icon: 'packetdrop', kind: 'App, try it here', go: () => open('packetdrop') },
      { name: 'Chapter', icon: 'chapter', kind: 'App, try it here', go: () => open('chapter') },
      { name: 'PacketDrop page', icon: 'browser', kind: 'Web page', go: () => open('browser', 'packetdrop') },
      { name: 'Chapter page', icon: 'browser', kind: 'Web page', go: () => open('browser', 'chapter') },
    ],
    Work: work.map((w) => ({ name: w.title, icon: 'notes' as const, kind: w.figure, go: () => open('notes', w.title) })),
    Documents: [
      { name: 'Priyanshu_Resume.pdf', icon: 'preview', kind: 'PDF document', go: () => open('preview') },
      { name: 'Education', icon: 'notes', kind: 'Note', go: () => open('notes', 'Education') },
    ],
    Applications: (Object.keys(apps) as AppId[]).filter((a) => a !== 'finder').map((a) => ({ name: apps[a].name, icon: a, kind: 'Application', go: () => open(a) })),
    Online: social.map((s) => ({ name: s.name, icon: 'browser' as const, kind: 'Opens in a new tab', go: web(s.href) })),
  }
  const items = places[place] ?? places.Projects
  return (
    <div className="split">
      <aside className="sidebar">
        <h3>Favourites</h3>
        {Object.keys(places).map((p) => (
          <button key={p} aria-current={p === place} onClick={() => { setPlace(p); setPicked('') }}>{p}</button>
        ))}
      </aside>
      <div className="content">
        <Title tools={<div className="segment" role="group" aria-label="View"><button aria-pressed={!list} onClick={() => setList(false)}>Icons</button><button aria-pressed={list} onClick={() => setList(true)}>List</button></div>}>{place}</Title>
        <ul className={list ? 'files list' : 'files'}>
          {items.map((f) => (
            <li key={f.name}>
              <button
                className={picked === f.name ? 'picked' : ''}
                onClick={(e) => ((e.nativeEvent as PointerEvent).pointerType === 'touch' || e.detail === 0 ? f.go() : setPicked(f.name))}
                onDoubleClick={f.go}
              >
                <Icon id={f.icon} /><span>{f.name}</span><small>{f.kind}</small>
              </button>
            </li>
          ))}
        </ul>
        <footer className="status">{items.length} items. {small ? 'Tap' : 'Double-click'} to open.</footer>
      </div>
    </div>
  )
}

/* Notes */
const notes = [
  ...work.map((w) => ({ title: w.title, figure: w.figure, body: w.note, where: 'Tata Consultancy Services, since July 2024' })),
  { title: 'Education', figure: education.cgpa.split(' ')[0], body: `CGPA out of 10. ${education.degree}, ${education.school}, ${education.place}.`, where: education.years },
]
function Notes({ win }: P) {
  const { small } = useOS()
  const [at, setAt] = useArg(win, 0, (a) => { const i = notes.findIndex((n) => n.title === a); return i < 0 ? undefined : i })
  const [find, setFind] = useState('')
  const [reading, setReading] = useState(win.arg !== undefined)
  useEffect(() => { if (win.arg !== undefined) setReading(true) }, [win.ask])
  const shown = notes.map((n, i) => ({ ...n, i })).filter((n) => `${n.title} ${n.figure} ${n.body}`.toLowerCase().includes(find.toLowerCase()))
  const note = notes[at]
  return (
    <div className={`split notes${small ? (reading ? ' reading' : ' listing') : ''}`}>
      <aside className="sidebar wide">
        <input type="search" placeholder="Search notes" aria-label="Search notes" value={find} onChange={(e) => setFind(e.target.value)} />
        {shown.map((n) => (
          <button key={n.title} aria-current={n.i === at} onClick={() => { setAt(n.i); setReading(true) }}><strong>{n.title}</strong><small>{n.figure}</small></button>
        ))}
        {!shown.length && <p className="none">No notes match “{find}”.</p>}
      </aside>
      <div className="content">
        <Title tools={<>{small && <button className="pill" onClick={() => setReading(false)}>All notes</button>}<button className="pill" disabled={at === 0} onClick={() => setAt(at - 1)}>Previous</button><button className="pill" disabled={at === notes.length - 1} onClick={() => setAt(at + 1)}>Next</button></>}>Work notes</Title>
        <article key={at} className="page">
          <p className="dim">{note.where}</p>
          <h3>{note.title}</h3>
          <p className="figure">{note.figure}</p>
          <p>{note.body}</p>
        </article>
      </div>
    </div>
  )
}

/* Skills */
const tint: Record<Group, string> = { Languages: '#ff6b57', Backend: '#1f8bff', Frontend: '#a25bff', Data: '#17a673', 'Tools & AI': '#f08a17' }
const short: Record<string, string> = { Java: 'Jv', TypeScript: 'TS', JavaScript: 'JS', SQL: 'SQL', 'Spring Boot': 'SB', 'Spring Batch': 'Ba', 'Spring Security': 'SS', 'REST APIs': '{ }', WebSockets: 'WS', 'React.js': 'Re', Redux: 'Rx', HTML5: '5', CSS3: '3', PostgreSQL: 'Pg', 'MS SQL Server': 'MS', Redis: 'Rd', 'C#/.NET': 'C#', RAG: 'RAG', LLMs: 'LLM', 'Clean Architecture': 'CA', 'Root Cause Analysis': '?!' }
function Skills({ win }: P) {
  const [find, setFind] = useArg(win, '', (a) => a)
  const [group, setGroup] = useState<Group | 'All'>('All')
  const shown = allSkills.filter((s) => (group === 'All' || s.group === group) && s.name.toLowerCase().includes(find.toLowerCase()))
  return (
    <div className="content skills-app">
      <Title tools={<input type="search" placeholder="Search skills" aria-label="Search skills" value={find} onChange={(e) => setFind(e.target.value)} />}>Skills</Title>
      <div className="chips" role="group" aria-label="Group">
        {(['All', ...groups] as const).map((g) => <button key={g} className="pill" aria-pressed={g === group} onClick={() => setGroup(g)}>{g}</button>)}
      </div>
      <ul className="tiles">
        {shown.map((s) => {
          const where = Object.keys(usedIn).filter((k) => usedIn[k].includes(s.name))
          return (
            <li key={s.name} style={{ '--tint': tint[s.group] } as CSSProperties}>
              <span aria-hidden="true">{short[s.name] ?? s.name.slice(0, 2)}</span>
              <strong>{s.name}</strong>
              <small>{where.length ? `Used in ${where.join(', ')}` : s.group}</small>
            </li>
          )
        })}
      </ul>
      {!shown.length && <p className="none">Nothing called “{find}”. Yet.</p>}
    </div>
  )
}

/* PacketDrop and Chapter, as apps */
function PacketDrop() {
  const file = useFileCheck()
  const s = file.state
  return (
    <div className="content drop-app">
      <Title tools={<Out href={links.packetdrop}>View on GitHub</Out>}>PacketDrop</Title>
      <div className={`radar ${s.step}`} aria-hidden="true"><i /><i /><i /><Icon id="packetdrop" /></div>
      <p className="lede">{projects.packetdrop.lede}</p>
      <FileDrop {...file} />
      <p className="dim">{projects.packetdrop.stack.join(', ')}. {projects.packetdrop.proof}</p>
    </div>
  )
}

const quiz = [
  ['What does Priyanshu do all day?', 'Backend and full-stack engineering at Tata Consultancy Services, since July 2024.'],
  ['How much faster did that batch job get?', '10 to 15 times. In-memory hash resolution, parallel columns, batched writes.'],
  ['How many shipped bug fixes came back?', 'Zero. 50+ production defects resolved, none reopened.'],
  ['What was the degree in?', `${education.degree}, at BIT Sindri. CGPA ${education.cgpa}.`],
]
function Chapter() {
  const [deck, setDeck] = useState(quiz.map((_, i) => i))
  const [open, setOpen] = useState(false)
  const next = (knew: boolean) => { setOpen(false); setDeck(([a, ...rest]) => (knew ? rest : [...rest, a])) }
  return (
    <div className="content chapter-app">
      <Title tools={<Out href={links.chapter}>View on GitHub</Out>}>Chapter</Title>
      <p className="lede">{projects.chapter.lede}</p>
      {deck.length ? (
        <>
          <button key={deck[0]} className={`flash${open ? ' open' : ''}`} onClick={() => setOpen(!open)}>
            <strong>{quiz[deck[0]][0]}</strong>
            {open ? <span>{quiz[deck[0]][1]}</span> : <small>Click for the answer</small>}
          </button>
          <div className="row">
            <button className="pill" disabled={!open} onClick={() => next(false)}>Ask me again</button>
            <button className="pill main" disabled={!open} onClick={() => next(true)}>Got it</button>
            <span className="dim">{deck.length} left</span>
          </div>
        </>
      ) : (
        <div className="flash open"><strong>Deck cleared.</strong><button className="pill main" onClick={() => setDeck(quiz.map((_, i) => i))}>Start over</button></div>
      )}
      <p className="dim">{projects.chapter.body}</p>
    </div>
  )
}

/* Browser */
function Browser({ win }: P) {
  const [tab, setTab] = useArg(win, 'packetdrop' as keyof typeof projects, (a) => (a in projects ? (a as keyof typeof projects) : undefined))
  const { open } = useOS()
  const p = projects[tab]
  return (
    <div className="content browser">
      <header className="titlebar">
        <div className="address">{p.href.replace('https://', '')}</div>
        <div className="tools"><Out href={p.href}>Open for real</Out></div>
      </header>
      <div className="tabs" role="tablist">
        {(Object.keys(projects) as (keyof typeof projects)[]).map((k) => <button key={k} role="tab" aria-selected={k === tab} onClick={() => setTab(k)}>{projects[k].name}</button>)}
      </div>
      <article key={tab} className={`site ${tab}`}>
        <div className="hero"><Icon id={tab} /><h3>{p.name}</h3><p>{p.lede}</p><button className="pill main" onClick={() => open(tab)}>Try the demo</button></div>
        <p>{p.body}</p>
        <p><strong>{p.proof}</strong></p>
        <ul className="chips">{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
      </article>
    </div>
  )
}

/* Terminal */
type Line = { text: string; ask?: boolean }
const hello: Line[] = [{ text: 'Type help to see what this thing can do.' }]
function Terminal() {
  const { open, set, settings } = useOS()
  const [lines, setLines] = useState<Line[]>(hello)
  const [text, setText] = useState('')
  const past = useRef<string[]>([])
  const back = useRef(0)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => void end.current?.scrollIntoView({ block: 'nearest' }), [lines])
  const names = Object.keys(apps) as AppId[]

  const answer = (raw: string): string | null => {
    const [cmd, ...rest] = raw.trim().split(/\s+/)
    const arg = rest.join(' ').toLowerCase()
    switch (cmd.toLowerCase()) {
      case '': return ''
      case 'help': return 'whoami        who this is\nwork          what I have done at TCS\nskills        what I work with\nprojects      things I built\nopen <app>    ' + names.join(', ') + '\ncontact       how to reach me\ntheme         switch light and dark\nneofetch      the short version\nclear         start fresh'
      case 'whoami': return intro
      case 'work': return work.map((w) => `${w.title.padEnd(20)}${w.figure}`).join('\n')
      case 'skills': return groups.map((g) => `${g.padEnd(12)}${skills[g].join(', ')}`).join('\n')
      case 'projects': return Object.values(projects).map((p) => `${p.name}: ${p.lede}\n  ${p.href}`).join('\n')
      case 'contact': return `${links.email}\n${links.linkedin}\n${links.github}`
      case 'ls': return 'PacketDrop  Chapter  Work  Priyanshu_Resume.pdf'
      case 'cat': return arg.includes('resume') ? (open('preview'), 'Opening the resume.') : arg ? `cat: ${arg}: try "work" or "skills" instead` : 'cat: which file?'
      case 'open': {
        const app = names.find((n) => n === arg || apps[n].name.toLowerCase() === arg)
        if (!app) return `open: no app called "${arg}"`
        open(app)
        return `Opening ${apps[app].name}.`
      }
      case 'theme': set({ dark: !settings.dark }); return settings.dark ? 'Lights on.' : 'Lights off.'
      case 'neofetch': return `priyanshu@kolkata\nRole      Software Engineer, TCS\nKernel    Java, Spring Boot\nShell     React, TypeScript\nUptime    since July 2024\nPackages  ${leetcode.solved} (leetcode)`
      case 'sudo': return arg.startsWith('hire') ? (open('mail'), 'Permission granted. Opening Mail.') : 'Nice try. "sudo hire priyanshu" works, though.'
      case 'date': return new Date().toString()
      case 'echo': return rest.join(' ')
      case 'clear': return null
      default: return `command not found: ${cmd}. Try help.`
    }
  }
  const run = () => {
    const out = answer(text)
    if (text.trim()) past.current.push(text)
    back.current = 0
    setLines(out === null ? [] : [...lines, { text, ask: true }, ...(out ? [{ text: out }] : [])])
    setText('')
  }
  return (
    <div className="content term" onClick={() => !getSelection()?.toString() && input.current?.focus()}>
      <Title>priyanshu, zsh</Title>
      <div className="screen">
        <div aria-live="polite">{lines.map((l, i) => <pre key={i}>{l.ask && <b>~ % </b>}{l.text}</pre>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); run() }}>
          <b>~ % </b>
          <input
            ref={input}
            aria-label="Terminal command"
            value={text}
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
              e.preventDefault()
              back.current = Math.min(past.current.length, Math.max(0, back.current + (e.key === 'ArrowUp' ? 1 : -1)))
              setText(back.current ? past.current[past.current.length - back.current] : '')
            }}
          />
        </form>
        <div ref={end} />
      </div>
    </div>
  )
}

/* Mail */
function Mail() {
  const { label, copy } = useCopyEmail()
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const href = `mailto:${links.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  return (
    <div className="content mail-app">
      <Title tools={<><button className="pill" onClick={copy} aria-live="polite">{label}</button><a className="pill main" href={href}>Send</a></>}>New message</Title>
      <label>To<input readOnly value={links.email} /></label>
      <label>Subject<input value={subject} placeholder="Let’s talk" onChange={(e) => setSubject(e.target.value)} /></label>
      <textarea aria-label="Message" value={body} placeholder="Hi Priyanshu," onChange={(e) => setBody(e.target.value)} />
      <footer className="status">Send opens this message in your own mail app.</footer>
    </div>
  )
}

/* Preview */
function Preview() {
  const { small } = useOS()
  return (
    <div className="content preview">
      <Title tools={<Out href={links.resume}>Open in a new tab</Out>}>Priyanshu_Resume.pdf</Title>
      {small ? (
        <div className="paper-stub"><Icon id="preview" /><p>Phones show PDFs better in their own tab.</p><Out href={links.resume}>Open the resume</Out></div>
      ) : (
        <iframe src={`${links.resume}#toolbar=0&navpanes=0&view=FitH`} title="Resume" />
      )}
    </div>
  )
}

/* Settings */
const panes = ['Appearance', 'Wallpaper', 'Desktop & Dock', 'General'] as const
const Pick = <T,>({ label, value, options, on }: { label: string; value: T; options: [string, T][]; on: (v: T) => void }) => (
  <div className="setting"><span>{label}</span><div className="segment" role="group" aria-label={label}>{options.map(([n, v]) => <button key={n} aria-pressed={v === value} onClick={() => on(v)}>{n}</button>)}</div></div>
)
function Settings({ win }: P) {
  const { settings: s, set, power } = useOS()
  const [pane, setPane] = useArg(win, 'Appearance' as (typeof panes)[number], (a) => panes.find((p) => p === a))
  return (
    <div className="split">
      <aside className="sidebar">{panes.map((p) => <button key={p} aria-current={p === pane} onClick={() => setPane(p)}>{p}</button>)}</aside>
      <div className="content">
        <Title>{pane}</Title>
        <div className="panel">
          {pane === 'Appearance' && (
            <>
              <Pick label="Appearance" value={s.dark} options={[['Light', false], ['Dark', true]]} on={(dark) => set({ dark })} />
              <Pick<'clear' | 'tinted'> label="Liquid Glass" value={s.glass} options={[['Clear', 'clear'], ['Tinted', 'tinted']]} on={(glass) => set({ glass })} />
              <div className="setting"><span>Accent colour</span><div className="swatches">{Object.entries(accents).map(([n, c]) => <button key={n} aria-label={n} title={n} aria-pressed={s.accent === c} style={{ background: c }} onClick={() => set({ accent: c })} />)}</div></div>
            </>
          )}
          {pane === 'Wallpaper' && (
            <div className="papers">{wallpapers.map(([n], i) => <button key={n} aria-pressed={i === s.wallpaper} onClick={() => set({ wallpaper: i })}><Wallpaper index={i} dark={s.dark} id={`set${i}`} /><span>{n}</span></button>)}</div>
          )}
          {pane === 'Desktop & Dock' && (
            <>
              <label className="setting"><span>Dock size</span><input type="range" min="40" max="72" value={s.dock} onChange={(e) => set({ dock: +e.target.value })} /></label>
              <Pick label="Magnification" value={s.magnify} options={[['On', true], ['Off', false]]} on={(magnify) => set({ magnify })} />
            </>
          )}
          {pane === 'General' && (
            <>
              <div className="setting"><span>Made with</span><span>React, TypeScript and Vite</span></div>
              <div className="setting"><span>Inspired by</span><span>macOS 26. Not made by or linked to Apple.</span></div>
              <div className="setting"><span>Startup</span><button className="pill" onClick={() => power('boot')}>Restart</button></div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const Trash = () => (
  <div className="content trash"><Title>Trash</Title><Icon id="trash" /><h3>Trash is empty</h3><p className="dim">I shipped 50+ production fixes at TCS. None of them came back.</p></div>
)

type App = { name: string; w: number; h: number; minW: number; minH: number; chrome?: string; View: ComponentType<P> }
export const apps: Record<AppId, App> = {
  finder: { name: 'Finder', w: 760, h: 470, minW: 480, minH: 300, View: Finder },
  about: { name: 'About Me', w: 430, h: 660, minW: 360, minH: 440, chrome: 'plain', View: About },
  notes: { name: 'Work', w: 820, h: 540, minW: 560, minH: 340, View: Notes },
  skills: { name: 'Skills', w: 760, h: 560, minW: 420, minH: 320, View: Skills },
  packetdrop: { name: 'PacketDrop', w: 540, h: 640, minW: 400, minH: 420, View: PacketDrop },
  chapter: { name: 'Chapter', w: 560, h: 560, minW: 400, minH: 400, View: Chapter },
  browser: { name: 'Browser', w: 860, h: 600, minW: 480, minH: 340, View: Browser },
  terminal: { name: 'Terminal', w: 680, h: 420, minW: 380, minH: 240, chrome: 'black', View: Terminal },
  mail: { name: 'Mail', w: 600, h: 460, minW: 400, minH: 320, View: Mail },
  preview: { name: 'Resume', w: 760, h: 680, minW: 420, minH: 360, View: Preview },
  settings: { name: 'Settings', w: 720, h: 470, minW: 540, minH: 320, View: Settings },
  trash: { name: 'Trash', w: 460, h: 340, minW: 340, minH: 280, View: Trash },
}
