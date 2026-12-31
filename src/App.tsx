import { useEffect, useRef, useState } from 'react'
import StretchWord from './components/StretchWord'
import Throughput from './components/Throughput'
import Receipt from './components/Receipt'
import PacketDrop from './components/PacketDrop'
import Chapter from './components/Chapter'
import Skills from './components/Skills'
import Leet from './components/Leet'
import { links } from './data'

const NAME = ['PRIYANSHU', 'MALVIYA']
const BYE = ['SAY', 'HI']
const PALETTES = 4

export default function App() {
  const [palette, setPalette] = useState(0)
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no')
  const timer = useRef(0)

  useEffect(() => {
    document.documentElement.dataset.palette = String(palette)
  }, [palette])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(links.email)
      setCopied('yes')
    } catch {
      setCopied('failed')
    }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied('no'), 2500)
  }

  return (
    <>
      <header className="bar">
        <nav aria-label="Main">
          <a href="#work">Work</a>
          <a href="#projects">Projects</a>
          <a href="#skills">Skills</a>
          <a href="#contact">Contact</a>
        </nav>
        <button onClick={() => setPalette((p) => (p + 1) % PALETTES)}>Remix colours</button>
      </header>
      <main>
        <section className="hero">
          <h1 className="sr">Priyanshu Malviya</h1>
          <StretchWord rows={NAME} />
          <div className="intro">
            <p>
              Software engineer in Kolkata. I build Java and Spring Boot backends, and the React in front of them, for platforms with up to ~100,000 daily
              users.
            </p>
            <a className="btn" href={links.resume} target="_blank" rel="noreferrer">Read my resume</a>
          </div>
        </section>
        <Throughput />
        <Receipt />
        <section className="projects" id="projects" aria-labelledby="projects-h">
          <h2 id="projects-h" className="sr">Projects</h2>
          <PacketDrop />
          <Chapter />
        </section>
        <Skills />
        <Leet />
        <section className="contact" id="contact">
          <h2 className="sr">Say hi</h2>
          <StretchWord rows={BYE} seed={1} />
          <div className="contact-row">
            <a className="mail" href={`mailto:${links.email}`}>{links.email}</a>
            <button className="btn" onClick={copy} aria-live="polite">
              {copied === 'yes' ? 'Copied' : copied === 'failed' ? 'Couldn’t copy' : 'Copy email'}
            </button>
          </div>
          <ul className="social">
            <li><a href={links.github} target="_blank" rel="noreferrer">GitHub</a></li>
            <li><a href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
            <li><a href={links.leetcode} target="_blank" rel="noreferrer">LeetCode</a></li>
            <li><a href={links.resume} target="_blank" rel="noreferrer">Resume</a></li>
          </ul>
        </section>
      </main>
    </>
  )
}
