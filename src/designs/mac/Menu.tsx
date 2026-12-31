import type { CSSProperties } from 'react'
import Glass from './glass'
import { Sym, type SymName } from './sym'

/** No action means the item is greyed out, as on a Mac. */
export type Item = { label: string; act?: () => void; sym?: SymName; keys?: string; on?: boolean } | null

export default function Menu({ items, onDone, style }: { items: Item[]; onDone: () => void; style?: CSSProperties }) {
  return (
    <div
      className="menu-pop"
      style={style}
      onKeyDown={(e) => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
        if (!step) return
        e.preventDefault()
        const all = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')]
        all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length].focus()
      }}
    >
      <Glass radius={13} bend={20} role="menu">
        {items.map((it, i) =>
          it ? (
            <button key={i} role="menuitem" disabled={!it.act} onClick={() => { onDone(); it.act!() }}>
              <span className="lead">{it.on ? <Sym n="check" /> : it.sym && <Sym n={it.sym} />}</span>
              <span>{it.label}</span>
              {it.keys && <kbd>{it.keys}</kbd>}
            </button>
          ) : (
            <hr key={i} />
          ),
        )}
      </Glass>
    </div>
  )
}
