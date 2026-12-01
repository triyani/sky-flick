import type { LeaderboardEntry } from '../lib/game.ts'
import Leaderboard from './Leaderboard.tsx'

interface StartScreenProps {
  onStart: () => void
  entries: LeaderboardEntry[]
}

export default function StartScreen({ onStart, entries }: StartScreenProps) {
  return (
    <div className="screen start-screen">
      <p className="eyebrow">Cloud9 Event Booth · Mini Game</p>
      <h1 className="title">
        Sky<span className="title-accent"> Flick</span>
      </h1>
      <p className="tagline">
        Targets pop up in the sky. Flick them before they vanish.
        60 seconds. One high score. No Wi-Fi needed.
      </p>

      <div className="how-to" aria-label="How to play">
        <div className="how-to-item">
          <span className="how-to-icon" aria-hidden="true">◎</span>
          <span>Tap a target to hit it — 100 points each</span>
        </div>
        <div className="how-to-item">
          <span className="how-to-icon" aria-hidden="true">×5</span>
          <span>Chain hits to raise your combo multiplier, up to ×5</span>
        </div>
        <div className="how-to-item">
          <span className="how-to-icon" aria-hidden="true">−25</span>
          <span>Missing the sky costs 25 points and resets your combo</span>
        </div>
      </div>

      <button type="button" className="button button--primary button--big" onClick={onStart} autoFocus>
        Start — 60 seconds
      </button>
      <p className="hint">Or press Enter. Next player: press R to play again.</p>

      <section className="leaderboard-section" aria-label="Local leaderboard">
        <h2>Local Top 10</h2>
        <Leaderboard entries={entries} />
      </section>
    </div>
  )
}
