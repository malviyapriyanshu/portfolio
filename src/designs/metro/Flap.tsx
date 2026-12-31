import { useEffect, useState } from 'react'
import { useReducedMotion } from '../../hooks'

const REEL = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

/** Split-flap text: every cell riffles through the reel before landing on its letter. */
export default function Flap({ text, length = text.length, delay = 0 }: { text: string; length?: number; delay?: number }) {
  const target = text.toUpperCase().padEnd(length).slice(0, length)
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(reduced ? target : ' '.repeat(length))

  useEffect(() => {
    if (reduced) return setShown(target)
    let step = 0
    let timer = 0
    const start = setTimeout(() => {
      timer = window.setInterval(() => {
        step++
        const settled = step - 7
        setShown([...target].map((c, i) => (i * 0.8 <= settled ? c : REEL[(step * 5 + i * 11) % REEL.length])).join(''))
        if (settled >= target.length) clearInterval(timer)
      }, 55)
    }, delay)
    return () => {
      clearTimeout(start)
      clearInterval(timer)
    }
  }, [target, delay, reduced])

  return (
    <span className="flap">
      <span className="sr">{text}</span>
      {[...shown].map((c, i) => (
        <span key={i} className="cell" aria-hidden="true">
          <span key={c} className={c === target[i] ? 'char' : 'char turning'}>{c}</span>
        </span>
      ))}
    </span>
  )
}
