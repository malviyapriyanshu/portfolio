import { receipt } from '../data'

export default function Receipt() {
  return (
    <section className="till" id="work" aria-labelledby="work-h">
      <div className="till-side">
        <h2 id="work-h">My job, itemized.</h2>
        <p>I build software for shops, so here is my experience as a receipt. Keep scrolling, it’s still printing.</p>
      </div>
      <div className="till-machine">
        <article className="paper">
          <header>
            <h3>Tata Consultancy Services</h3>
            <p>Software Engineer</p>
            <p>Backend / Full-Stack Engineering</p>
            <p>Kolkata, India</p>
            <p>July 2024 – Present</p>
          </header>
          <ul>
            {receipt.map((r) => (
              <li key={r.item}>
                <div className="line">
                  <strong>{r.item}</strong>
                  <i aria-hidden="true" />
                  <b>{r.price}</b>
                </div>
                <p>{r.note}</p>
              </li>
            ))}
          </ul>
          <dl>
            <div>
              <dt>Production defects fixed</dt>
              <dd>50+</dd>
            </div>
            <div className="total">
              <dt>Reopened</dt>
              <dd>0</dd>
            </div>
          </dl>
          <footer>
            <p>No returns so far.</p>
            <div className="barcode" aria-hidden="true" />
          </footer>
        </article>
        <div className="slot" aria-hidden="true">
          <span />
        </div>
      </div>
    </section>
  )
}
