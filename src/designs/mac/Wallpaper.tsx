// Original wallpapers: overlapping sheets of coloured glass. [name, light stops, dark stops]
export const wallpapers: [string, string[], string[]][] = [
  ['Hooghly', ['#3f97e8', '#6cc0fb', '#3a9cf6', '#1579ea', '#0b5ad2', '#0a44b0'], ['#081428', '#12305f', '#1450a4', '#1a6fd8', '#0e4196', '#06163a']],
  ['Monsoon', ['#2f9d93', '#66d3ba', '#2fb39f', '#128a86', '#0c6b78', '#0a4f66'], ['#051618', '#0b3a3a', '#0e605c', '#148a80', '#0a4d52', '#04191e']],
  ['Sundown', ['#ec7a5a', '#ffb185', '#fb7f63', '#e2506e', '#ab3383', '#6a2b84'], ['#170919', '#4a143c', '#8c2654', '#d24d57', '#6d1d5a', '#170721']],
  ['Graphite', ['#7f8a9a', '#aeb8c6', '#8490a2', '#647083', '#495467', '#343d4d'], ['#0b0d11', '#1f242d', '#333b48', '#4b5666', '#262c36', '#0a0b0f']],
]

const W = 1600
const H = 1000
const sheets = [
  'M-60 430C230 220 500 640 880 430S1390 40 1660 170V1060H-60Z',
  'M-60 610C210 400 520 780 910 560S1390 220 1660 330V1060H-60Z',
  'M-60 720C280 610 480 900 850 740S1320 340 1660 500V1060H-60Z',
  'M-60 900C260 720 610 1010 990 810S1440 540 1660 650V1060H-60Z',
  'M180 1060C560 900 900 1000 1180 870S1500 740 1660 800V1060Z',
]

export default function Wallpaper({ index, dark, id }: { index: number; dark: boolean; id: string }) {
  const colors = wallpapers[index][dark ? 2 : 1]
  return (
    <svg className="wallpaper" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2=".3" y2="1"><stop stopColor={colors[0]} /><stop offset=".6" stopColor={colors[1]} /></linearGradient>
        {sheets.map((_, i) => (
          <linearGradient key={i} id={`${id}${i}`} x1=".1" y1="0" x2=".55" y2="1">
            <stop stopColor={colors[i + 1]} />
            <stop offset=".3" stopColor={colors[Math.min(5, i + 1)]} stopOpacity=".95" />
            <stop offset="1" stopColor={colors[Math.min(5, i + 2)]} />
          </linearGradient>
        ))}
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#fff" stopOpacity=".1" /><stop offset=".3" stopColor="#fff" stopOpacity=".75" /><stop offset=".6" stopColor="#fff" stopOpacity=".12" /><stop offset=".85" stopColor="#fff" stopOpacity=".6" /><stop offset="1" stopColor="#fff" stopOpacity=".1" /></linearGradient>
        <filter id={`${id}f`} x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="34" /></filter>
        <filter id={`${id}g`} x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="16" /></filter>
        {sheets.map((d, i) => <clipPath key={i} id={`${id}c${i}`}><path d={d} /></clipPath>)}
      </defs>
      <rect width={W} height={H} fill={`url(#${id}s)`} />
      {sheets.map((d, i) => (
        <g key={i}>
          <path d={d} fill="#001030" opacity={dark ? 0.5 : 0.26} filter={`url(#${id}f)`} transform="translate(0 -20)" />
          <path d={d} fill={`url(#${id}${i})`} />
          {/* Light catching the inside of the glass edge. */}
          <g clipPath={`url(#${id}c${i})`} opacity={dark ? 0.42 : 0.8}>
            <path d={d} fill="none" stroke={`url(#${id}e)`} strokeWidth="60" filter={`url(#${id}g)`} />
            <path d={d} fill="none" stroke={`url(#${id}e)`} strokeWidth="2" />
          </g>
        </g>
      ))}
    </svg>
  )
}
