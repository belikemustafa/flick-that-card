# Flick That Card (FTC) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and publish **Flick That Card (FTC)** — an error-free, tactile anime trading card game with 80 A5 Pokémon-style cards (10 per anime across 8 franchises, 3 Attacks + 1 Defend Skill each), Tactical Flick Arena 3v3 combat, Art B hybrid artwork, and a simple-yet-packed web UI with a Settings sidebar — inside a new GitHub repo `belikemustafa/flick-that-card`.

**Architecture:** Vite + React 19 + TypeScript + Tailwind CSS v4 static SPA with `base: './'` for seamless local and GitHub Pages deployment. All combat rules and 3-tier AI live in pure, React-free TypeScript modules (`src/engine/`) verified by Vitest unit and simulation tests; card rendering (`PokemonA5Card.tsx`) implements true A5 (`148/210`) proportions across all 4 styles (defaulting to Style 3 Full-Art EX Holo); all user preferences and squads persist safely in `localStorage`.

**Tech Stack:** Vite, React 19, TypeScript (strict), Tailwind CSS v4, Lucide React icons, Vitest, Web Audio API, GitHub CLI (`gh`), AniList GraphQL API (data-prep script only).

**Spec:** `docs/superpowers/specs/2026-12-22-flick-that-card-design.md` (source artifact: `design_doc.md`)

---

## Global Constraints

- **Repo:** New public GitHub repository `belikemustafa/flick-that-card`, local workspace `/home/antigravity/flick-that-card`.
- **8 Anime Sets × 10 Characters = 80 Cards:** Naruto, One Piece, Berserk, Chainsaw Man, Attack on Titan, Dragon Ball, Demon Slayer, Jujutsu Kaisen.
- **Move Contract:** Every card has **exactly 3 Attacks** (1 Energy Light, 2 Energy Tactical, 3–4 Energy Ultimate) and **1 Defend Skill** (1 Energy).
- **Card Proportions & Default Style:** True A5 aspect ratio (`148 / 210`), authentic Pokémon TCG structure, defaulting to **Style 3 — Full-Art EX Holo**, with live switcher in the Settings sidebar for Styles 1–4.
- **Artwork Strategy (Art B):** 8 pre-generated bespoke Ace artworks optimized into `public/art/<id>.jpg`; 72 remaining characters pinned to verified AniList CDN portrait URLs at data-prep time (zero runtime AniList calls) + automatic SVG aura fallback on `onError`.
- **Combat Invariants:** Alternating turns; higher active-lead `speed` goes first; Player 1 Turn-1 starts at `1 Energy` (`2` w/ Full Set Synergy), Player 2 at `2 Energy` (`3` w/ synergy); Attack 3 Ultimate unlocks on Round 2; Weakness defaults to Balanced (`+30 DMG`) with Classic (`×2 DMG`) toggleable in Settings; Resistance `-20 DMG`; Tag Swap costs `flickCost` (`1–3`) or `0` on `Free Swap`, max 1/turn, does not end turn; Active-Slot shields/buffs persist across Tag Swap while Burn/Bleed pause on Bench and Stagger clears on swap; 3 KOs = Victory.
- **UI & Accessibility:** Simple, uncluttered layout with **Settings in a sidebar**; respect `prefers-reduced-motion`; zero runtime console errors; strict `tsc --noEmit` and `vite build` pass.

## Review Focus

1. **Simultaneous KO via Recoil / Counter / Reflect:** If attacker KOs defender and self-KOs on the same action (e.g., Guts recoil or Rubber Balloon bounce), Prize Points and replacement/victory transitions must resolve cleanly without deadlocking.
2. **Offline / Failed AniList Portrait Load:** If an external portrait URL fails or times out, `PokemonA5Card` must fall back cleanly to an inline stylized SVG portrait emblem with zero broken-image icon or layout shift.
3. **Double-Click / Multi-Flick Race Conditions:** Action buttons and drag-to-flick gestures must be strictly locked during AI turn delays, active animations, or forced KO replacement prompts.
4. **Corrupted `localStorage` State:** Malformed JSON or stale saved squad card IDs in `localStorage` must validate defensively and recover to safe defaults without crashing startup.
5. **Energy Starvation & Final-KO Termination:** When a player has `0 Energy` or no healthy bench cards left, `Charge / Pass` must always work, and scoring the 3rd KO must transition straight to `finished` rather than prompting for a replacement.

