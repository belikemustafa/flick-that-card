# Flick That Card (FTC)

An anime trading card battle game featuring **80 A5-proportioned Pokémon-style cards** across **8 iconic anime franchises**, built with **3 Attacks + 1 Defend Skill** per card, tactile flick combat, and a clean UI with a collapsible **Settings Sidebar**.

## Features

- **8 Anime Sets × 10 Characters = 80 Cards:**
  - Naruto, One Piece, Berserk, Chainsaw Man, Attack on Titan, Dragon Ball, Demon Slayer, and Jujutsu Kaisen.
- **True A5 (`148 × 210`) Pokémon-Style Cards:**
  - Defaults to **Style 3 — Full-Art EX Holo** with live switching in the Settings Sidebar across **4 styles** (Classic Base Set, Modern Silver Holo, Full-Art EX Holo, Obsidian Gold Secret Rare).
  - Hybrid **Art B** artwork: 8 custom full-art Ace illustrations bundled locally (`public/art/`) + 72 verified official AniList character portraits with automatic SVG fallback if offline.
- **Tactical Flick Arena (3v3 Squad Duel):**
  - Drag your Active A5 card upward (or click) to flick & unleash **3 Attacks** (Fast / Tactical / Ultimate) or **1 Defend Skill** (Shield, Counter, Reflect, Heal, Energy, Free Swap).
  - Franchise Synergy bonuses (2-of-a-kind `+10 HP`, 3-of-a-kind `+15 HP & +1 Opening Energy`).
  - Turn-1 anti-OHKO balance (Round-2 Ultimate unlock), Weakness (`Balanced +30` or `Classic ×2`), Resistance (`-20`), Bench Tag Swaps (`flickCost`), Burn/Bleed/Stagger statuses, and Focus Charge.
  - **VS Smart AI** (Rookie / Tactician / Ace) and **Local 2-Player Pass-and-Play**.
- **Card Vault, Squad Builder & Mystery Booster Packs:**
  - Filter all 80 cards by anime set, element type, rarity, or move search; inspect cards in **True A5 Collector Zoom** with arrow-key navigation.
  - Build & save up to 5 custom squads, load 8 mono-anime presets, or rip a **3-Card Mystery Booster Pack**.

## Local Development

```bash
npm install
npm run dev
```

## Testing & Verification

```bash
npm test         # Run Vitest suite (80-card catalog, combat engine, 60 AI match sims, storage)
npm run typecheck
npm run build
```
