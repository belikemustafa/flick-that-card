# Flick That Card (FTC) — Design Document

## 1. Intent & Why

**Flick That Card (FTC)** is a browser-based anime trading card game designed to look **simple, crisp, and uncluttered** on the surface while packing **deep tactical replayability** underneath. Players collect, inspect, squad-build, and battle with **A5-proportioned Pokémon-style trading cards** across **8 iconic anime franchises** (80 unique characters total), using tactile flick interactions and **3 Attacks + 1 Defend Skill** per card.

---

## 2. User-Decided Specifications

The following choices were explicitly requested or selected by the user:

- **Repository:** New GitHub repository named **Flick That Card (`flick-that-card`)** under `belikemustafa`.
- **8 Anime Card Sets (10 characters per anime = 80 total cards):**
  1. **Naruto** (10 cards)
  2. **One Piece** (10 cards)
  3. **Berserk** (10 cards)
  4. **Chainsaw Man** (10 cards)
  5. **Attack on Titan** (10 cards)
  6. **Dragon Ball** (10 cards)
  7. **Demon Slayer** (10 cards)
  8. **Jujutsu Kaisen** (10 cards)
- **Card Format & Proportions:** True **A5 aspect ratio (`148 × 210`)** modeled after authentic **Pokémon TCG cards** (Stage/Set badge, Character Name, HP, Element/Type Orb, Artwork, Info Bar, Energy-cost moves, Weakness / Resistance / Flick Cost footer, Collector Number `001/080`).
- **Card Moves:** Every single card has **exactly 3 Attacks** (Fast / Tactical / Ultimate) and **1 Defend Skill** (Shield / Counter / Reflect / Heal / Buff).
- **Default Card Style:** **Style 3 — Full-Art EX Holo** (edge-to-edge full character artwork with prismatic holo sheen and crisp translucent glass move panels).
- **Core Game Mode:** **Mode 1 — Tactical Flick Arena (3v3 Squad Duel)** against Smart AI or local 2-Player Pass-and-Play.
- **Artwork Strategy (Art B):**
  - The **8 flagship Ace cards** (Naruto, Luffy, Guts, Denji, Levi, Goku, Tanjiro, Gojo) use the **8 bespoke full-art anime illustrations already generated in this session** (staged in the conversation artifact directory `art_*.jpg`), which will be optimized (`800×600` JPEG) and bundled locally in `public/art/<card-id>.jpg`.
  - The remaining **72 characters** use verified official character portraits sourced from the **AniList CDN** (fetched and pinned into `src/data/cards.ts` at data-prep time so gameplay makes zero live rate-limited API calls), paired with an automatic stylized anime-aura SVG fallback if an image ever fails to load offline.
- **Website Aesthetic & Settings:** Simple, modern, uncluttered layout that feels packed with polish and features, with **Settings housed in a dedicated sidebar**.

---

## 3. Goals, Non-Goals, and Anti-Goals

### Goals
- **Zero runtime errors & deterministic combat:** Pure, thoroughly unit-tested TypeScript game engine completely decoupled from React UI.
- **Tactile "Flick" feel:** Smooth drag-up/swipe-to-flick gesture (mouse & touch) plus accessible click-to-flick button and keyboard shortcuts, with Web Audio synthesized SFX (flick whoosh, impact, shield clang, KO, victory) and reduced-motion compliance.
- **Authentic Pokémon A5 Card Presence:** Cards feel weighty, collectible, and readable in both the **Card Vault** (full A5 inspect zoom + printable/collector feel) and the **Battle Arena** (crisp scaled A5 cards with instant hover/click inspection).
- **80 Distinct, Balanced Characters:** Every character has lore-authentic move names, distinct stats, type affinities, and genuine tactical roles (Striker, Bruiser, Tank, Speedster, Drain/Bleed, Controller).

### Non-Goals
- Real-time online multiplayer servers / matchmaking / user accounts / cloud databases (local browser state + `localStorage` persistence for decks, stats, and settings keeps the app fast, zero-cost, and immediately playable).
- Pay-to-win gacha locks (all 80 cards are immediately browsable and playable, with an optional fun **Booster Pack Opener** mini-feature that highlights/favorites pulls without walling off gameplay).

### Anti-Goals
- Cluttered, noisy UI filled with overlapping panels or microscopic unreadable text.
- Broken images, NaN damage bugs, stuck turns, AI soft-locks, or unreachable win/loss states.
- Generic copy-pasted attack names across characters.

---

## 4. Technical Approaches Considered (Builder Recommendation)

