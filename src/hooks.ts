import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { links } from './data'

const query = '(prefers-reduced-motion: reduce)'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const mq = matchMedia(query)
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

/** Runs `frame(dt)` every animation frame, only while the element is on screen. */
export function useVisibleFrame(ref: RefObject<Element | null>, frame: (dt: number) => void, enabled = true) {
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      // A frame's timestamp can predate `last`, so never let time run backwards.
      frame(Math.min(Math.max(now - last, 0) / 1000, 0.05))
      last = now
      raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf)
      if (entry.isIntersecting) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      }
    })
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [ref, frame, enabled])
}

export function useCopyEmail() {
  const [label, setLabel] = useState('Copy email')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(links.email)
      setLabel('Copied')
    } catch {
      setLabel('Couldn’t copy')
    }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setLabel('Copy email'), 2500)
  }
  return { label, copy }
}

export const CHUNKS = 48
const LIMIT = 100 * 1024 * 1024

export type FileCheck =
  | { step: 'idle' }
  | { step: 'sending'; name: string; sent: number }
  | { step: 'done'; name: string; size: string; hash: string; ok: boolean }
  | { step: 'error'; message: string }

const sha256 = async (data: BufferSource) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map((b) => b.toString(16).padStart(2, '0')).join('')

const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`)

/** PacketDrop in miniature: really chunks, copies and reassembles a file in the tab, then compares hashes. */
export function useFileCheck() {
  const [state, setState] = useState<FileCheck>({ step: 'idle' })
  const run = useRef(0)
  useEffect(() => () => void run.current++, [])

  const send = useCallback(async (file: File) => {
    const id = ++run.current
    if (file.size > LIMIT) return setState({ step: 'error', message: 'That’s over 100 MB, too much for a browser tab. The real app takes up to 10 GB.' })
    if (!file.size) return setState({ step: 'error', message: 'That file is empty. Try one with something in it.' })
    try {
      const source = new Uint8Array(await file.arrayBuffer())
      const copy = new Uint8Array(source.length)
      const chunk = Math.ceil(source.length / CHUNKS)
      for (let i = 0; i < CHUNKS; i++) {
        if (id !== run.current) return
        copy.set(source.subarray(i * chunk, (i + 1) * chunk), Math.min(i * chunk, source.length))
        setState({ step: 'sending', name: file.name, sent: i + 1 })
        await new Promise((r) => setTimeout(r, 28))
      }
      const [a, b] = await Promise.all([sha256(source), sha256(copy)])
      if (id === run.current) setState({ step: 'done', name: file.name, size: bytes(file.size), hash: b, ok: a === b })
    } catch {
      if (id === run.current) setState({ step: 'error', message: 'Your browser couldn’t read that. Drop a single file, not a folder.' })
    }
  }, [])

  const sendResume = useCallback(async () => {
    try {
      const res = await fetch(links.resume)
      if (!res.ok) throw new Error()
      await send(new File([await res.blob()], 'Priyanshu_Resume.pdf'))
    } catch {
      setState({ step: 'error', message: 'Couldn’t load the resume. Choose a file instead.' })
    }
  }, [send])

  return { state, send, sendResume }
}
