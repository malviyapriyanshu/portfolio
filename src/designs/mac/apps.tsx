import { useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react'
import FileDrop from '../../FileDrop'
import { useCopyEmail, useFileCheck } from '../../hooks'
import { allSkills, education, groups, intro, leetcode, links, projects, skills, social, usedIn, work, type Group } from '../../data'
import Icon, { type IconId } from './Icon'
import { Sym, type SymName } from './sym'
import Wallpaper, { wallpapers } from './Wallpaper'
import { Mark } from './Boot'
import { accents, tick, useOS, type AppId, type Win } from './os'

type P = { win: Win }

const Title = ({ children, sub, lead, tools }: { children?: ReactNode; sub?: string; lead?: ReactNode; tools?: ReactNode }) => (
  <header className="titlebar">{lead}<div className="heading"><h2>{children}</h2>{sub && <p>{sub}</p>}</div>{tools && <div className="tools">{tools}</div>}</header>
)
/** Toolbar buttons share one glass capsule, the way they do in Tahoe. */
type Tool = { sym: SymName; label: string; act?: () => void; href?: string; on?: boolean }
const Cluster = ({ tools }: { tools: Tool[] }) => (
  <div className="cluster">
    {tools.map((t) => t.href
      ? <a key={t.label} href={t.href} target={t.href.startsWith('mailto') ? undefined : '_blank'} rel="noreferrer" aria-label={t.label} title={t.label}><Sym n={t.sym} /></a>
      : <button key={t.label} aria-label={t.label} title={t.label} aria-pressed={t.on} disabled={!t.act} onClick={t.act}><Sym n={t.sym} /></button>)}
  </div>
)
const Find = ({ value, on, label }: { value: string; on: (v: string) => void; label: string }) => (
  <label className="find"><Sym n="search" /><input type="search" placeholder="Search" aria-label={label} value={value} onChange={(e) => on(e.target.value)} /></label>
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
    ['Role', 'Software Engineer, TCS'],
    ['Chip', 'Java, Spring Boot'],
    ['Graphics', 'React, TypeScript'],
    ['Storage', 'PostgreSQL, SQL Server, Redis'],
    ['LeetCode', `${leetcode.solved} solved`],
    ['Education', 'B.Tech, BIT Sindri'],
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
        <button className="pill" onClick={() => open('notes')}>More Info…</button>
        <button className="pill" onClick={() => open('preview')}>Resume</button>
      </div>
      <small>Built by hand in React. Inspired by macOS.</small>
    </div>
  )
}

