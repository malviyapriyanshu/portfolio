import { useId, type ReactNode } from 'react'
import { useOS, type AppId } from './os'

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

// Original glyphs on layered glass tiles: [top colour, bottom colour, artwork].
const art: Record<AppId, [string, string, ReactNode]> = {
  finder: ['#6cc4ff', '#0a6cf0', <><path d="M13 21a4 4 0 0 1 4-4h9l5 5h16a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill="#fff" opacity=".6" /><path d="M13 29h38v14a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill="#fff" /><path d="M25 35v3M39 35v3M26 42c4 2.6 8 2.6 12 0" stroke="#0a6cf0" strokeWidth="2.4" {...line} /></>],
  about: ['#5b6270', '#1f232c', <path d="M24 48V17h11a9 9 0 0 1 0 18H24" stroke="#fff" strokeWidth="6" {...line} />],
  notes: ['#fff', '#eceef2', <><path d="M0 0h64v19H0z" fill="#ffc933" /><path d="M14 29h36M14 38h36M14 47h22" stroke="#9aa0aa" strokeWidth="3" {...line} /></>],
  skills: ['#9a8cff', '#5436d6', <g fill="#fff">{[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={14.5 + c * 12.5} y={14.5 + r * 12.5} width="10" height="10" rx="3" opacity={(r + c) % 2 ? 0.62 : 1} />))}</g>],
  packetdrop: ['#5ff0c0', '#06977f', <><path d="M32 13v23M22.5 27.5 32 37l9.5-9.5" stroke="#fff" strokeWidth="5" {...line} /><path d="M14 38v7a5 5 0 0 0 5 5h26a5 5 0 0 0 5-5v-7" stroke="#fff" strokeWidth="5" {...line} opacity=".65" /></>],
  chapter: ['#ffb45e', '#ee5a1c', <><path d="M32 20c-5-4-11-5-18-4v28c7-1 13 0 18 4z" fill="#fff" /><path d="M32 20c5-4 11-5 18-4v28c-7-1-13 0-18 4z" fill="#fff" opacity=".62" /></>],
  browser: ['#f5f8ff', '#c9d9f5', <><circle cx="32" cy="32" r="20" fill="#1b7cf2" /><path d="M12.5 32h39M32 12c8 6 8 34 0 40M32 12c-8 6-8 34 0 40" stroke="#fff" strokeWidth="2" opacity=".5" {...line} /><path d="m43 21-7.5 14.5L21 43l7.5-14.5z" fill="#fff" /><path d="M43 21 28.5 28.5l7 7z" fill="#ff5148" /></>],
  terminal: ['#4a4f58', '#121418', <><path d="m16 21 9 9-9 9" stroke="#6df29a" strokeWidth="4.5" {...line} /><path d="M31 42h16" stroke="#fff" strokeWidth="4.5" {...line} /></>],
  mail: ['#63c8ff', '#0b63ea', <><rect x="12" y="18" width="40" height="28" rx="6" fill="#fff" /><path d="m15 22 14 12a5 5 0 0 0 6 0l14-12" stroke="#0b63ea" strokeWidth="3" {...line} /></>],
  preview: ['#ffffff', '#dfe4ec', <><rect x="17" y="11" width="30" height="40" rx="4" fill="#fff" stroke="#b9c0cc" strokeWidth="1.5" /><path d="M23 20h12M23 27h18M23 33h18M23 39h11" stroke="#8b93a1" strokeWidth="2.6" {...line} /><circle cx="43" cy="44" r="9" fill="#0a7cff" /><path d="M43 39.5v8M39.5 44.5 43 48l3.5-3.5" stroke="#fff" strokeWidth="2.4" {...line} /></>],
  settings: ['#a9afb9', '#5d636e', <><g fill="#fff">{Array.from({ length: 8 }, (_, i) => <rect key={i} x="29" y="11" width="6" height="12" rx="2.5" transform={`rotate(${i * 45} 32 32)`} />)}</g><circle cx="32" cy="32" r="12" stroke="#fff" strokeWidth="6" fill="none" /></>],
  trash: ['#e8ecf2', '#aeb7c4', <><path d="M19 23h26l-2.5 25a4 4 0 0 1-4 3.5h-13a4 4 0 0 1-4-3.5z" fill="#fff" /><path d="M15 20h34M27 20v-4h10v4M28 30l1 14M36 30l-1 14" stroke="#66707f" strokeWidth="3" {...line} /></>],
}