---

### Task 1: Repository, Vite/React/TS/Vitest Scaffold & Ace Art Ingestion

**Files:**
- Create: `/home/antigravity/flick-that-card/package.json`
- Create: `/home/antigravity/flick-that-card/vite.config.ts`
- Create: `/home/antigravity/flick-that-card/tsconfig.json`
- Create: `/home/antigravity/flick-that-card/index.html`
- Create: `/home/antigravity/flick-that-card/src/index.css`
- Create: `/home/antigravity/flick-that-card/src/types/game.ts`
- Create: `/home/antigravity/flick-that-card/.github/workflows/deploy.yml`
- Create: `/home/antigravity/flick-that-card/docs/superpowers/specs/2026-12-22-flick-that-card-design.md`
- Create: `/home/antigravity/flick-that-card/docs/superpowers/plans/2026-12-22-flick-that-card.md`
- Create: `/home/antigravity/flick-that-card/public/art/{naruto,luffy,guts,denji,levi,goku,tanjiro,gojo}.jpg`

**Interfaces:**
- Produces: Complete TypeScript domain types in `src/types/game.ts` (`AnimeSeries`, `ElementType`, `CardStyleVariant`, `Rarity`, `AttackEffect`, `DefendEffect`, `AttackMove`, `DefendMove`, `CardDefinition`, `FighterState`, `SlotBuffs`, `PlayerState`, `MatchSettings`, `MatchState`, `BattleLogEntry`, `SavedSquad`).

- [ ] **Step 1: Initialize local repo & create GitHub repo `belikemustafa/flick-that-card`**
  Run `git init -b main` inside `/home/antigravity/flick-that-card`, create the public GitHub repo via `gh repo create flick-that-card --public --source=. --remote=origin`, and copy the approved design doc + this plan into `docs/superpowers/`.
