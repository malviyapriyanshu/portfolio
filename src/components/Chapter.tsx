import { useState } from 'react'
import { cards, links } from '../data'

export default function Chapter() {
  const [deck, setDeck] = useState(() => cards.map((_, i) => i))
  const [flipped, setFlipped] = useState(false)
  const card = cards[deck[0]]

  const answer = (knew: boolean) => {
    setFlipped(false)
    setDeck(([first, ...rest]) => (knew ? rest : [...rest, first]))
  }

  return (
    <article className="project chapter">
      <div className="project-text">
        <h3>Chapter</h3>
        <p className="lede">An Android reader that quizzes you on what you just read, and works offline.</p>
        <p>
          It imports EPUB, TXT and PDF, makes spaced-repetition flashcards, searches by meaning with on-device RAG, and has a Socratic tutor. Five testers keep
          telling me what to fix.
        </p>
        <p className="stack">Kotlin, Jetpack Compose, on-device RAG</p>
        <a className="btn" href={links.chapter} target="_blank" rel="noreferrer">Chapter on GitHub</a>
      </div>
      <div className="deck">
        {card ? (
          <>
            <div className="stackwrap">
              {deck.length > 2 && <div className="under u2" />}
              {deck.length > 1 && <div className="under u1" />}
              <button key={deck[0]} className={`flash${flipped ? ' flipped' : ''}`} onClick={() => setFlipped((f) => !f)}>
                <span className="face front" aria-hidden={flipped}>
                  <span>{card.q}</span>
                  <small>Tap to flip</small>
                </span>
                <span className="face back" aria-hidden={!flipped}>
                  <span>{card.a}</span>
                </span>
              </button>
            </div>
            <div className="deck-actions">
              <button className="btn ghost" disabled={!flipped} onClick={() => answer(false)}>Ask me again</button>
              <button className="btn" disabled={!flipped} onClick={() => answer(true)}>Got it</button>
            </div>
            <p className="deck-left">{deck.length} left in the deck</p>
          </>
        ) : (
          <div className="deck-done">
            <p>Deck cleared. You now know enough to interview me.</p>
            <button className="btn" onClick={() => setDeck(cards.map((_, i) => i))}>Start over</button>
          </div>
        )}
      </div>
    </article>
  )
}
