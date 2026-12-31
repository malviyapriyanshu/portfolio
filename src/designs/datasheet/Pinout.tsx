import { useEffect, useState } from 'react'
import { allSkills, groups, usedIn, type Group } from '../../data'

// 25 skills plus ground makes a 26-pin package.
const pins = [...allSkills, { name: 'GND', group: null }]
const PITCH = 46
const TOP = 48
const HEIGHT = TOP * 2 + PITCH * 12

const narrow = '(max-width: 640px)'

export default function Pinout() {
  const [slim, setSlim] = useState(() => matchMedia(narrow).matches)
  useEffect(() => {
    const mq = matchMedia(narrow)
    const on = () => setSlim(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  // Label column, leg length and body width; phones get a slimmer package.
  const [col, leg, body] = slim ? [190, 20, 84] : [222, 32, 196]
  const width = col * 2 + body
  const right = col + body
  const [pin, setPin] = useState(4)
  const [group, setGroup] = useState<Group | null>(null)
  const now = pins[pin]
  const where = Object.keys(usedIn).filter((k) => usedIn[k].includes(now.name))

  return (
    <div className="pinout">
      <div className="pin-groups" role="group" aria-label="Highlight a group of pins">
        {groups.map((g) => (
          <button key={g} aria-pressed={group === g} onClick={() => setGroup(group === g ? null : g)}>{g}</button>
        ))}
      </div>
      <p className="pin-note" aria-live="polite">
        <strong>Pin {pin + 1}: {now.name}.</strong>{' '}
        {now.group ? `${now.group}. ${where.length ? `Used in ${where.join(' and ')}.` : ''}` : 'Grounded in Kolkata.'}
      </p>
      <svg viewBox={`0 0 ${width} ${HEIGHT}`} role="group" aria-label="Pin configuration, one skill per pin">
        <rect x={col} y="14" width={body} height={HEIGHT - 28} className="chip-body" />
        <path d={`M${width / 2 - 16} 14a16 16 0 0 0 32 0`} className="chip-notch" />
        {pins.map((p, i) => {
          const left = i < 13
          const y = TOP + PITCH * (left ? i : 25 - i)
          const on = i === pin
          const lit = group !== null && p.group === group
          return (
            <g
              key={p.name}
              className={`pin${on ? ' on' : ''}${lit ? ' lit' : ''}`}
              tabIndex={0}
              role="button"
              aria-pressed={on}
              aria-label={`Pin ${i + 1}, ${p.name}`}
              onPointerEnter={() => setPin(i)}
              onClick={() => setPin(i)}
              onFocus={() => setPin(i)}
            >
              <rect x={left ? 0 : right} y={y - PITCH / 2} width={col} height={PITCH} className="hit" />
              <rect x={left ? col - leg : right} y={y - 9} width={leg} height="18" className="leg" />
              <text x={left ? col - leg - 8 : right + leg + 8} y={y + 6} textAnchor={left ? 'end' : 'start'}>{p.name}</text>
              <text x={left ? col + 8 : right - 8} y={y + 5} textAnchor={left ? 'start' : 'end'} className="num">{i + 1}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
