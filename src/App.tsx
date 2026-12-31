import { lazy, Suspense, useEffect, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'

type View = LazyExoticComponent<ComponentType<{ picker: ReactNode }>>

// `ownBar` designs draw their own top bar and place the picker in it.
const designs: { name: string; View: View; ownBar?: boolean }[] = [
  { name: 'Star Atlas', View: lazy(() => import('./designs/atlas/Atlas')) },
  { name: 'Desktop', View: lazy(() => import('./designs/mac/Mac')), ownBar: true },
  { name: 'Datasheet', View: lazy(() => import('./designs/datasheet/Datasheet')) },
]

const sections = [
  ['Work', '#work'],
  ['Projects', '#projects'],
  ['Skills', '#skills'],
  ['Contact', '#contact'],
]

/** ?design=2 in the address opens that design, so each one can be shared as a link. */
function initial() {
  const n = Number(new URLSearchParams(location.search).get('design'))
  return n >= 1 && n <= designs.length ? n - 1 : 0
}

export default function App() {
  const [active, setActive] = useState(initial)
  const { View, ownBar } = designs[active]

  useEffect(() => {
    document.documentElement.dataset.design = String(active + 1)
  }, [active])

  const pick = (i: number) => {
    if (i === active) return
    const url = new URL(location.href)
    url.searchParams.set('design', String(i + 1))
    url.hash = ''
    history.replaceState(null, '', url)
    scrollTo({ top: 0, behavior: 'instant' })
    setActive(i)
  }

  const picker = (
    <div className="picker" role="group" aria-label="Choose a design">
      {designs.map((d, i) => (
        <button key={d.name} aria-pressed={i === active} title={d.name} onClick={() => pick(i)}>
          Design {i + 1}
        </button>
      ))}
    </div>
  )

  return (
    <>
      {!ownBar && (
        <header className="bar">
          {picker}
          <nav aria-label="Sections">
            {sections.map(([label, href]) => (
              <a key={href} href={href}>{label}</a>
            ))}
          </nav>
        </header>
      )}
      <Suspense fallback={<div className="loading" role="status">Loading</div>}>
        <View key={active} picker={picker} />
      </Suspense>
    </>
  )
}