- [ ] **Step 2: Scaffold Vite + React 19 + TypeScript + Tailwind CSS v4 + Lucide + Vitest**
  Install `react`, `react-dom`, `lucide-react`, and dev deps `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `tailwindcss`, `@tailwindcss/vite`, `vitest`. Configure `vite.config.ts` with `base: './'` and Vitest environment settings.
- [ ] **Step 3: Optimize & bundle the 8 bespoke Ace card illustrations**
  Convert the 8 session-generated `art_*.jpg` images into `800×600` optimized JPEGs under `public/art/{naruto,luffy,guts,denji,levi,goku,tanjiro,gojo}.jpg`.
- [ ] **Step 4: Define all core TypeScript types in `src/types/game.ts`**
  Export strict interfaces covering cards, effects, fighter/slot/player/match state, settings, and saved squads.
- [ ] **Step 5: Verify build tooling**
  Run: `npx tsc --noEmit`
  Expected: Exit 0 with 0 errors.
- [ ] **Step 6: Commit**
  `git add . && git commit -m "chore: scaffold Flick That Card repo, Ace artwork, and core types"`

---

### Task 2: 80-Card Anime Catalog & Verified Art B Portrait Pipeline

**Files:**
- Create: `scripts/fetch-anilist-art.mjs` (one-time data-prep script to fetch & verify AniList `image.large` URLs for the 72 non-ace characters)
- Create: `src/data/types.ts` (`ELEMENT_META`, `SERIES_META`)
- Create: `src/data/cards/{naruto,onepiece,berserk,chainsawman,aot,dragonball,demonslayer,jjk}.ts` (10 characters each)
- Create: `src/data/cards/index.ts` (`ALL_CARDS`, `CARDS_BY_ID`, `CARDS_BY_SERIES`, `PRESET_SQUADS`)
- Test: `src/data/__tests__/cards.test.ts`

**Interfaces:**
- Consumes: `CardDefinition`, `AnimeSeries`, `ElementType` from `src/types/game.ts`.
- Produces: `ALL_CARDS: readonly CardDefinition[]` (length 80), `CARDS_BY_ID: Record<string, CardDefinition>`, `CARDS_BY_SERIES: Record<AnimeSeries, CardDefinition[]>`, `PRESET_SQUADS: PresetSquad[]` (8 mono-anime 3-card squads), `ELEMENT_META`, `SERIES_META`.

- [ ] **Step 1: Write failing data-integrity test in `src/data/__tests__/cards.test.ts`**
  Assert:
  - `ALL_CARDS.length === 80`
  - Every one of the 8 `AnimeSeries` has exactly `10` cards
  - All `id`s and `number`s (`001/080`..`080/080`) are unique
  - Every card has `attacks.length === 3` (`cost` 1, 2, 3–4), `defend.cost === 1`, `hp` in `[125, 175]`, `speed` in `[1, 10]`, `flickCost` in `[1, 3]`, `weakness !== type`, `resistance !== type`, `weakness !== resistance`
  - All 8 Ace cards point to `./art/<id>.jpg` and the files exist on disk; all 72 other cards have valid `https://` AniList URLs
  - `PRESET_SQUADS.length === 8`, each containing 3 valid cards from the same series.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/data/__tests__/cards.test.ts`
  Expected: FAIL (modules missing).
- [ ] **Step 3: Fetch & verify all 72 non-ace official character portraits via AniList GraphQL**
  Run `node scripts/fetch-anilist-art.mjs` with exact AniList character queries (and media title filtering so characters like "Power" or "Cell" or "Pain" resolve to the exact anime character, never a namesake collision!), writing a verified JSON manifest used to populate the 8 franchise files.
- [ ] **Step 4: Implement `src/data/types.ts`, all 8 franchise card modules, and `src/data/cards/index.ts`**
  Author lore-authentic stats, 3 Attacks, and 1 Defend Skill for all 80 characters with balanced archetype diversity per franchise.
- [ ] **Step 5: Run tests to verify they pass**
  Run: `npx vitest run src/data/__tests__/cards.test.ts`
  Expected: PASS (all assertions green).
- [ ] **Step 6: Commit**
  `git add scripts src/data && git commit -m "feat: add 80-card anime catalog with verified Art B portraits"`

---

### Task 3: Pure Deterministic 3v3 Combat Engine (TDD)

**Files:**
- Create: `src/engine/combat.ts`
- Test: `src/engine/__tests__/combat.test.ts`

**Interfaces:**
- Consumes: `src/types/game.ts`, `CARDS_BY_ID` from `src/data/cards/index.ts`.
- Produces:
  - `calculateSynergy(squad: CardDefinition[]): { bonusHp: number; bonusEnergy: number; label: string | null }`
  - `createMatch(p1SquadIds: [string, string, string], p2SquadIds: [string, string, string], settings: MatchSettings, rng?: () => number): MatchState`
  - `canUseAttack(state: MatchState, attackIndex: 0 | 1 | 2): { allowed: boolean; reason?: string }`
  - `canUseDefend(state: MatchState): { allowed: boolean; reason?: string }`
  - `canTagSwap(state: MatchState, benchIndex: number): { allowed: boolean; reason?: string }`
  - `executeAttack(state: MatchState, attackIndex: 0 | 1 | 2, rng?: () => number): MatchState`
  - `executeDefend(state: MatchState): MatchState`
  - `executeTagSwap(state: MatchState, benchIndex: number): MatchState`
  - `executeCharge(state: MatchState): MatchState`
  - `selectReplacement(state: MatchState, playerIndex: 0 | 1, benchIndex: number): MatchState`

- [ ] **Step 1: Write comprehensive failing tests in `src/engine/__tests__/combat.test.ts`**
  Cover:
  - Franchise synergy (`2-of-a-kind` `+10 HP`, `3-of-a-kind` `+15 HP` & `+1 Energy`)
  - Higher active-lead `speed` goes first; Player 1 Turn 1 starts at `1 Energy` (`2` w/ full synergy); Round-1 Ultimate lock rejects Attack 3 until Round 2
  - Exact deterministic damage pipeline: base + Quick Strike (`speed > defender.speed`) + Execute + Bleed Bonus + Bench Scaling + Next-Attack Buff → Balanced (`+30`) and Classic (`×2`) Weakness → Resistance (`-20`) → Stagger (`-15`) → Shield (`Pierce` / `Ignore Defense` / `Guard Shatter`)
  - Defend Skill effects: Shield, Counter, Reflect, Heal, `+1 Energy`, `+15 Next Attack`, `Free Swap`
  - Tag Swap: spends `flickCost` (or `0` after `Free Swap`), max 1 voluntary swap per turn, does NOT end turn; Active-slot Shield/Counter/Reflect/Next-Attack buff persist for incoming fighter; Burn/Bleed pause on Bench; Stagger clears on swap
  - **Review Focus #1:** Simultaneous KO via Recoil or Counter/Reflect awards Prize Points cleanly and ends match or prompts replacement without deadlock
  - **Review Focus #5:** `0 Energy` Charge/Pass grants `+1 Energy` & `+15 Shield` and advances turn; 3rd KO immediately sets `phase: 'finished'` and `winner` without asking for a bench replacement.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/engine/__tests__/combat.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `src/engine/combat.ts`**
  Keep every state transition pure (immutable updates), seeded via injectable `rng = Math.random` for deterministic tests, appending crisp structured `BattleLogEntry` records and last-action animation telemetry (`lastAction`) for UI visual feedback.
- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/engine/__tests__/combat.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git add src/engine/combat.ts src/engine/__tests__/combat.test.ts && git commit -m "feat: implement pure deterministic 3v3 combat engine"`

