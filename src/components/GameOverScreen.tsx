import { useState } from 'react'
import type { LeaderboardEntry } from '../lib/game.ts'
import { DEFAULT_NAME, MAX_NAME_LENGTH } from '../lib/game.ts'
import Leaderboard from './Leaderboard.tsx'

interface GameOverScreenProps {
  score: number
  bestCombo: number
  hits: number
  shots: number
  entries: LeaderboardEntry[]
  /** Rank of the run just saved (0-based), or -1 when it missed the top 10. */
  savedRank: number | null
  onSave: (name: string) => void
  onPlayAgain: () => void
  onHome: () => void
}

export default function GameOverScreen({
  score,
  bestCombo,
  hits,
  shots,
  entries,
  savedRank,
  onSave,
  onPlayAgain,
  onHome,
}: GameOverScreenProps) {
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(false)
  const accuracy = shots === 0 ? 0 : Math.round((hits / shots) * 100)

  const handleSave = () => {
    onSave(name)
    setSaved(true)
  }

  return (
    <div className="screen game-over-screen">
      <p className="eyebrow">Time&rsquo;s up</p>
      <h1 className="title title--small">Game Over</h1>

      <p className="final-score" aria-label={`Final score ${score}`}>
        {score.toLocaleString()}
        <span className="final-score-label">points</span>
      </p>

      <div className="stats" role="group" aria-label="Round stats">
        <div className="stat">
          <span className="stat-value">{bestCombo}</span>
          <span className="stat-label">Best combo</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            {hits}/{shots}
          </span>
          <span className="stat-label">Hits / shots</span>
        </div>
        <div className="stat">
          <span className="stat-value">{accuracy}%</span>
          <span className="stat-label">Accuracy</span>
        </div>
      </div>

      {!saved ? (
        <form
          className="name-form"
          onSubmit={(e) => {
            e.preventDefault()
            handleSave()
          }}
        >
          <label htmlFor="player-name">Your name (top-10 board)</label>
          <div className="name-row">
            <input
              id="player-name"
              type="text"
              value={name}
              maxLength={MAX_NAME_LENGTH}
              placeholder={DEFAULT_NAME}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
            <button type="submit" className="button button--primary">
              Save score
            </button>
          </div>
        </form>
      ) : (
        <p className="saved-note" role="status">
          {savedRank !== null && savedRank >= 0
            ? `Saved — you placed #${savedRank + 1} on the board.`
            : 'Saved — just outside the top 10 this time.'}
        </p>
      )}

      <section className="leaderboard-section" aria-label="Local leaderboard">
        <h2>Local Top 10</h2>
        <Leaderboard entries={entries} highlightRank={saved ? savedRank : null} />
      </section>

      <div className="game-over-actions">
        <button type="button" className="button button--primary button--big" onClick={onPlayAgain} autoFocus>
          Play again
        </button>
        <button type="button" className="button" onClick={onHome}>
          Home
        </button>
      </div>
      <p className="hint">Press R to play again instantly.</p>
    </div>
  )
}
