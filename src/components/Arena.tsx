import { useEffect, useRef, useState } from 'react'
import {
  ROUND_DURATION_MS,
  createRound,
  expireTargets,
  hitTarget,
  missClick,
  multiplierForCombo,
  spawnTarget,
  targetLifeLeft,
  timeLeftMs,
  type RoundState,
} from '../lib/game.ts'

export interface RoundResult {
  score: number
  bestCombo: number
  hits: number
  shots: number
}

interface ArenaProps {
  onEnd: (result: RoundResult) => void
}

const TICK_MS = 50
const SPAWN_INTERVAL_MS = 400
const MAX_TARGETS = 3
const TARGET_BASE_PX = 64

interface ViewState {
  targets: { id: number; x: number; y: number; size: number }[]
  score: number
  combo: number
  multiplier: number
  timeLeft: number
}

export default function Arena({ onEnd }: ArenaProps) {
  const roundRef = useRef<RoundState | null>(null)
  if (roundRef.current === null) {
    roundRef.current = createRound(Date.now())
  }
  const endedRef = useRef(false)
  const lastSpawnRef = useRef(0)
  const onEndRef = useRef(onEnd)
  onEndRef.current = onEnd

  const [view, setView] = useState<ViewState>({
    targets: [],
    score: 0,
    combo: 0,
    multiplier: multiplierForCombo(0),
    timeLeft: ROUND_DURATION_MS,
  })

  useEffect(() => {
    const round = roundRef.current!
    const interval = window.setInterval(() => {
      const now = Date.now()
      const left = timeLeftMs(round, now)
      if (left <= 0 && !endedRef.current) {
        endedRef.current = true
        window.clearInterval(interval)
        onEndRef.current({
          score: round.score,
          bestCombo: round.bestCombo,
          hits: round.hits,
          shots: round.shots,
        })
        return
      }
      expireTargets(round, now)
      if (
        round.targets.length < MAX_TARGETS &&
        now - lastSpawnRef.current >= SPAWN_INTERVAL_MS
      ) {
        lastSpawnRef.current = now
        spawnTarget(round, now)
      }
      setView({
        targets: round.targets.map((t) => ({
          id: t.id,
          x: t.x,
          y: t.y,
          // Shrink as the target expires, but never below 44px (touch target).
          size: Math.max(44, TARGET_BASE_PX * (0.7 + 0.3 * targetLifeLeft(t, now))),
        })),
        score: round.score,
        combo: round.combo,
        multiplier: multiplierForCombo(round.combo),
        timeLeft: left,
      })
    }, TICK_MS)
    return () => window.clearInterval(interval)
  }, [])

  const handleHit = (targetId: number) => {
    const round = roundRef.current!
    hitTarget(round, targetId)
  }

  const handleMiss = (e: React.MouseEvent) => {
    // Only clicks that land on the arena itself (not on a target button).
    if ((e.target as HTMLElement).closest('button')) return
    missClick(roundRef.current!)
  }

  const secondsLeft = Math.ceil(view.timeLeft / 1000)
  const timeFraction = view.timeLeft / ROUND_DURATION_MS

  return (
    <div className="arena-wrap">
      <div className="hud" role="status" aria-live="polite">
        <div className="hud-score">
          <span className="hud-label">Score</span>
          <span className="hud-value">{view.score.toLocaleString()}</span>
        </div>
        <div className="hud-combo">
          <span className="hud-label">Combo</span>
          <div className="hud-combo-values">
            <span className="hud-multiplier">×{view.multiplier}</span>
            <span className="hud-value">{view.combo}</span>
          </div>
        </div>
        <div className="hud-time">
          <span className="hud-label">Time</span>
          <span className="hud-value">{secondsLeft}s</span>
        </div>
      </div>

      <div
        className="timer-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={60}
        aria-valuenow={secondsLeft}
        aria-label="Time remaining"
      >
        <div className="timer-bar-fill" style={{ width: `${timeFraction * 100}%` }} />
      </div>

      <div
        className="arena"
        onClick={handleMiss}
        role="application"
        aria-label="Target arena. Click the orange targets before they disappear."
      >
        <div className="cloud cloud-1" aria-hidden="true" />
        <div className="cloud cloud-2" aria-hidden="true" />
        <div className="cloud cloud-3" aria-hidden="true" />
        {view.targets.map((t) => (
          <button
            key={t.id}
            type="button"
            className="target"
            style={{ left: `${t.x}%`, top: `${t.y}%`, width: t.size, height: t.size }}
            onClick={(e) => {
              e.stopPropagation()
              handleHit(t.id)
            }}
            aria-label="Target — hit me"
          >
            <span className="target-ring" aria-hidden="true" />
          </button>
        ))}
        {view.targets.length === 0 && (
          <p className="arena-hint">Targets incoming…</p>
        )}
      </div>

      <p className="hint">Miss the sky: −25 points, combo resets. Targets expire: combo resets.</p>
    </div>
  )
}