/* Finder */
type Item = { name: string; icon: IconId; kind: string; go: () => void }
const spots: [string, SymName][] = [['Applications', 'apps'], ['Projects', 'folder'], ['Work', 'work'], ['Documents', 'doc']]
function Finder({ win }: P) {
  const { open, small } = useOS()
  const [trail, setTrail] = useState({ list: [win.arg ?? 'Projects'], at: 0 })
  const [picked, setPicked] = useState('')
  const [list, setList] = useState(false)
  const [find, setFind] = useState('')
  const go = (p: string) => {
    setPicked('')
    setFind('')
    setTrail((t) => (t.list[t.at] === p ? t : { list: [...t.list.slice(0, t.at + 1), p], at: t.at + 1 }))
  }
  const step = (d: number) => { setPicked(''); setTrail((t) => ({ ...t, at: t.at + d })) }
  useEffect(() => { if (win.ask && win.arg) go(win.arg) }, [win.ask])
  const place = trail.list[trail.at]
  const web = (href: string) => () => void window.open(href, '_blank', 'noreferrer')
  const places: Record<string, Item[]> = {
    Applications: (Object.keys(apps) as AppId[]).filter((a) => a !== 'finder' && a !== 'trash').map((a) => ({ name: apps[a].name, icon: a, kind: 'Application', go: () => open(a) })),
    Projects: [
      { name: 'PacketDrop', icon: 'packetdrop', kind: 'Application', go: () => open('packetdrop') },
      { name: 'Chapter', icon: 'chapter', kind: 'Application', go: () => open('chapter') },
      { name: 'PacketDrop.html', icon: 'browser', kind: 'HTML document', go: () => open('browser', 'packetdrop') },
      { name: 'Chapter.html', icon: 'browser', kind: 'HTML document', go: () => open('browser', 'chapter') },
    ],
    Work: work.map((w) => ({ name: w.title, icon: 'notes' as const, kind: w.figure, go: () => open('notes', w.title) })),
    Documents: [
      { name: 'Resume.pdf', icon: 'pdf', kind: 'PDF document', go: () => open('preview') },
      { name: 'Education', icon: 'notes', kind: 'Note', go: () => open('notes', 'Education') },
      { name: 'Projects', icon: 'folder', kind: 'Folder', go: () => go('Projects') },
      { name: 'Work', icon: 'folder', kind: 'Folder', go: () => go('Work') },
    ],
    Online: social.map((s) => ({ name: s.name, icon: s.name === 'Resume' ? 'pdf' as const : 'browser' as const, kind: 'Web link', go: web(s.href) })),
  }
  const items = (places[place] ?? places.Projects).filter((f) => f.name.toLowerCase().includes(find.toLowerCase()))
  const Spot = (p: string, n: SymName) => <button key={p} aria-current={p === place} onClick={() => go(p)}><Sym n={n} />{p}</button>
  return (
    <div className="split">
      <aside className="sidebar">
        <h3>Favourites</h3>
        {spots.map(([p, n]) => Spot(p, n))}
        <h3>Locations</h3>
        {Spot('Online', 'globe')}
      </aside>
      <div className="content">
        <Title
          lead={!small && <Cluster tools={[{ sym: 'left', label: 'Back', act: trail.at ? () => step(-1) : undefined }, { sym: 'right', label: 'Forward', act: trail.at < trail.list.length - 1 ? () => step(1) : undefined }]} />}
          tools={<><Cluster tools={[{ sym: 'grid', label: 'Icons', on: !list, act: () => setList(false) }, { sym: 'list', label: 'List', on: list, act: () => setList(true) }]} />{!small && <Find value={find} on={setFind} label="Search this folder" />}</>}
        >{place}</Title>
        {list && <div className="columns" aria-hidden="true"><span>Name</span><span>Kind</span></div>}
        <ul className={list ? 'files list' : 'files'} onClick={(e) => e.target === e.currentTarget && setPicked('')}>
          {items.map((f) => (
            <li key={f.name}>
              <button
                className={picked === f.name ? 'picked' : ''}
                onClick={(e) => ((e.nativeEvent as PointerEvent).pointerType === 'touch' || e.detail === 0 ? f.go() : setPicked(f.name))}
                onDoubleClick={f.go}
              >
                <i><Icon id={f.icon} /></i><span>{f.name}</span><small>{f.kind}</small>
              </button>
            </li>
          ))}
          {!items.length && <li className="none">No items match “{find}”.</li>}
        </ul>
        <footer className="status"><Sym n="folder" />Priyanshu <Sym n="right" /> {place}{picked && <><Sym n="right" /> {picked}</>}<span>{items.length} items</span></footer>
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
        <Find value={find} on={setFind} label="Search notes" />
        <h3>Tata Consultancy Services</h3>
        {shown.map((n) => (
          <button key={n.title} aria-current={n.i === at} onClick={() => { setAt(n.i); setReading(true) }}><strong>{n.title}</strong><small>{n.figure}</small></button>
        ))}
        {!shown.length && <p className="none">No notes match “{find}”.</p>}
      </aside>
      <div className="content">
        <Title
          lead={small && <Cluster tools={[{ sym: 'list', label: 'All notes', act: () => setReading(false) }]} />}
          tools={<Cluster tools={[{ sym: 'left', label: 'Previous note', act: at ? () => setAt(at - 1) : undefined }, { sym: 'right', label: 'Next note', act: at < notes.length - 1 ? () => setAt(at + 1) : undefined }]} />}
        >{small ? '' : 'Work'}</Title>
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
      <Title sub={`${shown.length} of ${allSkills.length}`} tools={<Find value={find} on={setFind} label="Search skills" />}>Skills</Title>
      <div className="segment wide" role="group" aria-label="Group">
        {(['All', ...groups] as const).map((g) => <button key={g} aria-pressed={g === group} onClick={() => setGroup(g)}>{g}</button>)}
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
      <Title tools={<Cluster tools={[{ sym: 'open', label: 'View on GitHub', href: links.packetdrop }]} />}>PacketDrop</Title>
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
      <Title sub={deck.length ? `${deck.length} cards left` : 'All done'} tools={<Cluster tools={[{ sym: 'open', label: 'View on GitHub', href: links.chapter }]} />}>Chapter</Title>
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
const sites = Object.keys(projects) as (keyof typeof projects)[]
function Browser({ win }: P) {
  const { open, settings, set, small } = useOS()
  const [tab, setTab] = useArg(win, sites[0], (a) => sites.find((k) => k === a))
  const p = projects[tab]
  const i = sites.indexOf(tab)
  return (
    <div className="content browser">
      <header className="titlebar">
        {!small && <Cluster tools={[{ sym: 'left', label: 'Previous tab', act: i > 0 ? () => setTab(sites[i - 1]) : undefined }, { sym: 'right', label: 'Next tab', act: i < sites.length - 1 ? () => setTab(sites[i + 1]) : undefined }]} />}
        <div className="address"><Sym n="lock" /><span>{p.href.replace('https://', '')}</span></div>
        <div className="tools"><Cluster tools={[{ sym: 'open', label: 'Open the real page', href: p.href }]} /></div>
      </header>
      <div className="tabs" role="tablist">
        {sites.map((k) => <button key={k} role="tab" aria-selected={k === tab} onClick={() => setTab(k)}>{projects[k].name}</button>)}
      </div>
      {settings.wifi ? (
        <article key={tab} className={`site ${tab}`}>
          <div className="hero"><Icon id={tab} /><h3>{p.name}</h3><p>{p.lede}</p><button className="pill main" onClick={() => open(tab)}>Try the Demo</button></div>
          <p>{p.body}</p>
          <p><strong>{p.proof}</strong></p>
          <ul className="chips">{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
        </article>
      ) : (
        <div className="offline"><h3>You’re Not Connected to the Internet</h3><p>This page can’t load because Wi-Fi is off.</p><button className="pill" onClick={() => set({ wifi: true })}>Turn On Wi-Fi</button></div>
      )}
    </div>
  )
}

/* Terminal */
type Line = { text: string; ask?: boolean }
const hello: Line[] = [{ text: `Last login: ${new Date().toString().slice(0, 24)} on ttys001` }, { text: 'Type help to see what this can do.' }]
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
      <Title>priyanshu — -zsh — 80×24</Title>
      <div className="screen">
        <div aria-live="polite">{lines.map((l, i) => <pre key={i}>{l.ask && <b>priyanshu@portfolio ~ % </b>}{l.text}</pre>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); run() }}>
          <b>priyanshu@portfolio ~ % </b>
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
      <Title lead={<Cluster tools={[{ sym: 'send', label: 'Send', href }]} />} tools={<button className="pill" onClick={copy} aria-live="polite">{label}</button>}>{subject || 'New Message'}</Title>
      <label>To:<input readOnly value={links.email} /></label>
      <label>Subject:<input value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
      <textarea aria-label="Message" value={body} placeholder="Hi Priyanshu," onChange={(e) => setBody(e.target.value)} />
      <footer className="status">The send button opens this message in your own mail app.</footer>
    </div>
  )
}

