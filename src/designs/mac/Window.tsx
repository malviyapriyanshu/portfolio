import { useEffect, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react'
import { useReducedMotion } from '../../hooks'
import { room, useOS, type Side, type Win } from './os'
import Glass from './glass'

const dockSpot = (app: string) => document.querySelector(`[data-dock="${app}"]`)?.getBoundingClientRect()

const EDGES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const

export default function Window({ win, title, minW, minH, chrome, children }: { win: Win; title: string; minW: number; minH: number; chrome: string; children: ReactNode }) {
  const os = useOS()
  const el = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [snap, setSnap] = useState<'left' | 'right' | 'full' | null>(null)
  const [busy, setBusy] = useState(false)
  const [tiles, setTiles] = useState(false)
  const hover = useRef(0)
  const soon = (show: boolean) => {
    clearTimeout(hover.current)
    hover.current = window.setTimeout(() => setTiles(show), show ? 450 : 220)
  }
  const shut = () => {
    clearTimeout(hover.current)
    setTiles(false)
  }
  useEffect(() => () => clearTimeout(hover.current), [])
  const front = os.front === win.app
  const big = !!win.back

  // Fly to and from the Dock.
  const fly = (out: boolean, then?: () => void) => {
    const node = el.current!
    const to = dockSpot(win.app)
    const me = node.getBoundingClientRect()
    if (reduced || !to || !me.width) return then?.()
    const dx = to.left + to.width / 2 - (me.left + me.width / 2)
    const dy = to.top + to.height / 2 - (me.top + me.height / 2)
    const small = { transform: `translate(${dx}px, ${dy}px) scale(${to.width / me.width}, ${to.height / me.height})`, opacity: 0, borderRadius: '80px' }
    const mid = { transform: `translate(${dx * 0.45}px, ${dy * 0.3}px) scale(.55, .8)`, opacity: 1, offset: 0.5 }
    const full = { transform: 'none', opacity: 1 }
    const run = node.animate(out ? [full, mid, small] : [small, mid, full], { duration: out ? 380 : 420, easing: 'cubic-bezier(.3,.7,.2,1)' })
    if (then) run.onfinish = then
  }
  const wasMin = useRef(win.min)
  useEffect(() => {
    if (wasMin.current && !win.min) fly(false)
    wasMin.current = win.min
  }, [win.min])
  useEffect(() => {
    if (!reduced) el.current!.animate([{ transform: 'scale(.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.15)' })
    // Search may already be open and taking keystrokes.
    if (!document.querySelector('.search')) el.current!.focus({ preventScroll: true })
  }, [])

  const minimize = () => fly(true, () => os.minimize(win.app))
  const close = () => {
    if (reduced) return os.close(win.app)
    el.current!.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.94)', opacity: 0 }], { duration: 150, fill: 'forwards' }).onfinish = () => os.close(win.app)
  }

  const track = (e: PE, onMove: (dx: number, dy: number, ev: PointerEvent) => void, onEnd?: () => void) => {
    const { clientX, clientY } = e
    setBusy(true)
    const move = (ev: PointerEvent) => onMove(ev.clientX - clientX, ev.clientY - clientY, ev)
    const end = () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', end)
      removeEventListener('pointercancel', end)
      setBusy(false)
      onEnd?.()
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
  }

  const drag = (e: PE) => {
    if (os.small || e.button || (e.target as Element).closest('button, a, input, textarea, select, label, [data-nodrag]')) return
    e.preventDefault()
    let { x, y } = win
    let side: typeof snap = null
    let loose = !win.back
    track(
      e,
      (dx, dy, ev) => {
        if (!loose) {
          if (Math.hypot(dx, dy) < 6) return
          // Pulling a tiled window away gives it its old size back, under the pointer.
          loose = true
          const b = win.back!
          x = e.clientX - b.w * ((e.clientX - win.x) / win.w)
          y = win.y
          os.move(win.app, { w: b.w, h: b.h, back: null })
        }
        os.move(win.app, { x: x + dx, y: Math.max(room(os.settings).y - 4, y + dy) })
        side = ev.clientX < 10 ? 'left' : ev.clientX > innerWidth - 10 ? 'right' : ev.clientY < 8 ? 'full' : null
        setSnap(side)
      },
      () => {
        setSnap(null)
        if (side === 'full') os.zoom(win.app)
        else if (side) os.tile(win.app, side)
      },
    )
  }

  const resize = (e: PE, edge: string) => {
    e.preventDefault()
    e.stopPropagation()
    os.focus(win.app)
    const { x, y, w, h } = win
    track(e, (dx, dy) => {
      const nw = Math.max(minW, edge.includes('e') ? w + dx : edge.includes('w') ? w - dx : w)
      const nh = Math.max(minH, edge.includes('s') ? h + dy : edge.includes('n') ? h - dy : h)
      os.move(win.app, { w: nw, h: nh, x: edge.includes('w') ? x + w - nw : x, y: edge.includes('n') ? Math.max(room(os.settings).y, y + h - nh) : y, back: null })
    })
  }

  const r = room(os.settings)
  return (
    <>
      {snap && <div className="snap" style={{ left: snap === 'right' ? r.x + r.w / 2 : r.x, top: r.y, width: snap === 'full' ? r.w : r.w / 2, height: r.h, zIndex: win.z }} />}
      {tiles && (
        <div className="tiler" style={{ left: win.x + 12, top: win.y + 44, zIndex: 7900 }} onPointerEnter={() => soon(true)} onPointerLeave={() => soon(false)}>
          <Glass radius={14} bend={20}>
            <p>Move &amp; Resize</p>
            <div>
              {(['left', 'right', 'top', 'bottom'] as Side[]).map((side) => <button key={side} aria-label={`Tile ${side}`} title={`Tile ${side}`} onClick={() => { shut(); os.tile(win.app, side) }}><i className={side} /></button>)}
              <button aria-label="Fill" title="Fill" onClick={() => { shut(); if (!win.back) os.zoom(win.app) }}><i className="fill" /></button>
            </div>
          </Glass>
        </div>
      )}
      <div
        ref={el}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        data-app={win.app}
        className={`window ${chrome}${front ? ' front' : ''}${busy ? ' busy' : ''}${big ? ' big' : ''}`}
        style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z, visibility: win.min ? 'hidden' : undefined }}
        onPointerDown={(e) => {
          if (!front) os.focus(win.app)
          drag(e)
        }}
        onDoubleClick={(e) => {
          if (!os.small && (e.target as Element).closest('.titlebar') && !(e.target as Element).closest('button, a, input')) os.zoom(win.app)
        }}
      >
        <div className="lights" data-nodrag>
          <button className="red" aria-label={`Close ${title}`} onClick={close}><svg viewBox="0 0 12 12"><path d="m3.6 3.6 4.8 4.8m0-4.8-4.8 4.8" /></svg></button>
          <button className="yellow" aria-label={`Minimize ${title}`} onClick={minimize}><svg viewBox="0 0 12 12"><path d="M2.8 6h6.4" /></svg></button>
          <button className="green" aria-label={`${big ? 'Restore' : 'Zoom'} ${title}`} onClick={() => { shut(); os.zoom(win.app) }} onPointerEnter={(e) => e.pointerType === 'mouse' && !os.small && soon(true)} onPointerLeave={() => soon(false)}><svg viewBox="0 0 12 12"><path d="M3.4 6.2V3.4h2.8M8.6 5.8v2.8H5.8" /></svg></button>
        </div>
        {children}
        {!os.small && EDGES.map((edge) => <i key={edge} className={`edge ${edge}`} onPointerDown={(e) => resize(e, edge)} />)}
      </div>
    </>
  )
}
