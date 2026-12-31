import { useEffect, useState } from 'react'
import '@fontsource/rozha-one/index.css'
import '@fontsource-variable/anek-latin/index.css'
import './banknote.css'
import FileDrop from '../../FileDrop'
import { useCopyEmail, useFileCheck } from '../../hooks'
import { education, groups, intro, leetcode, links, projects, skills, social, work } from '../../data'
import { Band, Rosette } from './guilloche'
import Microprint from './Microprint'

export default function Banknote() {
  const [uv, setUv] = useState(false)
  const file = useFileCheck()
  const { label, copy } = useCopyEmail()
  const { packetdrop, chapter } = projects
  const done = file.state.step === 'done' ? file.state : null

  useEffect(() => {
    const root = document.documentElement
    root.toggleAttribute('data-uv', uv)
    return () => root.removeAttribute('data-uv')
  }, [uv])

  return (
    <main className="note">
      <section className="face">
        <Band seed="top" />
        <div className="face-body">
          <Rosette seed="Priyanshu Malviya" className="crest" />
          <h1>Priyanshu <span>Malviya</span></h1>
          <div className="promise">
            <p className="pledge">I promise to fix it once.</p>
            <p>50+ production defects resolved at TCS, none reopened. {intro}</p>
            <div className="row">
              <a className="btn" href={links.resume} target="_blank" rel="noreferrer">Read my resume</a>
              <button className="btn ghost" aria-pressed={uv} onClick={() => setUv((v) => !v)}>{uv ? 'Turn off the UV light' : 'Turn on the UV light'}</button>
            </div>
          </div>
        </div>
        <Band seed="bottom" />
      </section>

      <section id="work" className="pad">
        <h2>Work</h2>
        <p className="lede">Software Engineer at Tata Consultancy Services, Kolkata, since July 2024.</p>
        <ul className="values">
          {work.map((w) => (
            <li key={w.title}>
              <div>
                <h3>{w.title}</h3>
                <p className="figure">{w.figure}</p>
              </div>
              <p>{w.note}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="projects" className="pad">
        <h2>Projects</h2>
        <article className="mint">
          <div>
            <h3>{packetdrop.name}</h3>
            <p className="lede">{packetdrop.lede}</p>
            <p>{packetdrop.body} {packetdrop.proof}</p>
            <p className="stack">{packetdrop.stack.join(', ')}</p>
            <a className="btn" href={packetdrop.href} target="_blank" rel="noreferrer">PacketDrop on GitHub</a>
          </div>
          <div className="press">
            <Rosette seed={done?.hash ?? 'PacketDrop'} />
            <p>{done ? `This rosette belongs to ${done.name}. Change one byte and it’s a different one.` : 'Give it a file and its SHA-256 hash gets engraved as a rosette of its own.'}</p>
            <FileDrop {...file} />
          </div>
        </article>
        <article>
          <h3>{chapter.name}</h3>
          <div>
            <p className="lede">{chapter.lede}</p>
            <p>{chapter.body} {chapter.proof}</p>
            <p className="stack">{chapter.stack.join(', ')}</p>
            <a className="btn" href={chapter.href} target="_blank" rel="noreferrer">Chapter on GitHub</a>
          </div>
        </article>
      </section>

      <section id="skills" className="skills">
        <div className="pad">
          <h2>Skills, in the small print</h2>
          <p className="lede">Move the magnifier to read them, or cheat with the list.</p>
        </div>
        <Microprint />
        <dl className="pad">
          {groups.map((g) => (
            <div key={g}><dt>{g}</dt><dd>{skills[g].join(', ')}</dd></div>
          ))}
        </dl>
      </section>

      <section className="pad reserves">
        <div>
          <p className="figure">{leetcode.solved}</p>
          <p>LeetCode problems solved, {leetcode.medium} medium and {leetcode.hard} hard. Peak contest rating {leetcode.rating} over {leetcode.contests} contests.</p>
        </div>
        <div>
          <p className="figure">{education.cgpa.split(' ')[0]}</p>
          <p>CGPA out of 10. {education.degree}, {education.school}, {education.years}.</p>
        </div>
      </section>

      <section id="contact" className="payable">
        <Band seed="contact" />
        <div className="pad">
          <h2>Make it out to</h2>
          <a className="mail" href={`mailto:${links.email}`}>{links.email}</a>
          <div className="row">
            <button className="btn" onClick={copy} aria-live="polite">{label}</button>
            {social.map((s) => <a key={s.name} href={s.href} target="_blank" rel="noreferrer">{s.name}</a>)}
          </div>
        </div>
      </section>
    </main>
  )
}