/* Preview */
function Preview() {
  const { small } = useOS()
  return (
    <div className="content preview">
      <Title sub="PDF document" tools={<Cluster tools={[{ sym: 'open', label: 'Open in a new tab', href: links.resume }]} />}>Priyanshu_Resume.pdf</Title>
      {small ? (
        <div className="paper-stub"><Icon id="preview" /><p>Phones show PDFs better in their own tab.</p><Out href={links.resume}>Open the resume</Out></div>
      ) : (
        <iframe src={`${links.resume}#toolbar=0&navpanes=0&view=FitH`} title="Resume" />
      )}
    </div>
  )
}

/* Settings */
const panes: [string, SymName, string][] = [
  ['General', 'gear', '#8e939c'],
  ['Appearance', 'half', '#2b2e35'],
  ['Desktop & Dock', 'dock', '#2b2e35'],
  ['Displays', 'sun', '#0a7cff'],
  ['Sound', 'sound', '#ff3b5c'],
  ['Wallpaper', 'image', '#19b3c9'],
]
const Pick = <T,>({ label, value, options, on }: { label: string; value: T; options: [string, T][]; on: (v: T) => void }) => (
  <div className="setting"><span>{label}</span><div className="segment" role="group" aria-label={label}>{options.map(([n, v]) => <button key={n} aria-pressed={v === value} onClick={() => on(v)}>{n}</button>)}</div></div>
)
const Switch = ({ label, value, on }: { label: string; value: boolean; on: (v: boolean) => void }) => (
  <div className="setting"><span>{label}</span><button className="switch" role="switch" aria-checked={value} aria-label={label} onClick={() => on(!value)}><i /></button></div>
)
function Settings({ win }: P) {
  const { settings: s, set, power, open } = useOS()
  const [pane, setPane] = useArg(win, 'Appearance', (a) => panes.find((p) => p[0] === a)?.[0])
  const [find, setFind] = useState('')
  return (
    <div className="split settings">
      <aside className="sidebar wide">
        <Find value={find} on={setFind} label="Search settings" />
        <button className="me" onClick={() => open('about')}><span className="avatar"><Mark /></span><span><strong>Priyanshu Malviya</strong><small>Software Engineer</small></span></button>
        {panes.filter((p) => p[0].toLowerCase().includes(find.toLowerCase())).map(([p, n, c]) => (
          <button key={p} aria-current={p === pane} onClick={() => setPane(p)}><i className="chip" style={{ background: c }}><Sym n={n} /></i>{p}</button>
        ))}
      </aside>
      <div className="content">
        <Title>{pane}</Title>
        <div className="panel">
          {pane === 'General' && (
            <>
              <div className="group">
                <div className="setting"><span>Name</span><span className="dim">Priyanshu’s Portfolio</span></div>
                <div className="setting"><span>Made with</span><span className="dim">React, TypeScript and Vite</span></div>
                <div className="setting"><span>Inspired by</span><span className="dim">macOS. Not made by or linked to Apple.</span></div>
              </div>
              <div className="group">
                <div className="setting"><span>About Me</span><button className="pill" onClick={() => open('about')}>Open</button></div>
                <div className="setting"><span>Play the startup again</span><button className="pill" onClick={() => power('boot')}>Restart…</button></div>
              </div>
            </>
          )}
          {pane === 'Appearance' && (
            <>
              <div className="group looks" role="group" aria-label="Appearance">
                {([['Light', false], ['Dark', true]] as const).map(([n, dark]) => (
                  <button key={n} aria-pressed={s.dark === dark} onClick={() => set({ dark })}>
                    <span className={dark ? 'look night' : 'look'}><Wallpaper index={s.wallpaper} dark={dark} id={`look${n}`} /><i /></span>{n}
                  </button>
                ))}
              </div>
              <div className="group">
                <Pick label="Liquid Glass" value={s.glass as string} options={[['Clear', 'clear'], ['Tinted', 'tinted']]} on={(glass) => set({ glass: glass as 'clear' })} />
                <Pick label="Icon style" value={s.icons as string} options={[['Default', 'default'], ['Dark', 'dark'], ['Clear', 'clear']]} on={(icons) => set({ icons: icons as 'clear' })} />
                <div className="setting"><span>Accent colour</span><div className="swatches">{Object.entries(accents).map(([n, c]) => <button key={n} aria-label={n} title={n} aria-pressed={s.accent === c} style={{ background: c }} onClick={() => set({ accent: c })} />)}</div></div>
              </div>
            </>
          )}
          {pane === 'Desktop & Dock' && (
            <div className="group">
              <label className="setting"><span>Dock size</span><input type="range" min="40" max="72" value={s.dock} onChange={(e) => set({ dock: +e.target.value })} /></label>
              <Switch label="Magnification" value={s.magnify} on={(magnify) => set({ magnify })} />
            </div>
          )}
          {pane === 'Displays' && <div className="group"><label className="setting"><span>Brightness</span><input type="range" min="35" max="100" value={s.bright} onChange={(e) => set({ bright: +e.target.value })} /></label></div>}
          {pane === 'Sound' && <div className="group"><label className="setting"><span>Alert volume</span><input type="range" min="0" max="100" value={s.volume} onChange={(e) => { set({ volume: +e.target.value }); tick(+e.target.value) }} /></label><Switch label="Focus: hide notifications" value={s.focus} on={(focus) => set({ focus })} /></div>}
          {pane === 'Wallpaper' && (
            <div className="papers">{wallpapers.map(([n], i) => <button key={n} aria-pressed={i === s.wallpaper} onClick={() => set({ wallpaper: i })}><Wallpaper index={i} dark={s.dark} id={`set${i}`} /><span>{n}</span></button>)}</div>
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
  finder: { name: 'Finder', w: 780, h: 460, minW: 520, minH: 300, View: Finder },
  about: { name: 'About Me', w: 320, h: 520, minW: 300, minH: 440, chrome: 'plain', View: About },
  notes: { name: 'Work', w: 820, h: 540, minW: 560, minH: 340, View: Notes },
  skills: { name: 'Skills', w: 740, h: 560, minW: 460, minH: 320, View: Skills },
  packetdrop: { name: 'PacketDrop', w: 500, h: 590, minW: 400, minH: 420, View: PacketDrop },
  chapter: { name: 'Chapter', w: 540, h: 500, minW: 400, minH: 400, View: Chapter },
  browser: { name: 'Browser', w: 900, h: 620, minW: 480, minH: 340, View: Browser },
  terminal: { name: 'Terminal', w: 640, h: 400, minW: 380, minH: 240, chrome: 'black', View: Terminal },
  mail: { name: 'Mail', w: 600, h: 440, minW: 400, minH: 320, View: Mail },
  preview: { name: 'Preview', w: 740, h: 700, minW: 420, minH: 360, View: Preview },
  settings: { name: 'System Settings', w: 720, h: 520, minW: 580, minH: 340, View: Settings },
  trash: { name: 'Trash', w: 460, h: 320, minW: 340, minH: 280, View: Trash },
}
