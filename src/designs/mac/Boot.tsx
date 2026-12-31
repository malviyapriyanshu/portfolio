import { useEffect, useState } from 'react'
import { useReducedMotion } from '../../hooks'
import { links } from '../../data'
import { Sym } from './sym'

export const Mark = () => (
  <svg className="mark" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 54V12h16a13 13 0 0 1 0 26H20" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

/** Logo and progress bar, then a handwritten hello. */
export function Boot({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<'load' | 'hello'>('load')
  const reduced = useReducedMotion()
  useEffect(() => {
    const a = setTimeout(() => setStep('hello'), reduced ? 700 : 2300)
    const b = setTimeout(onDone, reduced ? 1700 : 5600)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [onDone, reduced])
  useEffect(() => {
    const key = (e: KeyboardEvent) => ['Enter', 'Escape', ' '].includes(e.key) && !(e.target instanceof HTMLButtonElement) && onDone()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [onDone])

  return (
    <div className={`boot ${step}`}>
      {step === 'load' ? (
        <div className="boot-load" role="status" aria-label="Starting up">
          <Mark />
          <div className="boot-bar"><i /></div>
        </div>
      ) : (
        <svg className="hello" viewBox="-10 0 390 170" role="img" aria-label="hello">
          <path
            pathLength="1"
            d="M8 146C48 126 86 66 80 32 76 10 56 14 51 48L41 150C48 112 68 88 84 93 101 99 84 134 90 146 97 160 124 146 140 124 154 104 152 88 139 90 122 93 113 120 121 137 131 158 160 150 180 122 206 86 224 50 217 28 210 8 194 22 190 58 186 96 184 124 192 140 200 156 220 146 234 122 260 86 278 50 271 28 264 8 248 22 244 58 240 96 238 124 246 140 254 156 272 148 284 128 296 104 314 88 330 96 348 108 338 148 312 150 288 150 284 118 304 100 318 90 334 104 368 92"
          />
        </svg>
      )}
      <button className="skip" onClick={onDone}>Skip</button>
    </div>
  )
}

export function Lock({ time, onEnter }: { time: Date; onEnter: () => void }) {
  const [step, setStep] = useState<'idle' | 'typing' | 'leaving'>('idle')
  const go = () => {
    if (step !== 'idle') return
    setStep('typing')
    setTimeout(() => setStep('leaving'), 520)
    setTimeout(onEnter, 900)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => ['Enter', ' '].includes(e.key) && !(e.target instanceof HTMLElement && e.target.closest('button, a')) && go()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  return (
    <div className={`lock ${step}`}>
      <div className="lock-time">
        <p>{time.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <p className="big">{time.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>
      </div>
      <div className="lock-user">
        <span className="avatar"><Mark /></span>
        <strong>Priyanshu Malviya</strong>
        <button className="login" onClick={go} autoFocus aria-label="Log in as a guest">
          {step === 'idle' ? <span>Click to Log In</span> : <span className="dots">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 50}ms` }} />)}</span>}
          <Sym n="right" />
        </button>
        <a href={links.resume} target="_blank" rel="noreferrer">Just the resume, please</a>
      </div>
    </div>
  )
}