---

### Task 4: 3-Tier Smart AI Opponent & Full-Match Stress Simulations

**Files:**
- Create: `src/engine/ai.ts`
- Test: `src/engine/__tests__/ai.test.ts`

**Interfaces:**
- Consumes: `src/engine/combat.ts` (`canUseAttack`, `canUseDefend`, `canTagSwap`), `MatchState`, `AiDifficulty`.
- Produces:
  - `type AiDecision = { type: 'attack'; index: 0 | 1 | 2 } | { type: 'defend' } | { type: 'swap'; benchIndex: number } | { type: 'charge' }`
  - `chooseAiAction(state: MatchState, difficulty: AiDifficulty, rng?: () => number): AiDecision`
  - `chooseAiReplacement(state: MatchState, playerIndex: 0 | 1, difficulty: AiDifficulty): number`

- [ ] **Step 1: Write failing AI tests in `src/engine/__tests__/ai.test.ts`**
  Cover:
  - `tactician` and `ace` pick a lethal attack when one is affordable
  - `ace` uses Defend or swaps away from a bad Weakness matchup when low HP and opponent has ≥ 3 Energy
  - **Stress simulation:** Run 60 complete AI-vs-AI matches across all 3 difficulties (`rookie`, `tactician`, `ace`), both Weakness modes, and all 8 mono-anime presets; assert 0 thrown errors, 0 illegal actions, every match reaches `phase === 'finished'` within 120 turns.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/engine/__tests__/ai.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `src/engine/ai.ts`**
  Implement `rookie` (legal random biased toward affordable moves), `tactician` (lethal check, weakness/resistance damage scoring, defensive reaction to threatened ultimates), and `ace` (energy economy planning + smart bench swaps + synergy awareness).
- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run src/engine/__tests__/ai.test.ts`
  Expected: PASS (60/60 simulated matches complete cleanly).
- [ ] **Step 5: Commit**
  `git add src/engine/ai.ts src/engine/__tests__/ai.test.ts && git commit -m "feat: add 3-tier AI opponent and full-match simulation tests"`

---

### Task 5: Persistence (`localStorage`), Synthesized Web Audio SFX & A5 Pokémon Card Component

**Files:**
- Create: `src/state/storage.ts`
- Create: `src/audio/sfx.ts`
- Create: `src/components/PokemonA5Card.tsx`
- Create: `src/components/CardZoomModal.tsx`
- Test: `src/state/__tests__/storage.test.ts`

**Interfaces:**
- Consumes: `src/types/game.ts`, `ELEMENT_META`, `SERIES_META`, `ALL_CARDS`, `CARDS_BY_ID`, `PRESET_SQUADS`.
- Produces:
  - `loadSettings()`, `saveSettings()`, `loadSavedSquads()`, `saveSavedSquads()`, `loadStats()`, `saveStats()`, `resetAllSavedData()` in `src/state/storage.ts`
  - `playSfx(kind, enabled, volume)` in `src/audio/sfx.ts`
  - `<PokemonA5Card card variant size interactive holoEnabled activeHp shield statuses selected disabled onMoveClick onFlick />`
  - `<CardZoomModal card variant onClose onPrev onNext />`

- [ ] **Step 1: Write failing storage resilience test in `src/state/__tests__/storage.test.ts`**
  **Review Focus #4:** Assert corrupted JSON, missing fields, unknown card style values, and saved squads containing invalid/duplicate card IDs safely fall back to valid defaults (default style `'fullart'`, difficulty `'tactician'`, weakness `'balanced'`).
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run src/state/__tests__/storage.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implement `src/state/storage.ts` and `src/audio/sfx.ts`**
  Validate every loaded field defensively; synthesize crisp Web Audio SFX (flick whoosh, hit impact, ultimate burst, shield clang, swap zip, KO boom, victory fanfare) without external audio files.
- [ ] **Step 4: Implement `PokemonA5Card.tsx` and `CardZoomModal.tsx`**
  - True `aspect-[148/210]` Pokémon TCG card layout across all 4 styles: **`fullart` (Style 3 default)**, **`classic` (Style 1)**, **`silver` (Style 2)**, **`gold` (Style 4)**.
  - Smooth pointer-tracked 3D holo foil tilt (respecting `prefers-reduced-motion` and Settings toggle).
  - **Review Focus #2:** `img` `onError` swaps seamlessly to a high-craft inline SVG anime-emblem portrait so no card ever shows a broken image icon.
  - Native `<dialog>` for `CardZoomModal` with light-dismiss backdrop click, Escape key, and Left/Right arrow navigation across cards (following Modern Web Guidance).
- [ ] **Step 5: Run tests & typecheck**
  Run: `npx vitest run && npx tsc --noEmit`
  Expected: PASS.
- [ ] **Step 6: Commit**
  `git add src/state src/audio src/components/PokemonA5Card.tsx src/components/CardZoomModal.tsx && git commit -m "feat: add A5 Pokemon card component (4 styles), zoom modal, SFX, and safe storage"`

---

### Task 6: Settings Sidebar, Card Vault, Squad Builder & Tactical Flick Arena UI

**Files:**
- Create: `src/components/SettingsSidebar.tsx`
- Create: `src/components/CardVault.tsx`
- Create: `src/components/SquadBuilder.tsx`
- Create: `src/components/BattleArena.tsx`
- Modify: `src/App.tsx`
- Modify: `src/main.tsx`
- Modify: `src/index.css`

**Interfaces:**
- Consumes: `src/engine/combat.ts`, `src/engine/ai.ts`, `src/data/cards/index.ts`, `src/state/storage.ts`, `src/audio/sfx.ts`, `PokemonA5Card`, `CardZoomModal`.
- Produces: Complete playable Flick That Card web application with 3 clean top-level views (`Battle Arena`, `Card Vault`, `Squad Builder`) and the persistent collapsible `SettingsSidebar`.

- [ ] **Step 1: Implement `SettingsSidebar.tsx`**
  Clean slide-out sidebar housing: Card Style Switcher (`Style 3 Full-Art EX` default, plus Styles 1, 2, 4), Match Mode (`VS AI` / `Local 2P`), AI Difficulty (`Rookie` / `Tactician` / `Ace`), Weakness Rule (`Balanced +30` / `Classic ×2`), Sound FX toggle + volume slider, Animation Speed (`Normal` / `Fast` / `Reduced`), Holo Tilt toggle, Arena Card Scale (`Compact` / `A5 Large`), Quick Rules accordion, and Reset Data confirmation.
- [ ] **Step 2: Implement `CardVault.tsx`**
  Browse all 80 A5 cards cleanly with Anime Set filter pills (all 8 franchises with counts), Element Type filter, Rarity filter, live search, and click-to-zoom True A5 collector inspection.
- [ ] **Step 3: Implement `SquadBuilder.tsx`**
  Build/edit 3-card squads with live Franchise Synergy indicator, Type Coverage summary, 8 Mono-Anime 1-click presets, up to 5 named custom squads saved in `localStorage`, and an interactive **3-Card Mystery Booster Pack** drawer to rip & draft a random squad!
- [ ] **Step 4: Implement `BattleArena.tsx`**
  - Clean, uncluttered duel layout: Opponent Active A5 Card + Bench pills + Prize Stars on top; Center Clash Mat with floating damage/shield callouts & Turn/Round HUD; Player Active A5 Card with **drag-up-to-flick** gesture (mouse & touch) + click-to-flick controls, Energy Orbs, **3 Attack buttons + 1 Defend button + Charge/Pass**, Bench Tag-Swap cards (showing exact `flickCost`).
  - **Review Focus #3:** Strict `isBusy` lock during AI thinking delay, flick animation, and forced KO replacement modal so rapid clicks/flicks cannot double-fire actions.
  - Local 2-Player Pass-and-Play handoff veil, KO Bench Replacement chooser, collapsible Battle Log drawer, and Match Summary / Rematch overlay.
- [ ] **Step 5: Wire `src/App.tsx` and polish styling in `src/index.css`**
  Minimal top bar (`FTC • Flick That Card`, 3 tab buttons, Win/Loss badge, Settings Sidebar toggle), responsive layout for desktop & mobile, dark/obsidian arena aesthetic that makes the A5 Full-Art EX Holo cards pop.
- [ ] **Step 6: Run full test suite, typecheck, and production build**
  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Expected: All unit/simulation tests PASS, 0 TypeScript errors, clean `dist/` bundle.
- [ ] **Step 7: Commit**
  `git add src index.html && git commit -m "feat: build Battle Arena, Card Vault, Squad Builder, and Settings Sidebar"`

---

### Task 7: Live Browser Verification, README, GitHub Pages Workflow & Push

**Files:**
- Create: `README.md`
- Verify: `.github/workflows/deploy.yml`

- [ ] **Step 1: Start local preview server & verify live UI in headless browser / Chrome DevTools**
  Start `npm run preview -- --port 4173` (daemon), open in browser subagent or Chrome DevTools MCP, verify:
  - All 3 views (`Battle Arena`, `Card Vault`, `Squad Builder`) render cleanly with zero console errors
  - A5 Full-Art EX Holo cards render with loaded artwork (Ace local art + AniList portraits)
  - Settings sidebar opens, switches card styles live, toggles rules cleanly
  - Complete a full multi-turn battle action (flick card, use Attack, use Defend, verify AI responds without errors).
- [ ] **Step 2: Write concise `README.md`**
  Document features, 8 anime sets (80 cards), controls, local dev commands, and test commands.
- [ ] **Step 3: Final verification & push to `belikemustafa/flick-that-card`**
  Run: `npx vitest run && npx tsc --noEmit && npm run build`
  Run: `git add . && git commit -m "docs: add README and verify production build" && git push -u origin main`
  Expected: Clean push to `https://github.com/belikemustafa/flick-that-card`.
