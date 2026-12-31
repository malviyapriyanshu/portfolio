import { useEffect, useId, useRef, type HTMLAttributes } from 'react'

// Only Chromium can bend the backdrop through an SVG filter. Everyone else gets frosted glass.
const canBend = typeof navigator !== 'undefined' && 'userAgentData' in navigator

/** A displacement map for a rounded slab: flat in the middle, bending hard at the rim. */
function rim(w: number, h: number, radius: number, band: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  const img = g.createImageData(w, h)
  const r = Math.min(radius, w / 2, h / 2)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2
      const py = y + 0.5 - h / 2
      const qx = Math.abs(px) - (w / 2 - r)
      const qy = Math.abs(py) - (h / 2 - r)
      const inside = r - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0))
      const k = Math.max(0, 1 - inside / band) ** 2
      let nx = 0
      let ny = 0
      if (qx > 0 && qy > 0) {
        const d = Math.hypot(qx, qy) || 1
        nx = (qx / d) * Math.sign(px)
        ny = (qy / d) * Math.sign(py)
      } else if (qx > qy) nx = Math.sign(px)
      else ny = Math.sign(py)
      const i = (y * w + x) * 4
      img.data[i] = 128 - nx * k * 127
      img.data[i + 1] = 128 - ny * k * 127
      img.data[i + 2] = 128
      img.data[i + 3] = 255
    }
  g.putImageData(img, 0, 0)
  return c.toDataURL()
}

type Props = HTMLAttributes<HTMLDivElement> & { radius: number; bend?: number }

/** Liquid Glass: blurs what is behind it and refracts it around the edge. */
export default function Glass({ radius, bend = 46, className = '', children, ...rest }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const pane = useRef<HTMLDivElement>(null)
  const image = useRef<SVGFEImageElement>(null)
  const id = `lens${useId().replace(/[^a-z0-9]/gi, '')}`

  useEffect(() => {
    if (!canBend) return
    let timer = 0
    const build = () => {
      if (!box.current) return
      const w = Math.round(box.current.offsetWidth)
      const h = Math.round(box.current.offsetHeight)
      if (!w || !h) return
      const el = image.current!
      el.setAttribute('href', rim(w, h, radius, Math.min(26, h / 2)))
      el.setAttribute('width', `${w}`)
      el.setAttribute('height', `${h}`)
      pane.current!.style.setProperty('--lens', `url(#${id})`)
    }
    build()
    const ro = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = window.setTimeout(build, 140)
    })
    ro.observe(box.current!)
    return () => {
      clearTimeout(timer)
      ro.disconnect()
    }
  }, [id, radius])

  return (
    <div ref={box} className={`glass ${className}`} style={{ borderRadius: radius }} {...rest}>
      <div ref={pane} className="pane" />
      {canBend && (
        <svg className="lens" aria-hidden="true">
          <filter id={id} x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage ref={image} x="0" y="0" preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={bend} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  )
}
