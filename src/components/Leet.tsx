import { links } from '../data'

const cells = Array.from({ length: 575 }, (_, i) => (i < 77 ? 'hard' : i < 377 ? 'medium' : 'rest'))

export default function Leet() {
  return (
    <section className="leet" aria-labelledby="leet-h">
      <div className="leet-text">
        <h2 id="leet-h">575 LeetCode problems. Here’s every one.</h2>
        <ul className="key">
          <li><i className="hard" />77 hard</li>
          <li><i className="medium" />300 medium</li>
          <li><i className="rest" />The rest</li>
        </ul>
        <p>Peak contest rating 1,525, over 31+ contests.</p>
        <a className="btn" href={links.leetcode} target="_blank" rel="noreferrer">Let_MeCODE on LeetCode</a>
      </div>
      <div className="cells" aria-hidden="true">
        {cells.map((c, i) => (
          <i key={i} className={c} />
        ))}
      </div>
    </section>
  )
}
