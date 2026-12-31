import { useState } from 'react'
import { groups, skills, usedIn, type Group } from '../../data'
import { useReducedMotion } from '../../hooks'

export const lineColor: Record<Group, string> = {
  Languages: '#ff5a4f',
  Backend: '#ffc72c',
  Frontend: '#4aa8ff',
  Data: '#2fc47c',
  'Tools & AI': '#d98cf0',
}

const paths: Record<Group, string> = {
  Languages: 'M130 110H425L795 480H1020',
  Backend: 'M90 300H1020',
  Frontend: 'M650 110H830L1020 300V480',
  Data: 'M240 110V430L310 500H420',
  'Tools & AI': 'M485 300V500L545 560H1110',
}

type Anchor = 'start' | 'middle' | 'end'
// name: [x, y, label dx, label dy, anchor, interchange?]
const stations: Record<string, [number, number, number, number, Anchor, boolean?]> = {
  SQL: [240, 110, 0, -24, 'middle', true],
  Java: [505, 190, 20, -4, 'start'],
  'Spring Boot': [615, 300, 18, -18, 'start', true],
  JavaScript: [880, 480, 0, 34, 'middle'],
  TypeScript: [1020, 480, 22, 6, 'start', true],
  Flask: [105, 300, 0, 34, 'middle'],
  'REST APIs': [240, 300, -18, -18, 'end', true],
  RabbitMQ: [370, 300, 0, -22, 'middle'],
  Microservices: [485, 300, 0, -24, 'middle', true],
  'Spring Batch': [745, 300, 0, 34, 'middle'],
  'Spring Security': [885, 300, 0, 34, 'middle'],
  WebSockets: [1020, 300, 22, 6, 'start', true],
  HTML5: [665, 110, 0, -22, 'middle'],
  CSS3: [780, 110, 0, -22, 'middle'],
  'React.js': [925, 205, 20, -2, 'start'],
  Redux: [1020, 390, 20, 6, 'start'],
  'MS SQL Server': [240, 205, -20, 6, 'end'],
  PostgreSQL: [240, 400, -20, 6, 'end'],
  Redis: [420, 500, 0, 34, 'middle'],
  'Clean Architecture': [485, 410, 20, 6, 'start'],
  Git: [600, 560, 0, 34, 'middle'],
  'C#/.NET': [705, 560, 0, 34, 'middle'],
  RAG: [810, 560, 0, 34, 'middle'],
  LLMs: [905, 560, 0, 34, 'middle'],
  'Root Cause Analysis': [1070, 560, 0, 34, 'middle'],
}

const routes = Object.keys(usedIn)

export default function LineMap() {
  const [route, setRoute] = useState<string | null>(null)
  const reduced = useReducedMotion()
  const lit = (name: string) => !route || usedIn[route].includes(name)

  return (
    <>
      <div className="routes" role="group" aria-label="Show the skills used in">
        <span>Where I used them:</span>
        {[null, ...routes].map((r) => (
          <button key={r ?? 'all'} aria-pressed={route === r} onClick={() => setRoute(r)}>{r ?? 'Whole network'}</button>
        ))}
      </div>

      <svg className="map" viewBox="0 60 1200 560" role="img" aria-label="Metro map of skills. The same information follows as a list.">
        {groups.map((g, i) => (
          <g key={g}>
            <path d={paths[g]} fill="none" stroke={lineColor[g]} strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" opacity={route ? 0.35 : 1} />
            {!reduced && (
              <rect x="-15" y="-4.5" width="30" height="9" rx="4.5" fill="#111315">
                <animateMotion dur={`${13 + i * 2}s`} repeatCount="indefinite" rotate="auto" path={paths[g]} keyPoints="0;1;1;0;0" keyTimes="0;0.46;0.5;0.96;1" calcMode="linear" />
              </rect>
            )}
          </g>
        ))}
        {Object.entries(stations).map(([name, [x, y, dx, dy, anchor, change]]) => (
          <g key={name} className={`station${lit(name) ? '' : ' dim'}${route && lit(name) ? ' lit' : ''}`}>
            <circle cx={x} cy={y} r={change ? 13 : 8.5} />
            <text x={x + dx} y={y + dy} textAnchor={anchor}>{name}</text>
          </g>
        ))}
      </svg>

      <ul className="lines">
        {groups.map((g) => (
          <li key={g} style={{ '--line': lineColor[g] } as React.CSSProperties}>
            <h3>{g}</h3>
            <ol>
              {skills[g].map((s) => (
                <li key={s} className={lit(s) ? '' : 'dim'}>{s}</li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
    </>
  )
}
