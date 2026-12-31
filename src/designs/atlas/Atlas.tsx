import { useEffect, useRef, useState } from 'react'
import '@fontsource/marcellus/index.css'
import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/700.css'
import './atlas.css'
import FileDrop from '../../FileDrop'
import { useCopyEmail, useFileCheck, useReducedMotion } from '../../hooks'
import { education, groups, intro, leetcode, links, projects, skills, social, work } from '../../data'
import { createSky } from './sky'

export default function Atlas() {
  const host = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  const job = useRef(0)
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()
  const file = useFileCheck()
  const { label, copy } = useCopyEmail()
  const { packetdrop, chapter } = projects

  useEffect(
    () => createSky(host.current!, [...main.current!.querySelectorAll<HTMLElement>('[data-stop]')], () => job.current, reduced),
    [reduced],
  )

  // The orbit that lights up belongs to the job at the middle of the screen.
  useEffect(() => {
    const items = [...main.current!.querySelectorAll('.jobs li')]
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive((job.current = items.indexOf(e.target)))
      },
      { rootMargin: '-50% 0px -49% 0px' },
    )
    items.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <div className="atlas">
      <div ref={host} className="sky" aria-hidden="true" />
      <main ref={main}>
        <section className="opening" data-stop>
          <h1 className="sr">Priyanshu Malviya</h1>
          <p>{intro}</p>
          <a className="btn" href={links.resume} target="_blank" rel="noreferrer">Read my resume</a>
        </section>

        <section className="plate left" data-stop>
          <div className="text">
            <h2>There are 575 stars on this page.</h2>
            <p className="lede">One for every LeetCode problem in my count so far.</p>
            <p>
              The {leetcode.hard} large ones were hard, the {leetcode.medium} middling ones medium. My contest rating peaked at {leetcode.rating}, over{' '}
              {leetcode.contests} contests. Keep scrolling and watch them rearrange.
            </p>
            <a className="btn" href={links.leetcode} target="_blank" rel="noreferrer">Let_MeCODE on LeetCode</a>
          </div>
        </section>

        <section className="plate right" id="work" data-stop>
          <div className="text">
            <h2>Work</h2>
            <p className="lede">Software Engineer at Tata Consultancy Services, Kolkata, since July 2024.</p>
            <ol className="jobs">
              {work.map((w, i) => (
                <li key={w.title} className={i === active ? 'on' : ''}>
                  <h3>{w.title}</h3>
                  <p className="figure">{w.figure}</p>
                  <p>{w.note}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="plate left" id="projects" data-stop>
          <div className="text">
            <h2>{packetdrop.name}</h2>
            <p className="lede">{packetdrop.lede}</p>
            <p>{packetdrop.body} {packetdrop.proof}</p>
            <p className="stack">{packetdrop.stack.join(', ')}</p>
            <a className="btn" href={packetdrop.href} target="_blank" rel="noreferrer">PacketDrop on GitHub</a>
            <FileDrop {...file} />
          </div>
        </section>

        <section className="plate right" data-stop>
          <div className="text">
            <h2>{chapter.name}</h2>
            <p className="lede">{chapter.lede}</p>
            <p>{chapter.body} {chapter.proof}</p>
            <p className="stack">{chapter.stack.join(', ')}</p>
            <a className="btn" href={chapter.href} target="_blank" rel="noreferrer">Chapter on GitHub</a>
          </div>
        </section>

        <section className="plate left" id="skills" data-stop>
          <div className="text">
            <h2>Skills</h2>
            <p className="lede">Five constellations, 25 named stars.</p>
            <dl>
              {groups.map((g) => (
                <div key={g}><dt>{g}</dt><dd>{skills[g].join(', ')}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section className="plate left last" id="contact" data-stop>
          <div className="text">
            <h2>Write to me</h2>
            <a className="mail" href={`mailto:${links.email}`}>{links.email}</a>
            <div className="row">
              <button className="btn" onClick={copy} aria-live="polite">{label}</button>
              {social.map((s) => <a key={s.name} href={s.href} target="_blank" rel="noreferrer">{s.name}</a>)}
            </div>
            <p className="school">{education.degree}, {education.school}, {education.years}. CGPA {education.cgpa}.</p>
          </div>
        </section>
      </main>
    </div>
  )
}