| Approach | Summary | Tradeoffs |
|---|---|---|
| **A. Vite + React 19 + TypeScript + Tailwind CSS v4 + Vitest *(Recommended — My Call)*** | Static SPA with strict TypeScript, pure functional combat engine (`src/engine/`), modular card catalog (`src/data/`), Web Audio SFX synthesizer, zero backend needed. | Fast dev/build, deploys cleanly anywhere (GitHub Pages / Cloudflare / Cloud Run / local), strict type safety catches card/move bugs at compile time, Vitest gives rock-solid automated engine tests. |
| **B. Vanilla HTML/CSS/JS** | Single-bundle zero-framework web app. | Simpler toolchain, but painful to maintain 80 cards, complex 3v3 combat state transitions, drag-flick state, squad builder filters, and sidebar settings without UI sync bugs. |
| **C. Next.js Full-Stack** | SSR framework with API routes. | Overkill for a pure client-side card game with static card data; adds server complexity and slower iteration for zero benefit here. |

**Selected Approach:** **Approach A (Vite + React + TypeScript + Tailwind CSS + Vitest)** — cleanest architecture for zero-error gameplay, rich A5 Pokémon card rendering, and automated test verification.

---

## 5. Detailed Game Design — Tactical Flick Arena (3v3 Squad Duel)

### 5.1 Squad Composition & Franchise Synergy
- Each player fields a **3-card Squad** (1 **Active** fighter on the Clash Mat + 2 **Bench** fighters).
- Players can pick from **8 Preset Mono-Anime Decks**, click **Quick Random**, or build/save custom squads in the **Squad Builder**.
- **Franchise Synergy Bonuses:**
  - **2 cards from the same anime:** `+10 Max HP` to those fighters.
  - **3 cards from the same anime (Full Set Synergy):** `+15 Max HP` to all 3 fighters and start the match with `+1 Bonus Energy`.

