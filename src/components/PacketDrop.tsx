import { useEffect, useRef, useState } from 'react'
import { links } from '../data'
import { useReducedMotion } from '../hooks'

const CELLS = 96
const LIMIT = 100 * 1024 * 1024

type State =
  | { step: 'idle' }
  | { step: 'sending'; name: string; sent: number }
  | { step: 'done'; name: string; size: number; hash: string; ok: boolean }
  | { step: 'error'; message: string }

const sha256 = async (data: BufferSource) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map((b) => b.toString(16).padStart(2, '0')).join('')

const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`)

export default function PacketDrop() {
  const [state, setState] = useState<State>({ step: 'idle' })
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const run = useRef(0)
  const reduced = useReducedMotion()
  useEffect(() => () => void run.current++, [])

  const send = async (file: File) => {
    const id = ++run.current
    if (file.size > LIMIT) return setState({ step: 'error', message: 'That’s over 100 MB, too much for a browser tab. The real app takes up to 10 GB.' })
    if (!file.size) return setState({ step: 'error', message: 'That file is empty. Try one with something in it.' })
    try {
      // Really chunk, copy and reassemble the file, then compare both hashes.
      const source = new Uint8Array(await file.arrayBuffer())
      const copy = new Uint8Array(source.length)
      const chunk = Math.ceil(source.length / CELLS)
      for (let i = 0; i < CELLS; i++) {
        if (id !== run.current) return
        copy.set(source.subarray(i * chunk, (i + 1) * chunk), Math.min(i * chunk, source.length))
        setState({ step: 'sending', name: file.name, sent: i + 1 })
        if (!reduced) await new Promise((r) => setTimeout(r, 16))
      }
      const [a, b] = await Promise.all([sha256(source), sha256(copy)])
      if (id === run.current) setState({ step: 'done', name: file.name, size: file.size, hash: b, ok: a === b })
    } catch {
      if (id === run.current) setState({ step: 'error', message: 'Your browser couldn’t read that. Drop a single file, not a folder.' })
    }
  }

  const sent = state.step === 'sending' ? state.sent : state.step === 'done' ? CELLS : 0

  return (
    <article className="project drop">
      <div className="project-text">
        <h3>PacketDrop</h3>
        <p className="lede">Send files of up to 10 GB between your own devices over Wi-Fi. No cloud involved.</p>
        <p>
          Files stream in chunks through Spring Boot, progress arrives live over WebSockets, and SHA-256 checks that what landed is what left. Devices find
          each other with mDNS or a QR code, across Mac, Android and iPhone. In testing, a 3 GB upload took 10–15 seconds.
        </p>
        <p className="stack">Spring Boot, React, TypeScript, WebSockets, mDNS</p>
        <a className="btn" href={links.packetdrop} target="_blank" rel="noreferrer">PacketDrop on GitHub</a>
      </div>
      <div
        className={`dropzone${over ? ' over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          const f = e.dataTransfer.files[0]
          if (f) send(f)
        }}
      >
        <div className="chunks" aria-hidden="true">
          {Array.from({ length: CELLS }, (_, i) => (
            <i key={i} className={i < sent ? 'on' : ''} />
          ))}
        </div>
        <div className="drop-status" aria-live="polite">
          {state.step === 'idle' && <p><strong>Drop a file here.</strong> It gets chunked, reassembled and hashed in this tab, and goes nowhere else.</p>}
          {state.step === 'sending' && <p><strong>Sending {state.name}</strong></p>}
          {state.step === 'error' && <p><strong>Didn’t send.</strong> {state.message}</p>}
          {state.step === 'done' && (
            <>
              <p><strong>{state.ok ? 'Hashes match.' : 'Hashes differ.'}</strong> {state.name}, {bytes(state.size)}</p>
              <code>{state.hash}</code>
            </>
          )}
        </div>
        <div className="drop-actions">
          <button className="btn" onClick={() => input.current?.click()}>Choose a file</button>
          <button
            className="btn ghost"
            onClick={async () => {
              try {
                const res = await fetch(links.resume)
                if (!res.ok) throw new Error()
                await send(new File([await res.blob()], 'Priyanshu_Resume.pdf'))
              } catch {
                setState({ step: 'error', message: 'Couldn’t load the resume. Choose a file instead.' })
              }
            }}
          >
            Try it with my resume
          </button>
        </div>
        <input
          ref={input}
          type="file"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) send(f)
            e.target.value = ''
          }}
        />
      </div>
    </article>
  )
}
