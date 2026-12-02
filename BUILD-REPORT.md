# Sky Flick — Build Report

**Project:** Sky Flick, Cloud9 x JetBrains hackathon entry, Category 3 (Event Mini Game)
**Location:** `~/workspace/cloud9/sky-flick/`
**Date:** 2 Dec 2026
**Deadline:** 13 Jan 2027 02:00 WIB

## What was built

Sky Flick is a 60-second flick-shot / aim-trainer reaction game for an event
booth, built with Vite + React 18 + TypeScript (strict) — the same stack and
dependency versions as Graveyard Habits, mirrored from
`~/workspace/kiroween/graveyard-habits/`.

- **Complete loop:** start screen → 60-second round → game-over screen with
  score, best combo, accuracy, name entry and local top-10 leaderboard.
- **Scoring:** 100 points per hit × multiplier (`1 + floor(combo/5)`, capped
  at ×5). Clicking empty sky costs −25 points (never below 0) and resets the
  combo; a target expiring unhit resets the combo with no point penalty.
- **Targets:** pop at random positions in a sky/cloud arena, live ~1.2s,
  shrink as they expire (never below 44px). Real `<button>` elements, so
  Tab + Enter works; mouse/touch primary.
- **Booth reset:** big "Play again" button plus the `R` key restarts instantly
  from the game-over screen. No accounts, no backend, no Wi-Fi.
- **Leaderboard:** local top 10 in `localStorage` under
  `sky-flick:leaderboard:v1`, sorted by score desc with earliest entry
  winning ties; name entry max 12 chars, defaults to "ACE".
- **Visuals:** dark navy sky (`#0a1628`), sky-blue accents, white CSS clouds,
  amber/orange targets. All art is original CSS/SVG — no third-party assets,
  no Riot/VALORANT/LoL content, no Cloud9 logo, no secrets or API keys.
- **Files:** `package.json`, `tsconfig.json`, `vite.config.ts` (base `'./'`,
  works on any static host), `index.html`, `public/favicon.svg`,
  `src/main.tsx`, `src/App.tsx`, `src/styles.css`,
  `src/lib/game.ts` (pure logic, no React), `src/lib/game.test.ts`,
  `src/components/{Arena,StartScreen,GameOverScreen,Leaderboard}.tsx`,
  `README.md`, `.gitignore`, MIT `LICENSE`. Git repo initialized; `.idea` /
  `.junie` intentionally not ignored and not yet present (added in a later step).