### 5.2 Card Schema & Stats
Each of the 80 cards defines:
- `id`, `number` (`001/080` – `080/080`), `name`, `series` (one of 8), `stage` (e.g., `HERO`, `CAPTAIN`, `SPECIAL GRADE`, `HASHIRA`, `VILLAIN`), `subtitle`, `rarity` (`R` / `SR` / `SSR` / `UR`).
- `hp` (`125`–`175`), `speed` (`1`–`10`, determines **who moves first on Turn 1** by comparing active leads—ties coin-flipped—and powers **Quick Strike** bonus effects).
- `type` (one of **8 Elemental Types**: `Chakra`, `Flame`, `Dark Steel`, `Blood`, `Wind`, `Ki`, `Water`, `Cursed`).
- `weakness` (displays classic Pokémon Weakness badge; **My Call:** default **Balanced `+30 DMG`** to keep matches competitive, with **Classic `×2 DMG`** toggleable in the Settings sidebar).
- `resistance` (`-20` incoming damage from resisted type).
- `flickCost` (`1`–`3` Energy to voluntarily Tag Swap out while active; free when replacing a KO'd fighter).
- `attacks`: Tuple of **3 Attacks**:
  - **Attack 1 (Light / Fast — 1 Energy):** `25–35 DMG` + utility (`+1 Energy`, `Bleed`, `Quick Strike (+10 DMG if faster than defender)`, `Cleanse 1 debuff`, `Coin-flip multi-hit`).
  - **Attack 2 (Tactical — 2 Energy):** `50–70 DMG` + tactical effect (`Burn`, `Pierce 20 Shield`, `Lifesteal 15 HP`, `Self-Shield +15`, `Stagger -15 enemy DMG`).
  - **Attack 3 (Ultimate — 3–4 Energy):** `95–130 DMG` + dramatic finisher effect (`Execute +25 vs <50% HP`, `Ignore Defense`, `15 Recoil`, `Bench-scaling +15/ally`, `Full Guard Shatter`).
- `defend`: **1 Defend Skill** (`1 Energy`):
  - Grants `30–55 Shield` for the incoming enemy turn PLUS a signature secondary effect (`Counter 15 DMG`, `Reflect 25%`, `Heal 15 HP`, `+1 Energy`, `+15 Next Attack`, or `Free Swap`).

### 5.3 Turn Flow, Anti-OHKO Opening & Tag Swap Rules *(Alternating Turns — My Calls)*
1. **Opening Turn Balance (No Turn-1 OHKOs):**
   - Higher active-lead `speed` goes first (ties coin-flipped).
   - **Player 1 starts Turn 1 at `1 Energy`** (`2 Energy` with Full Set Synergy); **Player 2 starts their first turn at `2 Energy`** (`3 Energy` with Full Set Synergy).
   - **Round-1 Ultimate Lock:** Attack 3 (Ultimate) unlocks starting on **Round 2** (once both players have acted at least once), preventing cheap Turn-1 one-shots before the defender can respond.
2. **Start of Subsequent Turns:**
   - Active player gains **+2 Energy** (capped at `6 Energy`).
   - Active fighter's **Burn** (`10 DMG`) and **Bleed** (`10 DMG`) tick and decrement by 1 turn (paused while on the Bench).
   - Active-slot **Shield** and **Counter/Reflect** from the player's previous turn expire cleanly at the start of their own turn.
3. **Flick Action Phase:**
   - Player **flicks their Active Card upward** (drag up > 45px, press **Flick Card**, or pick a move directly) to energize it on the Clash Mat, then chooses:
     - One of the **3 Attacks** (if Energy ≥ cost and Ultimate unlocked), OR
     - The **1 Defend Skill** (if Energy ≥ cost), OR
     - **Tag Swap** with a healthy Bench fighter: costs the active card's exact **`flickCost` (`1`–`3` Energy)** (or `0` when triggered by a `Free Swap` Defend skill). Limited to **1 voluntary Tag Swap per turn** and **does not end your turn**, allowing combo tag-ins when Energy remains.
     - **Charge / Pass** (skip attack to gain `+1 Bonus Energy` and `+15 Shield` so a player is never soft-locked).
4. **Buff & Status Persistence on Tag Swap:**
   - **Active-Slot Scoped:** `Shield`, `Counter`, `Reflect`, and `+15 Next Attack` buffs stay on the **Active Slot**, so using `Defend (Free Swap)` shields the incoming teammate!
   - **Fighter-Scoped:** `Burn` and `Bleed` stay on the affected fighter (pausing while Benched). Swapping out clears `Stagger` immediately.
5. **Damage & Effect Resolution (Exact Deterministic Order):**
   1. Base attack damage + conditional bonuses (Quick Strike if `attacker.speed > defender.speed`, Execute, Bleed bonus, Bench scaling, active `+15 Next Attack` buff).
   2. Type matchup: apply **Weakness** (`+30` in Balanced mode, or `×2` in Classic mode) and **Resistance** (`-20`), floored at `0`.
   3. Apply attacker's `Stagger` debuff (`-15 DMG`, floored at `0`).
   4. Apply Defender's active-slot **Shield** (reduced by `Pierce` or bypassed by `Ignore Defense` / `Guard Shatter`).
   5. Subtract remaining damage from Defender HP (floor at `0`).
   6. Trigger Defender's active-slot **Counter / Reflect** if active and attack dealt > 0 or connected.
   7. Apply Attack secondary effects (Heal attacker, Burn/Bleed/Stagger target, Recoil to attacker, Energy gain).
   8. If Defender HP hits `0` → **KO!** Attacker scores `1 Prize Point` (3 Prize Points = Victory). Defender immediately flicks a Bench card into the Active slot (auto-selected by AI, or prompted cleanly for human player; free of Energy cost).
6. **Victory & Match Summary:**
   - First to **3 KOs (3 Prize Cards)** wins! Displays match stats (turns, total damage, MVP card, rematch button, edit squad button).

### 5.4 Opponent Modes
- **VS Smart AI (Default):** 3 difficulty levels in Settings sidebar:
  - *Rookie:* Random legal moves with light preference for affordable attacks.
  - *Tactician (Default):* Evaluates Weakness/Resistance, lethal KOs, uses Defend when low HP or anticipating enemy Ultimate (enemy Energy ≥ 3), and swaps out bad matchups.
  - *Ace:* Looks ahead at Energy economy, protects injured carries via Bench swap, maximizes Burn/Bleed/Execute synergies.
- **Local 2-Player (Pass & Play):** Clean turn-handoff banner ("Player 2's Turn — Ready!") so two friends can duel on one screen.

---

## 6. Website Layout & Sidebar Settings ("Simple Yet Packed")

### Navigation & Views (Clean Minimal Top Bar)
- **Brand Header:** `FTC • Flick That Card` + subtle 3-tab pill switcher:
  1. **Battle Arena** (Landing / primary view — jump into a Quick Match in 1 click or battle with your active squad)
  2. **Card Vault** (Browse all 80 A5 cards, filter by Anime Set, Type, Rarity, or Search; click any card for **True A5 Collector Zoom** with interactive 3D holo tilt + keyboard arrow navigation)
  3. **Squad Builder** (Pick your 3-card squad, see live Franchise Synergy + Type Coverage warnings, save up to 5 named squads, or open a fun **3-Card Mystery Booster** to draft a random squad!)
- **Dedicated Settings Sidebar** (Always accessible via sleek left/right toggle drawer, collapsible on mobile, persistent in `localStorage`):
  - **Card Style Variant:** Live switcher between all 4 A5 Pokémon styles — **Style 3: Full-Art EX Holo (Default)**, **Style 1: Classic Base Set**, **Style 2: Modern Silver Holo**, **Style 4: Gold Secret Rare**.
  - **Match Mode:** VS AI / Local 2-Player.
  - **AI Difficulty:** Rookie / Tactician / Ace.
  - **Weakness Rule:** Balanced (`+30 DMG`) / Classic Pokémon (`×2 DMG`).
  - **Visual & Tactile Controls:** Sound FX (On/Off + Volume), Flick Animations (Normal / Fast / Reduced Motion), Holo Foil Tilt (On/Off), Compact vs. Large A5 Arena Cards.
  - **Quick Rules Drawer & Reset:** Collapsible 30-second How-to-Play guide + Reset Saved Data.

---

## 7. Complete 80-Card Roster Plan (10 per Anime)

1. **Naruto:** Naruto Uzumaki *(Ace Art)*, Sasuke Uchiha, Kakashi Hatake, Itachi Uchiha, Madara Uchiha, Sakura Haruno, Gaara, Jiraiya, Minato Namikaze, Pain (Nagato)
2. **One Piece:** Monkey D. Luffy *(Ace Art)*, Roronoa Zoro, Sanji, Nami, Trafalgar Law, Portgas D. Ace, Shanks, Nico Robin, Kaido, Dracule Mihawk
3. **Berserk:** Guts *(Ace Art)*, Griffith, Casca, Skull Knight, Nosferatu Zodd, Schierke, Serpico, Farnese, Puck, Judeau
4. **Chainsaw Man:** Denji *(Ace Art)*, Power, Aki Hayakawa, Makima, Pochita, Kishibe, Himeno, Reze, Kobeni, Angel Devil
5. **Attack on Titan:** Levi Ackerman *(Ace Art)*, Eren Yeager, Mikasa Ackerman, Armin Arlert, Erwin Smith, Hange Zoe, Reiner Braun, Annie Leonhart, Zeke Yeager, Jean Kirstein
6. **Dragon Ball:** Son Goku *(Ace Art)*, Vegeta, Gohan, Piccolo, Future Trunks, Frieza, Cell, Majin Buu, Broly, Beerus
7. **Demon Slayer:** Tanjiro Kamado *(Ace Art)*, Nezuko Kamado, Zenitsu Agatsuma, Inosuke Hashibira, Kyojuro Rengoku, Giyu Tomioka, Tengen Uzui, Shinobu Kocho, Akaza, Muzan Kibutsuji
8. **Jujutsu Kaisen:** Satoru Gojo *(Ace Art)*, Yuji Itadori, Megumi Fushiguro, Nobara Kugisaki, Ryomen Sukuna, Yuta Okkotsu, Kento Nanami, Maki Zenin, Toji Fushiguro, Suguru Geto

---

## 8. Builder Discretion & Default Calls

- Exact numeric tuning of HP/damage across the 80 cards within the defined bands so every anime set is competitively balanced.
- Synthesized Web Audio sound profiles (no heavy MP3 downloads required).
- Exact component file layout, CSS custom properties, and responsive breakpoint styling.
- **GitHub Repo & Hosting *(My Call — confirm or override)*:** Create **public** repo `belikemustafa/flick-that-card` with `base: './'` (so all `public/art/` assets resolve cleanly both locally and on static hosts) and include a ready-to-use GitHub Pages workflow (`.github/workflows/deploy.yml`). If you'd prefer a **private** repo or live deployment to **Cloud Run**, say the word!

---

## 9. Verification Plan

1. **Data Integrity Tests:** Automated Vitest suite verifying all 80 cards exist (10 per anime), unique IDs and set numbers `001/080`–`080/080`, exactly 3 attacks and 1 defend skill per card, valid non-empty artwork URLs/paths, and balanced stat bounds.
2. **Combat Engine Tests:** Automated Vitest suite covering Energy regen/caps, all 3 attack tiers, Defend shield/counter/reflect/heal, Weakness/Resistance in both modes, Pierce & Ignore Defense, Burn/Bleed/Stagger status lifecycles, Bench Tag Swap, KO replacement, 3-KO victory, and AI never throwing or selecting illegal moves across simulated full matches.
3. **TypeScript & Production Build Check:** `tsc --noEmit` and `vite build` pass with 0 errors and 0 warnings.
4. **Live Browser Verification:** Start the Vite dev server and inspect the live app (Arena, A5 Card Vault, Squad Builder, Settings Sidebar, card artwork loading, flick combat turn loop, zero console errors).
