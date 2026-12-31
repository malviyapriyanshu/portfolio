import { useEffect, useRef, useState } from 'react'
import '@fontsource-variable/gabarito/index.css'
import './factory.css'
import FileDrop from '../../FileDrop'
import { useCopyEmail, useFileCheck, useReducedMotion } from '../../hooks'
import { education, groups, intro, leetcode, links, projects, skills, social, work } from '../../data'
import { createScene } from './scene'

export default function Factory() {
  const host = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const [flat, setFlat] = useState(false)
  const reduced = useReducedMotion()
  const file = useFileCheck()
  const { label, copy } = useCopyEmail()
  const { packetdrop, chapter } = projects

  useEffect(() => {
    let stop: (() => void) | undefined
    let gone = false
    // Labels in the scene are painted with this font, so wait for it.
    document.fonts
      .load('700 40px "Gabarito Variable"')
      .catch(() => {})
      .then(() => {
        if (gone) return
        try {
          stop = createScene(host.current!, [...main.current!.querySelectorAll<HTMLElement>('[data-stop]')], reduced)
        } catch (e) {
          console.warn('3D is unavailable, showing the page without it.', e)
          setFlat(true)
        }
      })
    return () => {
      gone = true
      stop?.()
    }
  }, [reduced])

  return (
    <div className="factory">
      <div ref={host} className="world" aria-hidden="true" />
      <main ref={main}>
        <section className="start" data-stop>
          <h1 className={flat ? '' : 'sr'}>Priyanshu Malviya</h1>
          <div className="start-text">
            <p>{intro}</p>
            <a className="btn" href={links.resume} target="_blank" rel="noreferrer">Read my resume</a>
          </div>
        </section>

        <section className="stop left" data-stop>
          <div className="label">
            <h2>One lane in, twelve lanes out.</h2>
            <p>
              At TCS I made a Spring Batch job 10⁠–⁠15× faster by resolving hashes in memory, processing columns in parallel and writing in batches. This machine
              is that idea, drawn at 12×.
            </p>
          </div>
        </section>

        <section className="stop right" id="work" data-stop>
          <div className="label">
            <header>
              <h2>Work</h2>
              <p><strong>Software Engineer, Tata Consultancy Services</strong><br />Kolkata, July 2024 to present</p>
            </header>
            <ul className="jobs">
              {work.map((w) => (
                <li key={w.title}>
                  <h3>{w.title}</h3>
                  <p><b>{w.figure}</b> {w.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="stop left" id="projects" data-stop>
          <div className="label">
            <h2>{packetdrop.name}</h2>
            <p className="lede">{packetdrop.lede}</p>
            <p>{packetdrop.body} {packetdrop.proof}</p>
            <FileDrop {...file} />
            <footer>
              <p>{packetdrop.stack.join(', ')}</p>
              <a className="btn" href={packetdrop.href} target="_blank" rel="noreferrer">PacketDrop on GitHub</a>
            </footer>
          </div>
        </section>

        <section className="stop right" data-stop>
          <div className="label">
            <h2>{chapter.name}</h2>
            <p className="lede">{chapter.lede}</p>
            <p>{chapter.body} {chapter.proof}</p>
            <footer>
              <p>{chapter.stack.join(', ')}</p>
              <a className="btn" href={chapter.href} target="_blank" rel="noreferrer">Chapter on GitHub</a>
            </footer>
          </div>
        </section>

        <section className="stop left" id="skills" data-stop>
          <div className="label">
            <h2>Skills in stock</h2>
            <dl>
              {groups.map((g, i) => (
                <div key={g} className="stock">
                  <dt><i className={`g${i}`} />{g}</dt>
                  <dd>{skills[g].join(', ')}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="stop left last" id="contact" data-stop>
          <div className="label">
            <h2>Ready to ship.</h2>
            <a className="mail" href={`mailto:${links.email}`}>{links.email}</a>
            <div className="row">
              <button className="btn" onClick={copy} aria-live="polite">{label}</button>
              {social.map((s) => <a key={s.name} href={s.href} target="_blank" rel="noreferrer">{s.name}</a>)}
            </div>
            <dl>
              <div>
                <dt>LeetCode</dt>
                <dd>{leetcode.solved} solved, {leetcode.medium} medium and {leetcode.hard} hard. Peak rating {leetcode.rating} over {leetcode.contests} contests.</dd>
              </div>
              <div>
                <dt>Education</dt>
                <dd>{education.degree}, {education.school}, {education.years}. CGPA {education.cgpa}.</dd>
              </div>
            </dl>
          </div>
        </section>
      </main>
    </div>
  )
}