## How to run

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check + production build
npm run preview  # serve the production build locally
npm run test     # Vitest unit tests
```

## Test results

`npm run test` — **19 tests, 19 passed** (1 file, `src/lib/game.test.ts`):

- Multiplier steps at combo 5 / 10 / 20 and the ×5 cap.
- Cumulative scoring through consecutive hits (100 → 200 → 300 → 500).
- Miss resets combo and subtracts 25, never below 0.
- Expiry resets combo with no point penalty; unexpired targets survive.
- Name defaulting to "ACE", trimming, 12-char cap.
- Leaderboard ordering (score desc, earliest wins ties), top-10 cap,
  rank −1 for entries outside the top 10, versioned storage key,
  corrupt-data tolerance.

## Build result

`npm run build` (`tsc && vite build`) — **passed, strict TypeScript clean**.
Output: `dist/index.html` 0.79 kB, CSS 9.46 kB, JS 153.85 kB (49.44 kB gzip).

## Visual-check results

Checked in headless Chromium (Playwright, cached build 1255) against the
production preview server at 1280×800 and 360×740:

- **Start screen (both widths):** title, how-to cards, Start button,
  leaderboard empty state — clean, no horizontal overflow
  (`scrollWidth == innerWidth` at both widths).
- **Mid-game (both widths):** HUD (score / combo / time), timer bar,
  targets visible in the arena, drifting clouds — clean, no overflow.
- **Full 60s loop (desktop):** Start clicked → timer counted 60s → 58s at
  ~2.5s in → target clicked, score 0 → 100, combo ×1 · 1 → game-over
  screen appeared at 0s → name "TESTER" saved, "Saved — you placed #1 on
  the board", leaderboard row shown, entry verified in `localStorage` →
  pressing `R` instantly restarted a fresh round (arena visible again).
- **Mobile tap:** target tapped at 360px, score 0 → 100.
- **Console errors:** none at either width.

Screenshots from the check are in `/tmp/skyflick-check/` (not committed).

## Methodology draft

An event booth is a queue problem. People walk up with about two minutes of
attention, no patience for a tutorial, and no guarantee of Wi-Fi — so a booth
game has to be understood in one glance, finished before the next person gets
restless, and resettable by whoever is staffing the table without touching a
menu. Sky Flick is built around that constraint: one verb (flick the target),
one timer (60 seconds), one number that matters (your score), and a single
button that hands the game to the next player.

The combo multiplier is what turns a simple click test into something worth
replaying in a queue. A single good run is never just luck — chaining hits
raises the payout per hit up to ×5, while a miss or a let-expire target wipes
the chain, so the scoreboard rewards steadiness rather than frantic clicking.
The local top-10 leaderboard, stored on the booth machine itself with no
network at all, gives strangers a reason to care about each other's scores
and a reason to queue again; the name entry is capped at 12 characters so it
takes five seconds, not a conversation.

## JetBrains tooling note (what was actually used — 2 Dec 2026)

**IntelliJ IDEA 2025.3 (unified product, free tier) — genuinely used.**
Installed from JetBrains' official release feed
(`download.jetbrains.com/idea/idea-2025.3.tar.gz`, SHA-256 verified
`13f4174b…`, 1,515,485,267 bytes) to `~/opt/jetbrains/idea-IU-253.28294.334/`
and run under Xvfb on this VM. The project was opened in the IDE (not just
claimed): the IDE indexed it, showed the full project tree with Git
integration, `src/lib/game.ts` was opened in the editor with syntax
highlighting, and the test suite was run from the IDE's own integrated
terminal — `npm run test`, **19 passed (19)**, visible in the IDE — followed
by `npm run build` from the same terminal. The IDE generated the `.idea`
folder itself on project open/save: `misc.xml`, `modules.xml`,
`sky-flick.iml` (module `sky-flick`), `vcs.xml`, plus its own default
`.idea/.gitignore` (which ignores the user-local `workspace.xml`). All of
these are committed in this repo as the JetBrains-usage evidence the
hackathon asks for. No files inside `.idea` were hand-written.

Two verified free-tier limits, stated plainly:
- The **npm run-configuration type does not exist in the free tier** — the
  IDE's "Add New Configuration" list was searched for "npm" and returned
  "Nothing to show". `com.intellij.modules.ultimate` is disabled in the
  free tier and the IDE re-disables it on launch without a licence/trial.
  Tests/builds were therefore run from the IDE's integrated terminal, not
  from an npm run configuration. (A Shell Script run configuration was
  started but not finished; no run configuration is committed.)
- The IDE needed one system library the VM lacked (`libXtst.so.6`,
  installed via apt) and its first-run User Agreement / Data Sharing
  dialogs were answered in the IDE itself (agreement accepted, data
  sharing set to "Don't Send" via the relaunch flag
  `-Djb.consents.confirmation.enabled=false` after the first attempt
  stalled on the dialog).

**Junie CLI 26.11.4 (4231.3) — installed and verified, but NOT used for
coding: blocked on authentication.** Installed from the official installer
(`junie.jetbrains.com/install.sh`) to `~/.local/bin/junie`;
`junie --version` works. But every Junie task refuses to run without
auth: "Cannot find authorization. Please authenticate before running
Junie" — it needs a JetBrains-account token from
`junie.jetbrains.com/cli` (or an API key). No JetBrains account exists
for this project yet, and no token was available, so **no Junie coding
task was run and no `.junie` folder exists**. This is a blocker for the
"Best AI-Powered Workflow Story" bonus ($1,000) only if the story is
meant to be about Junie; the main entry's JetBrains evidence is the
IntelliJ IDEA usage above. Unblocking Junie needs aylin (or whoever
holds the Devpost account) to create a free JetBrains account and
generate a CLI token — the hackathon registration itself also issues
All Products Pack + AI Ultimate codes by email within 5 business days,
which would unlock the Ultimate features (including the npm run
configuration type) as well. Nothing about Junie is claimed beyond
what is written here.
