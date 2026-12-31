import { useMemo } from 'react'

// Original wallpapers: overlapping sheets of coloured glass. [name, light stops, dark stops]
export const wallpapers: [string, string[], string[]][] = [
  ['Hooghly', ['#dff2ff', '#a9dcff', '#5cb6fb', '#1f86ee', '#0b57cf', '#0a3a9c'], ['#0a1836', '#0d2a63', '#10479c', '#1768cf', '#0d3b8c', '#050f2a']],
  ['Monsoon', ['#e3f6ef', '#a5e4d0', '#4dc4a8', '#128f86', '#0c6473', '#0a4058'], ['#061a1c', '#0a3436', '#0d5755', '#13837a', '#0a4a50', '#04181d']],
  ['Sundown', ['#ffeeda', '#ffc997', '#ff9562', '#f0586a', '#b43482', '#642a7e'], ['#1b0a20', '#451239', '#842350', '#cf4a55', '#6a1c58', '#160720']],
  ['Graphite', ['#f3f5f8', '#d4dae2', '#aab3c0', '#7c8797', '#566173', '#38414f'], ['#0c0e12', '#1b1f27', '#2d343f', '#475160', '#232932', '#08090c']],
]

const W = 1600
const H = 1000
const sheet = (i: number) => {
  const y = 210 + i * 142
  const a = 150 - i * 12
  const s = i * 170
  return `M-50 ${y + a * 0.4}C${240 + s * 0.3} ${y - a * 1.5} ${430 + s * 0.4} ${y + a * 1.7} ${820 + s * 0.1} ${y + a * 0.2}S${1290 - s * 0.2} ${y - a * 1.7} ${W + 50} ${y - a * 0.2}V${H + 50}H-50Z`
}

export default function Wallpaper({ index, dark, id }: { index: number; dark: boolean; id: string }) {
  const colors = wallpapers[index][dark ? 2 : 1]
  const sheets = useMemo(() => [0, 1, 2, 3, 4].map(sheet), [])
  return (
    <svg className="wallpaper" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2=".3" y2="1"><stop stopColor={colors[0]} /><stop offset=".6" stopColor={colors[1]} /></linearGradient>
        {sheets.map((_, i) => (
          <linearGradient key={i} id={`${id}${i}`} x1="0" y1="0" x2="1" y2=".7">
            <stop stopColor={colors[i + 1]} />
            <stop offset=".5" stopColor={colors[Math.max(0, i)]} />
            <stop offset="1" stopColor={colors[i + 1]} />
          </linearGradient>
        ))}
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#fff" stopOpacity="0" /><stop offset=".45" stopColor="#fff" stopOpacity={dark ? 0.45 : 0.95} /><stop offset="1" stopColor="#fff" stopOpacity=".05" /></linearGradient>
        <filter id={`${id}f`} x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="26" /></filter>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}s)`} />
      {sheets.map((d, i) => (
        <g key={i}>
          <path d={d} fill="#000" opacity={dark ? 0.4 : 0.17} filter={`url(#${id}f)`} transform="translate(0 -16)" />
          <path d={d} fill={`url(#${id}${i})`} />
          <path d={d} fill="none" stroke={`url(#${id}e)`} strokeWidth="2.5" />
        </g>
      ))}
    </svg>
  )
}
