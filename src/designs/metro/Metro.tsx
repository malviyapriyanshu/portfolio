import { useEffect, useRef, useState } from 'react'
import '@fontsource-variable/overpass/index.css'
import './metro.css'
import { useCopyEmail, useReducedMotion } from '../../hooks'
import { education, intro, leetcode, links, projects, social, work } from '../../data'
import Flap from './Flap'
import LineMap from './LineMap'

const departures = [
  { to: 'Work', href: '#work', notes: ['TCS since 2024', '50 plus fixes', 'None reopened'] },
  { to: 'Projects', href: '#projects', notes: ['PacketDrop', 'Chapter'] },
  { to: 'Skills', href: '#skills', notes: ['25 stations', '5 lines'] },
  { to: 'Contact', href: '#contact', notes: ['Boarding now', 'Say hello'] },
]

function Board() {
  const [tick, setTick] = useState(0)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced) return
    const t = setInterval(() => document.hidden || setTick((n) => n + 1), 5000)
    return () => clearInterval(t)
  }, [reduced])
  return (
    <ul className="board">
      {departures.map((d, i) => (
        <li key={d.to}>
          <a href={d.href}>
            <b className="platform">{i + 1}</b>
            <Flap text={d.to} length={8} delay={500 + i * 160} />
            <span className="note" aria-hidden="true"><Flap text={d.notes[tick % d.notes.length]} length={14} delay={700 + i * 160} /></span>
          </a>
        </li>
      ))}
    </ul>
  )
}

function WorkLine() {
  const track = useRef<HTMLDivElement>(null)
  const train = useRef<HTMLSpanElement>(null)
  const [reached, setReached] = useState(0)

  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const el = track.current!
      const r = el.getBoundingClientRect()
      const y = Math.min(r.height, Math.max(0, innerHeight * 0.55 - r.top))
      train.current!.style.transform = `translateY(${y}px)`
      el.style.setProperty('--done', `${y}px`)
      setReached([...el.querySelectorAll<HTMLElement>('.halt')].filter((s) => s.offsetTop <= y + 4).length)
    }
    const on = () => void (raf ||= requestAnimationFrame(update))
    update()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
    }
  }, [])

  const halt = (i: number, className = '') => `halt${i < reached ? ' passed' : ''} ${className}`
  return (
    <div ref={track} className="track">
      <span ref={train} className="train" aria-hidden="true" />
      <div className={halt(0, 'major')}>
        <h3>{education.school}</h3>
        <p>{education.degree}. {education.years}, CGPA {education.cgpa}.</p>
      </div>
      <div className={halt(1, 'major')}>
        <h3>Tata Consultancy Services</h3>
        <p>Software Engineer, Kolkata. July 2024 to present.</p>
      </div>
      {work.map((w, i) => (
        <div key={w.title} className={halt(i + 2)}>
          <h4>{w.title}</h4>
          <p className="figure">{w.figure}</p>
          <p>{w.note}</p>
        </div>
      ))}
    </div>
  )
}

export default function Metro() {
  const { label, copy } = useCopyEmail()
  return (
    <main className="metro">
      <section className="concourse">
        <h1>
          <Flap text="Priyanshu" />
          <Flap text="Malviya" length={9} delay={250} />
        </h1>
        <div className="stripe" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        <div className="concourse-row">
          <div className="hello">
            <p>{intro}</p>
            <a className="btn" href={links.resume} target="_blank" rel="noreferrer">Read my resume</a>
          </div>
          <Board />
        </div>
      </section>

      <section className="work" id="work">
        <div className="work-head">
          <h2><b className="platform">1</b>Work</h2>
          <p>From an electronics degree to backend engineering, with every stop so far.</p>
        </div>
        <WorkLine />
      </section>

      <section className="platforms" id="projects">
        <h2><b className="platform">2</b>Projects</h2>
        {Object.values(projects).map((p, i) => (
          <article key={p.name} className={i ? 'sign blue' : 'sign green'}>
            <h3>{p.name}</h3>
            <div>
              <p className="lede">{p.lede}</p>
              <p>{p.body} {p.proof}</p>
            </div>
            <div className="calls">
              <ul>{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
              <a className="btn" href={p.href} target="_blank" rel="noreferrer">{p.name} on GitHub</a>
            </div>
          </article>
        ))}
      </section>

      <section className="network" id="skills">
        <h2><b className="platform">3</b>Skills</h2>
        <LineMap />
      </section>

      <section className="pass">
        <div className="card">
          <p className="card-top">LeetCode frequent traveller</p>
          <p className="card-big">{leetcode.solved}</p>
          <p>problems solved</p>
          <dl>
            <div><dt>Medium</dt><dd>{leetcode.medium}</dd></div>
            <div><dt>Hard</dt><dd>{leetcode.hard}</dd></div>
            <div><dt>Peak rating</dt><dd>{leetcode.rating}</dd></div>
            <div><dt>Contests</dt><dd>{leetcode.contests}</dd></div>
          </dl>
          <a href={links.leetcode} target="_blank" rel="noreferrer">Let_MeCODE on LeetCode</a>
        </div>
      </section>

      <section className="exit" id="contact">
        <h2>Way out</h2>
        <a className="mail" href={`mailto:${links.email}`}>
          <svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 52 50 10M18 8h34v34" fill="none" stroke="currentColor" strokeWidth="9" /></svg>
          <span>{links.email}</span>
        </a>
        <div className="exit-row">
          <button className="btn" onClick={copy} aria-live="polite">{label}</button>
          {social.map((s) => <a key={s.name} href={s.href} target="_blank" rel="noreferrer">{s.name}</a>)}
        </div>
      </section>
    </main>
  )
}
