import { useCallback, useEffect, useState } from 'react'
import Arena, { type RoundResult } from './components/Arena.tsx'
import GameOverScreen from './components/GameOverScreen.tsx'
import StartScreen from './components/StartScreen.tsx'
import {
  addLeaderboardEntry,
  loadLeaderboard,
  type LeaderboardEntry,
} from './lib/game.ts'

type Phase = 'start' | 'playing' | 'over'

export default function App() {
  const [phase, setPhase] = useState<Phase>('start')
  const [entries, setEntries] = useState<LeaderboardEntry[]>(() =>
    loadLeaderboard(window.localStorage),
  )
  const [lastResult, setLastResult] = useState<RoundResult | null>(null)
  const [savedRank, setSavedRank] = useState<number | null>(null)
  const [roundKey, setRoundKey] = useState(0)

  const startGame = useCallback(() => {
    setLastResult(null)
    setSavedRank(null)
    setRoundKey((k) => k + 1)
    setPhase('playing')
  }, [])

  const handleEnd = useCallback((result: RoundResult) => {
    setLastResult(result)
    setSavedRank(null)
    setPhase('over')
  }, [])

  const handleSave = useCallback(
    (name: string) => {
      if (!lastResult) return
      const accuracy =
        lastResult.shots === 0 ? 0 : lastResult.hits / lastResult.shots
      const { entries: next, rank } = addLeaderboardEntry(
        window.localStorage,
        name,
        lastResult.score,
        lastResult.bestCombo,
        accuracy,
      )
      setEntries(next)
      setSavedRank(rank)
    },
    [lastResult],
  )

  // R = instant reset / play again from the game-over screen.
  useEffect(() => {
    if (phase !== 'over') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        startGame()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, startGame])

  return (
    <main className="app">
      <div className="sky">
        <div className="cloud cloud-a" aria-hidden="true" />
        <div className="cloud cloud-b" aria-hidden="true" />
        <div className="cloud cloud-c" aria-hidden="true" />
      </div>

      {phase === 'start' && <StartScreen onStart={startGame} entries={entries} />}
      {phase === 'playing' && (
        <Arena key={roundKey} onEnd={handleEnd} />
      )}
      {phase === 'over' && lastResult && (
        <GameOverScreen
          score={lastResult.score}
          bestCombo={lastResult.bestCombo}
          hits={lastResult.hits}
          shots={lastResult.shots}
          entries={entries}
          savedRank={savedRank}
          onSave={handleSave}
          onPlayAgain={startGame}
          onHome={() => setPhase('start')}
        />
      )}

      <footer className="footer">
        Sky Flick · Cloud9 event booth mini game · local leaderboard, no Wi-Fi
      </footer>
    </main>
  )
}
