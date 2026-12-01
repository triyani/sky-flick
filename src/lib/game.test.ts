import { describe, expect, it } from 'vitest'
import {
  LEADERBOARD_KEY,
  addLeaderboardEntry,
  createRound,
  expireTargets,
  hitTarget,
  loadLeaderboard,
  missClick,
  multiplierForCombo,
  normalizeName,
  spawnTarget,
} from './game.ts'

function hitNTimes(state: ReturnType<typeof createRound>, n: number): void {
  for (let i = 0; i < n; i++) {
    const t = spawnTarget(state, 0, () => 0.5)
    hitTarget(state, t.id)
  }
}

/** Minimal in-memory Storage for tests. */
function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v)
    },
    removeItem: (k: string) => {
      map.delete(k)
    },
    clear: () => map.clear(),
    key: (i: number) => [...map.keys()][i] ?? null,
    get length() {
      return map.size
    },
  }
}

describe('multiplierForCombo', () => {
  it('is x1 below combo 5', () => {
    expect(multiplierForCombo(0)).toBe(1)
    expect(multiplierForCombo(4)).toBe(1)
  })
  it('steps up at combo 5', () => {
    expect(multiplierForCombo(5)).toBe(2)
    expect(multiplierForCombo(9)).toBe(2)
  })
  it('steps up at combo 10', () => {
    expect(multiplierForCombo(10)).toBe(3)
    expect(multiplierForCombo(14)).toBe(3)
  })
  it('steps up at combo 20 and caps at x5', () => {
    expect(multiplierForCombo(19)).toBe(4)
    expect(multiplierForCombo(20)).toBe(5)
    expect(multiplierForCombo(25)).toBe(5)
    expect(multiplierForCombo(100)).toBe(5)
  })
})

describe('scoring through hitTarget', () => {
  it('awards 100 per hit at combo 1-4', () => {
    const state = createRound(0)
    hitNTimes(state, 4)
    expect(state.score).toBe(400)
    expect(state.combo).toBe(4)
  })
  it('awards 200 for the 5th consecutive hit (multiplier steps at 5)', () => {
    const state = createRound(0)
    hitNTimes(state, 5)
    expect(state.score).toBe(600) // 4x100 + 1x200
    expect(state.combo).toBe(5)
  })
  it('awards 300 from combo 10 and 500 from combo 20 (capped)', () => {
    const state = createRound(0)
    hitNTimes(state, 10)
    // 4x100 + 5x200 + 1x300 = 1700
    expect(state.score).toBe(1700)
    hitNTimes(state, 10)
    // hits 11-14: 4x300, 15-19: 5x400, 20: 1x500 => +3700
    expect(state.score).toBe(5400)
    expect(state.combo).toBe(20)
  })
  it('tracks bestCombo across resets', () => {
    const state = createRound(0)
    hitNTimes(state, 6)
    missClick(state)
    hitNTimes(state, 3)
    expect(state.bestCombo).toBe(6)
    expect(state.combo).toBe(3)
  })
})

describe('missClick', () => {
  it('resets the combo and subtracts 25', () => {
    const state = createRound(0)
    hitNTimes(state, 3) // score 300
    missClick(state)
    expect(state.combo).toBe(0)
    expect(state.score).toBe(275)
    expect(state.shots).toBe(4)
  })
  it('never drops the score below 0', () => {
    const state = createRound(0)
    missClick(state)
    missClick(state)
    expect(state.score).toBe(0)
    expect(state.combo).toBe(0)
  })
})

describe('expireTargets', () => {
  it('resets the combo without a point penalty', () => {
    const state = createRound(0)
    hitNTimes(state, 3) // score 300, combo 3
    const t = spawnTarget(state, 0, () => 0.5)
    expect(expireTargets(state, 1_201)).toBe(1)
    expect(state.combo).toBe(0)
    expect(state.score).toBe(300)
    expect(state.targets).not.toContain(t)
  })
  it('keeps targets that have not expired yet', () => {
    const state = createRound(0)
    spawnTarget(state, 0, () => 0.5)
    expect(expireTargets(state, 1_199)).toBe(0)
    expect(state.targets).toHaveLength(1)
  })
})

describe('normalizeName', () => {
  it('defaults empty / whitespace names to ACE', () => {
    expect(normalizeName('')).toBe('ACE')
    expect(normalizeName('   ')).toBe('ACE')
  })
  it('trims and caps at 12 chars', () => {
    expect(normalizeName('  SkyAce  ')).toBe('SkyAce')
    expect(normalizeName('abcdefghijklmno')).toBe('abcdefghijkl')
  })
})

describe('leaderboard', () => {
  it('orders by score desc, ties by earliest entry', () => {
    const storage = memoryStorage()
    addLeaderboardEntry(storage, 'B', 500, 5, 0.8, 2000)
    addLeaderboardEntry(storage, 'A', 500, 5, 0.8, 1000)
    addLeaderboardEntry(storage, 'C', 900, 9, 1, 3000)
    const entries = loadLeaderboard(storage)
    expect(entries.map((e) => e.name)).toEqual(['C', 'A', 'B'])
  })
  it('caps at the top 10', () => {
    const storage = memoryStorage()
    for (let i = 0; i < 12; i++) {
      addLeaderboardEntry(storage, `P${i}`, i * 100, 1, 1, i)
    }
    const entries = loadLeaderboard(storage)
    expect(entries).toHaveLength(10)
    expect(entries[0].score).toBe(1100)
    expect(entries[9].score).toBe(200)
  })
  it('returns rank -1 when the entry does not make the top 10', () => {
    const storage = memoryStorage()
    for (let i = 0; i < 10; i++) {
      addLeaderboardEntry(storage, `P${i}`, 1000 + i, 1, 1, i)
    }
    const { rank } = addLeaderboardEntry(storage, 'LOW', 1, 1, 1, 999)
    expect(rank).toBe(-1)
    expect(loadLeaderboard(storage)).toHaveLength(10)
  })
  it('persists under the versioned storage key', () => {
    const storage = memoryStorage()
    addLeaderboardEntry(storage, 'ACE', 100, 1, 1, 0)
    expect(storage.getItem(LEADERBOARD_KEY)).toContain('ACE')
  })
  it('ignores corrupt stored data', () => {
    const storage = memoryStorage()
    storage.setItem(LEADERBOARD_KEY, 'not-json{')
    expect(loadLeaderboard(storage)).toEqual([])
  })
})
