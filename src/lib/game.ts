/**
 * Sky Flick — pure game logic (no React, no DOM).
 *
 * Round rules:
 * - 60-second rounds. Targets live ~1.2s and shrink as they expire.
 * - Hit: score += 100 * multiplier, where multiplier = 1 + floor(combo / 5),
 *   capped at x5. The hit increments the combo first, then the multiplier is
 *   computed from the new combo.
 * - Clicking empty arena: combo resets to 0 and score loses 25 (floor at 0).
 * - A target expiring unhit: combo resets to 0, no point penalty.
 * - Accuracy = hits / shots (shots = hits + misses on empty arena).
 */

export const ROUND_DURATION_MS = 60_000
export const TARGET_LIFETIME_MS = 1_200
export const BASE_POINTS = 100
export const MISS_PENALTY = 25
export const MAX_MULTIPLIER = 5
export const MULTIPLIER_STEP = 5
export const LEADERBOARD_KEY = 'sky-flick:leaderboard:v1'
export const LEADERBOARD_MAX = 10
export const MAX_NAME_LENGTH = 12
export const DEFAULT_NAME = 'ACE'

export interface Target {
  id: number
  /** Position as a percentage of the arena (0-100). */
  x: number
  y: number
  /** ms timestamp when the target spawned. */
  spawnedAt: number
  /** ms the target stays alive. */
  lifetimeMs: number
}

export interface RoundState {
  score: number
  combo: number
  bestCombo: number
  hits: number
  shots: number
  targets: Target[]
  nextTargetId: number
  startedAt: number
  ended: boolean
}

export interface LeaderboardEntry {
  name: string
  score: number
  bestCombo: number
  accuracy: number
  /** ms epoch, used as the tie-breaker (earliest wins). */
  date: number
}

/** Create a fresh round state. `now` is a ms timestamp (Date.now()). */
export function createRound(now: number): RoundState {
  return {
    score: 0,
    combo: 0,
    bestCombo: 0,
    hits: 0,
    shots: 0,
    targets: [],
    nextTargetId: 1,
    startedAt: now,
    ended: false,
  }
}

/** Multiplier from a combo value: 1 + floor(combo / 5), capped at x5. */
export function multiplierForCombo(combo: number): number {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(combo / MULTIPLIER_STEP))
}

/** Points awarded for a hit that brings the combo to `newCombo`. */
export function pointsForHit(newCombo: number): number {
  return BASE_POINTS * multiplierForCombo(newCombo)
}

/**
 * Spawn a new target at a random position inside the arena.
 * Positions are kept inside a 6-94% band so targets never sit half
 * off-screen at the arena edges. `random` defaults to Math.random.
 */
export function spawnTarget(
  state: RoundState,
  now: number,
  random: () => number = Math.random,
): Target {
  const target: Target = {
    id: state.nextTargetId++,
    x: 6 + random() * 88,
    y: 6 + random() * 88,
    spawnedAt: now,
    lifetimeMs: TARGET_LIFETIME_MS,
  }
  state.targets.push(target)
  return target
}

/** Fraction of a target's lifetime remaining (1 = just spawned, 0 = expired). */
export function targetLifeLeft(target: Target, now: number): number {
  const elapsed = now - target.spawnedAt
  return Math.max(0, Math.min(1, 1 - elapsed / target.lifetimeMs))
}

/**
 * Register a hit on a target. Removes the target, increments combo and
 * best combo, adds points, and counts the shot. Returns the points earned.
 */
export function hitTarget(state: RoundState, targetId: number): number {
  const index = state.targets.findIndex((t) => t.id === targetId)
  if (index === -1) return 0
  state.targets.splice(index, 1)
  state.combo += 1
  state.bestCombo = Math.max(state.bestCombo, state.combo)
  state.hits += 1
  state.shots += 1
  const points = pointsForHit(state.combo)
  state.score += points
  return points
}

/**
 * Register a click on empty arena. Combo resets, score loses 25
 * (never below 0), and the shot counts against accuracy.
 */
export function missClick(state: RoundState): void {
  state.combo = 0
  state.score = Math.max(0, state.score - MISS_PENALTY)
  state.shots += 1
}

/**
 * Remove targets whose lifetime has run out at `now`. Each expired target
 * resets the combo (no point penalty). Returns the number of targets that
 * expired.
 */
export function expireTargets(state: RoundState, now: number): number {
  const before = state.targets.length
  state.targets = state.targets.filter(
    (t) => now - t.spawnedAt < t.lifetimeMs,
  )
  const expired = before - state.targets.length
  if (expired > 0) state.combo = 0
  return expired
}

/** ms remaining in the round at `now` (clamped to 0). */
export function timeLeftMs(state: RoundState, now: number): number {
  return Math.max(0, ROUND_DURATION_MS - (now - state.startedAt))
}

/** Accuracy as a 0-1 fraction (0 when no shots taken). */
export function accuracy(state: RoundState): number {
  return state.shots === 0 ? 0 : state.hits / state.shots
}

// ---------------------------------------------------------------------------
// Leaderboard (localStorage, top 10, ties by earliest entry)
// ---------------------------------------------------------------------------

/** Clean a player name: trim, cap at 12 chars, fall back to "ACE". */
export function normalizeName(raw: string): string {
  const trimmed = raw.trim().slice(0, MAX_NAME_LENGTH)
  return trimmed.length === 0 ? DEFAULT_NAME : trimmed
}

export function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort(
    (a, b) => b.score - a.score || a.date - b.date,
  )
}

export function loadLeaderboard(storage: Storage): LeaderboardEntry[] {
  try {
    const raw = storage.getItem(LEADERBOARD_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (e): e is LeaderboardEntry =>
          typeof e === 'object' &&
          e !== null &&
          typeof (e as LeaderboardEntry).score === 'number' &&
          typeof (e as LeaderboardEntry).name === 'string',
      )
      .map((e) => ({
        name: normalizeName(e.name),
        score: Math.max(0, Math.floor(e.score)),
        bestCombo: Math.max(0, Math.floor(e.bestCombo ?? 0)),
        accuracy: Math.max(0, Math.min(1, e.accuracy ?? 0)),
        date: typeof e.date === 'number' ? e.date : 0,
      }))
      .slice(0, LEADERBOARD_MAX)
  } catch {
    return []
  }
}

export function saveLeaderboard(
  storage: Storage,
  entries: LeaderboardEntry[],
): void {
  try {
    storage.setItem(
      LEADERBOARD_KEY,
      JSON.stringify(sortLeaderboard(entries).slice(0, LEADERBOARD_MAX)),
    )
  } catch {
    // Storage full / unavailable (e.g. private mode): leaderboard is a
    // nice-to-have, never crash the game over it.
  }
}

/**
 * Add a result to the leaderboard and persist it. Returns the updated
 * top-10 list and the rank (0-based) of the new entry, or -1 if it did not
 * make the top 10.
 */
export function addLeaderboardEntry(
  storage: Storage,
  name: string,
  score: number,
  bestCombo: number,
  acc: number,
  now: number = Date.now(),
): { entries: LeaderboardEntry[]; rank: number } {
  const entry: LeaderboardEntry = {
    name: normalizeName(name),
    score: Math.max(0, Math.floor(score)),
    bestCombo: Math.max(0, Math.floor(bestCombo)),
    accuracy: Math.max(0, Math.min(1, acc)),
    date: now,
  }
  const entries = sortLeaderboard([...loadLeaderboard(storage), entry]).slice(
    0,
    LEADERBOARD_MAX,
  )
  saveLeaderboard(storage, entries)
  const rank = entries.indexOf(entry)
  return { entries, rank }
}
