import type { LeaderboardEntry } from '../lib/game.ts'

interface LeaderboardProps {
  entries: LeaderboardEntry[]
  /** Rank (0-based) of the just-finished run, or -1 / null to highlight none. */
  highlightRank?: number | null
}

export default function Leaderboard({ entries, highlightRank }: LeaderboardProps) {
  if (entries.length === 0) {
    return <p className="leaderboard-empty">No scores yet — be the first to fly.</p>
  }
  return (
    <ol className="leaderboard">
      {entries.map((entry, i) => (
        <li
          key={`${entry.date}-${i}`}
          className={i === highlightRank ? 'leaderboard-row leaderboard-row--you' : 'leaderboard-row'}
        >
          <span className="leaderboard-rank">{i + 1}.</span>
          <span className="leaderboard-name">{entry.name}</span>
          <span className="leaderboard-score">{entry.score.toLocaleString()}</span>
          <span className="leaderboard-meta">
            x{entry.bestCombo} best · {Math.round(entry.accuracy * 100)}%
          </span>
        </li>
      ))}
    </ol>
  )
}
