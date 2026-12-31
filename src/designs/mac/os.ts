import { createContext, useContext } from 'react'

export type AppId = 'finder' | 'about' | 'notes' | 'skills' | 'packetdrop' | 'chapter' | 'browser' | 'terminal' | 'mail' | 'preview' | 'settings' | 'trash'

export type Win = {
  app: AppId
  x: number
  y: number
  w: number
  h: number
  z: number
  min: boolean
  /** Where to go back to after zooming or tiling. */
  back: { x: number; y: number; w: number; h: number } | null
  arg?: string
  /** Bumps when the app is asked to show something new. */
  ask: number
}

export type Side = 'left' | 'right' | 'top' | 'bottom'

export type Settings = {
  dark: boolean
  accent: string
  wallpaper: number
  glass: 'clear' | 'tinted'
  magnify: boolean
  dock: number
  bright: number
  volume: number
  wifi: boolean
  focus: boolean
  icons: 'default' | 'dark' | 'clear'
}

export type OS = {
  wins: Win[]
  front: AppId | null
  open: (app: AppId, arg?: string) => void
  close: (app: AppId) => void
  minimize: (app: AppId) => void
  zoom: (app: AppId) => void
  tile: (app: AppId, side: Side) => void
  focus: (app: AppId) => void
  move: (app: AppId, to: Partial<Win>) => void
  settings: Settings
  set: (s: Partial<Settings>) => void
  small: boolean
  power: (p: 'boot' | 'lock' | 'sleep') => void
}

export const Ctx = createContext<OS>(null!)
export const useOS = () => useContext(Ctx)

export const accents = { Blue: '#0a7cff', Purple: '#9a4dd8', Pink: '#e8408f', Red: '#e5484d', Orange: '#e8730c', Green: '#2e9e4f', Graphite: '#6e7278' }

export const BAR = 30
/** The free area between menu bar and Dock. */
export const room = (s: Settings) => ({ x: 8, y: BAR + 6, w: innerWidth - 16, h: innerHeight - BAR - 6 - (innerWidth < 760 ? 86 : s.dock + 28) })

let audio: AudioContext | null = null
/** A short, soft tick, at the volume set in Control Center. */
export function tick(volume: number, pitch = 620) {
  if (!volume) return
  try {
    audio ??= new AudioContext()
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    const t = audio.currentTime
    osc.frequency.setValueAtTime(pitch, t)
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.7, t + 0.09)
    gain.gain.setValueAtTime((volume / 100) * 0.16, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.15)
  } catch {
    // No audio device: stay silent.
  }
}