/** Documents and folders aren't tiles, so they are drawn whole. */
const things = {
  folder: (u: string) => (
    <>
      <defs>
        <linearGradient id={`${u}a`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#2f9bea" /><stop offset="1" stopColor="#1b7fd6" /></linearGradient>
        <linearGradient id={`${u}b`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#7dcbfb" /><stop offset="1" stopColor="#3ba3f0" /></linearGradient>
      </defs>
      <path d="M4 16a5 5 0 0 1 5-5h13c2 0 3 .6 4.3 2l2 2H55a5 5 0 0 1 5 5v27a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill={`url(#${u}a)`} />
      <path d="M4 25a5 5 0 0 1 5-5h46a5 5 0 0 1 5 5v22a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill={`url(#${u}b)`} />
      <path d="M5 25a4.5 4.5 0 0 1 4.5-4.300h45A4.5 4.5 0 0 1 59 25" fill="none" stroke="#fff" strokeOpacity=".75" />
    </>
  ),
  pdf: () => (
    <>
      <path d="M15 4h24l12 12v40a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#fff" stroke="#c3c9d3" />
      <path d="M39 4v8a4 4 0 0 0 4 4h8z" fill="#dfe4ec" />
      <path d="M22 17h11M18 23h26M18 28h26M18 33h20M18 38h26M18 43h15" stroke="#b3bac6" strokeWidth="2" {...line} />
      <text x="31" y="55" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#e5484d" fontFamily="inherit">PDF</text>
    </>
  ),
}
export type IconId = AppId | 'apps' | keyof typeof things

const launcher: [string, string, ReactNode] = ['#f4f6fa', '#d3dae6', <g key="g">{['#ff6257', '#ffb52e', '#33c759', '#2f9bff', '#8b5cf6', '#ff5c93', '#22c3c9', '#ff8a34', '#5b6270'].map((c, i) => <rect key={c} x={14 + (i % 3) * 13} y={14 + Math.floor(i / 3) * 13} width="10" height="10" rx="3" fill={c} />)}</g>]

export default function Icon({ id }: { id: IconId }) {
  const uid = useId()
  const { settings } = useOS()
  if (id === 'folder' || id === 'pdf') return <svg className="icon" viewBox="0 0 64 64" aria-hidden="true">{things[id](uid)}</svg>
  const [top, bottom, glyph] = id === 'apps' ? launcher : art[id]
  // Rounded rectangle with continuous corners.
  const tile = 'M20 2H44C56.5 2 62 7.5 62 20V44C62 56.5 56.5 62 44 62H20C7.5 62 2 56.5 2 44V20C2 7.5 7.5 2 20 2Z'
  return (
    <svg className={`icon tile-${settings.icons}`} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}a`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
        <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".9" /><stop offset=".3" stopColor="#fff" stopOpacity=".15" /><stop offset=".7" stopColor="#fff" stopOpacity=".05" /><stop offset="1" stopColor="#fff" stopOpacity=".5" /></linearGradient>
        <clipPath id={`${uid}c`}><path d={tile} /></clipPath>
      </defs>
      <g clipPath={`url(#${uid}c)`}>
        <rect className="base" width="64" height="64" fill={`url(#${uid}a)`} />
        <rect className="shade" width="64" height="64" />
        <g className="glyph">{glyph}</g>
      </g>
      <path d={tile} fill="none" stroke={`url(#${uid}b)`} strokeWidth="1.2" />
    </svg>
  )
}
