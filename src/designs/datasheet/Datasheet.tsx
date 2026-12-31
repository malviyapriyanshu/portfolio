import '@fontsource-variable/archivo/standard.css'
import './datasheet.css'
import FileDrop from '../../FileDrop'
import { CHUNKS, useCopyEmail, useFileCheck } from '../../hooks'
import { education, intro, leetcode, links, projects, social, work } from '../../data'
import Pinout from './Pinout'
import Scope from './Scope'

const ratings: [string, string, string, string][] = [
  ['Batch throughput', 'Anonymization backend, Spring Batch', '1×', '10–15×'],
  ['Deploy and startup time', 'Tomcat, duplicate JARs removed', '30–40 min', '~25 min'],
  ['Known CVEs', 'Spring Boot 3.x to 4.1.3, 10 of 18 services', '100%', '~10%'],
  ['Daily Excel reconciliation', 'Automated in C#/.NET', '1–2 hr', 'Automatic'],
]

// Each figure has its own unit and its own scale. Ranges are drawn as ranges.
const figures = [
  { title: 'Batch throughput, relative', max: 15, before: [1, 1], after: [10, 15], labels: ['1×', '10–15×'] },
  { title: 'Deploy and startup, minutes', max: 40, before: [30, 40], after: [25, 25], labels: ['30–40', '~25'] },
  { title: 'Known CVEs, % remaining', max: 100, before: [100, 100], after: [10, 10], labels: ['100', '~10'] },
]

function Bar({ kind, range, max, label }: { kind: string; range: number[]; max: number; label: string }) {
  const [lo, hi] = range.map((v) => (v / max) * 100)
  return (
    <div className="fig-row" title={`${kind}: ${label}`}>
      <span>{kind}</span>
      <div className={`fig-track ${kind.toLowerCase()}`}>
        <i style={{ width: `${lo}%` }} />
        {hi > lo && <i className="range" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />}
      </div>
      <b>{label}</b>
    </div>
  )
}

const blocks = ['Sender', 'Chunker', 'WebSocket', 'Reassembly', 'SHA-256']

export default function Datasheet() {
  const file = useFileCheck()
  const { label, copy } = useCopyEmail()
  const { packetdrop, chapter } = projects
  const s = file.state
  const lit = s.step === 'done' ? 5 : s.step === 'sending' ? 1 + Math.floor((s.sent / CHUNKS) * 3) : 0

  return (
    <main className="sheet">
      <section className="cover">
        <h1 className="sr">Priyanshu Malviya</h1>
        <Scope />
        <div className="cover-row">
          <h2>Full-stack software engineer, Java and React</h2>
          <div>
            <p>{intro}</p>
            <a className="btn" href={links.resume} target="_blank" rel="noreferrer">Read my resume</a>
          </div>
        </div>
        <div className="summary">
          <div>
            <h3>Features</h3>
            <ul>
              <li>50+ production defects fixed, none reopened</li>
              <li>10–15× batch throughput on Spring Batch</li>
              <li>Receipts in 9 languages</li>
              <li>{leetcode.solved} LeetCode problems, peak rating {leetcode.rating}</li>
            </ul>
          </div>
          <div>
            <h3>Applications</h3>
            <ul>
              <li>High-volume batch processing</li>
              <li>Spring Boot microservices</li>
              <li>Checkout, tax and receipt flows</li>
              <li>React front ends and real-time apps</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="work">
        <h2>Work</h2>
        <p className="lead">Measured at Tata Consultancy Services, Kolkata, as a Software Engineer since July 2024.</p>
        <div className="table-wrap">
          <table>
            <caption className="sr">Results before and after</caption>
            <thead><tr><th>Parameter</th><th>Conditions</th><th>Before</th><th>After</th></tr></thead>
            <tbody>
              {ratings.map(([p, c, b, a]) => (
                <tr key={p}><th scope="row">{p}</th><td>{c}</td><td data-k="Before">{b}</td><td data-k="After"><b>{a}</b></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="figs">
          {figures.map((f) => (
            <figure key={f.title}>
              <figcaption>{f.title}</figcaption>
              <Bar kind="Before" range={f.before} max={f.max} label={f.labels[0]} />
              <Bar kind="After" range={f.after} max={f.max} label={f.labels[1]} />
            </figure>
          ))}
        </div>
        <h3 className="notes-h">Detailed description</h3>
        <dl className="notes">
          {work.map((w) => (
            <div key={w.title}>
              <dt>{w.title}</dt>
              <dd><b>{w.figure}</b> {w.note}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="projects">
        <h2>Projects</h2>
        <article>
          <div className="app-text">
            <h3>{packetdrop.name}</h3>
            <p className="lead">{packetdrop.lede}</p>
            <p>{packetdrop.body} {packetdrop.proof}</p>
            <p className="stack">{packetdrop.stack.join(', ')}</p>
            <a className="btn" href={packetdrop.href} target="_blank" rel="noreferrer">PacketDrop on GitHub</a>
          </div>
          <div className="app-demo">
            <ol className="blocks" aria-label="How a file moves through PacketDrop">
              {blocks.map((b, i) => <li key={b} className={i < lit ? 'on' : ''}>{b}</li>)}
            </ol>
            <FileDrop {...file} />
          </div>
        </article>
        <article>
          <div className="app-text">
            <h3>{chapter.name}</h3>
            <p className="lead">{chapter.lede}</p>
            <p>{chapter.body} {chapter.proof}</p>
            <p className="stack">{chapter.stack.join(', ')}</p>
            <a className="btn" href={chapter.href} target="_blank" rel="noreferrer">Chapter on GitHub</a>
          </div>
          <div className="tree" role="img" aria-label="EPUB, TXT and PDF files go into the reader, which feeds flashcards, search by meaning and the Socratic tutor">
            <ul><li>EPUB</li><li>TXT</li><li>PDF</li></ul>
            <strong>Reader</strong>
            <ul><li>Flashcards</li><li>Search by meaning</li><li>Socratic tutor</li></ul>
          </div>
        </article>
      </section>

      <section id="skills">
        <h2>Skills</h2>
        <p className="lead">Pin configuration. Point at a pin to see where I’ve used it.</p>
        <Pinout />
      </section>

      <section>
        <h2>Revision history</h2>
        <table className="revisions">
          <tbody>
            <tr><th scope="row">July 2024</th><td><b>Software Engineer, Tata Consultancy Services.</b> Current release, in production.</td></tr>
            <tr><th scope="row">July 2020</th><td><b>{education.degree}, {education.school}.</b> CGPA {education.cgpa}, completed July 2024.</td></tr>
          </tbody>
        </table>
      </section>

      <section id="contact" className="order">
        <h2>Ordering information</h2>
        <a className="mail" href={`mailto:${links.email}`}>{links.email}</a>
        <div className="order-row">
          <button className="btn" onClick={copy} aria-live="polite">{label}</button>
          {social.map((x) => <a key={x.name} href={x.href} target="_blank" rel="noreferrer">{x.name}</a>)}
        </div>
      </section>
    </main>
  )
}
