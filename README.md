# Sky Flick

A 60-second flick-shot / aim-trainer reaction game, built for the
Cloud9 x JetBrains hackathon (Category 3: Event Mini Game).

Targets pop up in a sky arena. Tap them before they vanish, chain hits to
raise your combo multiplier up to ×5, and beat the local top-10 leaderboard.
One full loop — start → play → score screen — takes under 3 minutes, and the
next player is one button press (or the `R` key) away.

## How to run

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check + production build
npm run preview  # serve the production build locally
npm run test     # Vitest unit tests (game logic)
```

No backend, no accounts, no paid services. The leaderboard lives in the
browser's `localStorage` under `sky-flick:leaderboard:v1`, so it works with
no Wi-Fi at all.

## Controls

- **Mouse / touch:** click or tap a target to hit it.
- **Keyboard:** targets are real `<button>` elements, so Tab + Enter works too.
- **R:** instant reset / play again from the game-over screen.

## Scoring

- Hit: **100 × multiplier**, where multiplier = `1 + floor(combo / 5)`, capped at ×5.
- Miss (clicking empty sky): **−25 points** (never below 0) and the combo resets.
- A target expiring unhit: combo resets, no point penalty.
- Accuracy = hits / shots, shown on the game-over screen with best combo.

## Booth reset behaviour

- Every round is exactly 60 seconds, then the score screen appears.
- The big **Play again** button (or `R`) starts a fresh round immediately —
  no menu diving, no stale state.
- The leaderboard is local to the booth machine and persists between players.

## Tech

Vite + React 18 + TypeScript (strict). Pure game logic lives in
`src/lib/game.ts` with no React dependency, covered by Vitest tests in
`src/lib/game.test.ts`. All art is original CSS/SVG — no third-party assets.
