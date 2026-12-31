import { useRef, useState } from 'react'
import { CHUNKS, type FileCheck } from './hooks'

type Props = { state: FileCheck; send: (f: File) => void; sendResume: () => void }

/** The working part of the PacketDrop demo. Each design styles it. */
export default function FileDrop({ state, send, sendResume }: Props) {
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const sent = state.step === 'sending' ? state.sent : state.step === 'done' ? CHUNKS : 0
  return (
    <div
      className={`filedrop${over ? ' over' : ''}`}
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
        {Array.from({ length: CHUNKS }, (_, i) => (
          <i key={i} className={i < sent ? 'on' : ''} />
        ))}
      </div>
      <div className="filedrop-status" aria-live="polite">
        {state.step === 'idle' && <p><strong>Try it: drop a file here.</strong> It’s chunked, reassembled and hashed in this tab, and goes nowhere else.</p>}
        {state.step === 'sending' && <p><strong>Sending {state.name}</strong></p>}
        {state.step === 'error' && <p><strong>Didn’t send.</strong> {state.message}</p>}
        {state.step === 'done' && (
          <>
            <p><strong>{state.ok ? 'Hashes match.' : 'Hashes differ.'}</strong> {state.name}, {state.size}</p>
            <code>{state.hash}</code>
          </>
        )}
      </div>
      <div className="filedrop-actions">
        <button className="btn" onClick={() => input.current?.click()}>Choose a file</button>
        <button className="btn ghost" onClick={sendResume}>Try it with my resume</button>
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
  )
}
