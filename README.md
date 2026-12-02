# MemoryMatch — Anime Picture Matching Duel

**Live Game:** [https://picture-matching-game-eta.vercel.app](https://picture-matching-game-eta.vercel.app)

An interactive, anime-inspired picture matching card game built with **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **PeerJS (WebRTC)**. Play Solo across three difficulties or compete head-to-head in a **4-Level Championship Race** (Online Room, Local 2-Player Split-Screen, or vs AI Rival).

---

## Features

### Solo Quest
- **3 Difficulty Levels:**
  - **Easy (初級):** `4 × 4` grid (`8` pairs)
  - **Medium (中級):** `4 × 6` grid (`12` pairs)
  - **Hard (上級):** `6 × 6` grid (`18` pairs)
- **Live Statistics:** Score with combo streak multipliers, move counter, live timer, matched pair counter, and accuracy percentage.
- **Persistent Records:** Per-difficulty Best Score, Best Completion Time, Best Accuracy, and Total Wins saved in `localStorage`.

### 4-Level Multiplayer Race
Compete head-to-head through **4 escalating levels** (`Level 1: 3×4` → `Level 2: 4×4` → `Level 3: 4×5` → `Level 4 Final: 4×6`). The first player to clear Level 4 wins!
- **Online Room Race (2 Devices):** Host generates a 6-character room code and Guest joins live via serverless WebRTC (`peerjs`).
- **Local Split-Screen (Same Screen):** Two independent live boards side-by-side for instant local battles.
- **vs AI Rival (Offline):** Race against `Genin`, `Chunin`, or `Kage` anime rival bots.

### Anime UI & Polish
- **18 Handcrafted Anime SVG Cards:** Crisp cel-shaded inline artwork (`Sakura`, `Kitsune`, `Katana`, `Ryu`, `Shuriken`, `Ramen`, `Mecha`, `Mahou`, `Slime`, `Torii`, `Bento`, `Onigiri`, `Raijin`, `Aether`, `Tsuki`, `Suzaku`, `Jutsu`, `Neko`).
- **3D Flip & Celebrations:** Smooth 3D card flips, match pops, combo banners, and victory sakura confetti.
- **Web Audio Sound Effects:** Synthesized flip, combo chime, mismatch, shuffle, level-up, and victory sounds with persistent Mute toggle.
- **Pause & Resume:** Anti-peek card blur, frozen timer/AI, and `Esc` shortcut.
- **Themes:** Day Sky (Light) & Tokyo Night (Dark) modes saved to `localStorage`.

---

## Tech Stack (100% Free / $0)

- **Frontend:** React 19 + TypeScript + Vite 8
- **Styling:** Tailwind CSS v4
- **Animations & Icons:** Framer Motion + Lucide React + custom inline SVG card art
- **Online Multiplayer:** PeerJS (WebRTC data channels, dynamically code-split)
- **Audio:** Native browser Web Audio API
- **Testing:** Node.js built-in `node:test`
- **Hosting & CI/CD:** GitHub + Vercel Hobby (free tier)

---

## Project Structure

```text
picture-matching-game/
├── index.html
├── package.json
├── vite.config.ts
├── tests/
│   └── gameLogic.test.ts        # Unit tests for decks, scoring, and storage
└── src/
    ├── App.tsx                  # Screen router & preference state
    ├── index.css                # Tailwind v4 + anime styling & 3D flip CSS
    ├── types/game.ts            # Shared TypeScript interfaces
    ├── data/
    │   ├── cardPictures.ts      # 18 anime picture definitions
    │   └── gameConfig.ts        # Solo difficulties & 4-level race ladder
    ├── utils/
    │   ├── deck.ts              # Fisher-Yates shuffle & deck generator
    │   ├── scoring.ts           # Match points, accuracy, bonuses, time formatting
    │   ├── sound.ts             # Synthesized Web Audio sound effects
    │   └── storage.ts           # Validated localStorage persistence
    ├── hooks/
    │   ├── useMemoryBoard.ts    # Core flip/match/click-lock engine
    │   ├── useGameTimer.ts      # 1-second timer hook
    │   ├── useAiRival.ts        # Adaptive AI bot racer
    │   └── useOnlineRace.ts     # Dynamic-imported PeerJS WebRTC sync
    └── components/              # Reusable Anime UI components & screens
```

---

## Local Setup & Commands

### Prerequisites
- Node.js `v20+` (tested on `v24`)
- npm `v10+`

### Run Locally
```bash
git clone https://github.com/aliefamsyar/picture-matching-game.git
cd picture-matching-game
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### Scripts
| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local Vite dev server |
| `npm run test` | Run automated unit test suite (`node:test`) |
| `npm run lint` | Run strict TypeScript check (`tsc -b`) |
| `npm run build` | Type-check and build production `dist/` bundle |
| `npm run preview` | Preview the production build locally |

---

## Maintenance & Updating Guide

- **Add new card pictures:** Add an SVG case in `src/components/AnimeCardArt.tsx`, add the ID to `AnimeArtId` in `src/types/game.ts`, and append the card entry in `src/data/cardPictures.ts`.
- **Tune difficulties or race levels:** Edit `DIFFICULTY_CONFIGS` or `MULTIPLAYER_RACE_LEVELS` in `src/data/gameConfig.ts` (keep `rows * cols === pairs * 2`), then run `npm test` to verify grid math.
- **Adjust scoring or AI speed:** Edit `src/utils/scoring.ts` or `SPEED_PROFILE` in `src/hooks/useAiRival.ts`.
- **Deploy updates:** Run `npm test && npm run lint && npm run build`, then commit and push to `main` — Vercel automatically deploys every push.
