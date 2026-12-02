# SHINOBI BRAIN

> **Train Your Mind. Sharpen Your Skills. Become a Shinobi.**

A Japanese shinobi-themed mini-game platform combining two complete games inside one React + TypeScript + Vite application — built at **$0 hosting cost** with Vercel Functions and Runtime Cache.

- **Live URL:** [https://shinobibrain.vercel.app](https://shinobibrain.vercel.app)
- **Homepage:** `/`
- **Game 1 — ShinobiMatch:** `/shinobimatch`
- **Game 2 — Shinobi Typo:** `/shinobi-typo`
- **Repository:** [github.com/aliefamsyar/picture-matching-game](https://github.com/aliefamsyar/picture-matching-game)

---

## Games Included

### 1. ShinobiMatch (`/shinobimatch`)
*Test your memory and sharpen your observation skills. Find matching pictures before your opponent—or before the timer runs out.*

- **Solo Mission:** `Genin (Easy)` `4×4` (8 pairs), `Chunin (Med)` `4×6` (12 pairs), `Jonin (Hard)` `6×6` (18 pairs).
- **Daily Shinobi Challenge:** Worldwide date-seeded `4×6` board + copyable score card.
- **Chunin 4-Level Race:** Escalating stages (`3×4 → 4×4 → 4×5 → 4×6`) across **Online Room** (2 devices via `/api/room`, 1-click `?room=CODE` invite link, 12s rival heartbeat), **Local Split-Screen** (P1 & P2 Jutsu bars), and **vs AI Rival** (`Genin`, `Chunin`, `Kage`).
- **Mechanics & Polish:** 10-second Sharingan memorize preview, 3x combo Jutsus (`Sharingan Peek`, `Smoke Bomb`, `Genjutsu Shuffle`), comic match bursts, Jiraiya `YYOOWWWW!!` banner, Pause/Resume (`Esc`) with anti-peek blur, 18 custom inline SVG cards, and 6 chibi shinobi avatars.

### 2. Shinobi Typo (`/shinobi-typo`)
*Test your typing speed, accuracy, and reflexes. Challenge yourself or compete against other shinobi in a typing battle.*

- **Single-Player Mode:**
  - **3 Difficulties:** `Easy (Genin)`, `Medium (Chunin)`, `Hard (Jonin)`.
  - **6 Categories:** `Shinobi & Ninja`, `Anime`, `Japanese Culture`, `Technology`, `General Knowledge`, `Random` (50 curated pure-ASCII passages).
  - **Real-Time Typing Engine:** Clock starts on first keystroke, live WPM (`5 chars/word`), accuracy %, errors, character-by-character highlighting (**Green** correct, **Red** typo, **Grey** untyped), paste protection, animated horizontal shinobi race track, `Esc` quick restart, and `localStorage` personal bests.
- **Multiplayer Mode (2–6 Players):**
  - Private room codes (`4–8` chars) + 1-click `/shinobi-typo?room=CODE` invite links.
  - Lobby for up to **6 players** with live connection dots, Ready toggles, Host controls, and automatic host promotion if the host leaves.
  - **Smoke Blind Jutsu (`煙玉`):** Cast mid-race (`Alt+B` or button) to shroud rival passages in thick shinobi fog for **2 seconds** (1 starting charge + 1 bonus charge at 50% progress, 5s cooldown).
  - **Server-Authoritative (`/api/typo-room`):** Server controls the synchronized `3.5s` countdown, enforces room membership (`403` for outsiders), prevents passage leaks in lobby and rival typed-text leaks during races, and calculates authoritative WPM, accuracy, progress, and `#1–#6` rankings server-side.
  - Live 6-lane animated Shinobi race track, mid-race reconnection via `sessionStorage`, final podium leaderboard, and Host rematch controls.

### Shared Platform Features (`/`)
- Shared **SHINOBI BRAIN** navigation bar (`Home`, `ShinobiMatch`, `Shinobi Typo`, Back-to-Home, Konoha Daylight / Mugen Tsukuyomi Night theme toggle, synthesized Web Audio BGM toggle, and active Shinobi avatar synced across both games).
- **Unified Dojo Telemetry:** Combined local-storage statistics panel tracking records from both games with an automatic Shinobi Rank (`Academy` → `Genin` → `Chunin` → `Jonin` → `ANBU Captain` → `Hokage`).

---

## Tech Stack (100% Free / $0)

- **Frontend:** React 19, TypeScript (`strict`), Vite 8 (Rolldown chunk-splitting), React Router v7, Tailwind CSS v4, Framer Motion, Lucide React
- **Backend APIs:** Vercel Node.js Serverless Functions (`api/room.ts`, `api/typo-room.ts`) backed by `@vercel/functions` Runtime Cache
- **Audio & Graphics:** Synthesized Web Audio API BGM/SFX + inline SVG shinobi artwork + HTML5 `<canvas>` motion hero
- **Testing:** Node.js built-in `node:test` (`24` automated tests across 3 suites)
- **Deployment:** GitHub + Vercel Hobby (automatic production deploys from `main`)

---

## Project Structure

```text
picture-matching-game/
├── api/
│   ├── room.ts                       # ShinobiMatch 2P serverless room API
│   └── typo-room.ts                  # Shinobi Typo 2–4P server-authoritative API
├── public/favicon.svg                # Custom Konoha Leaf SVG favicon
├── src/
│   ├── App.tsx                       # React Router shell (/, /shinobimatch, /shinobi-typo)
│   ├── context/PlatformContext.tsx   # Shared theme, BGM, avatar & unified records
│   ├── pages/
│   │   ├── Home.tsx                  # SHINOBI BRAIN game-selection homepage
│   │   ├── ShinobiMatchPage.tsx      # Route wrapper preserving ShinobiMatch as-is
│   │   └── ShinobiTypoPage.tsx       # Shinobi Typo Single & Multiplayer hub
│   ├── components/
│   │   ├── platform/                 # Navbar.tsx, GameCard.tsx, PlatformStats.tsx
│   │   └── ...                       # Preserved ShinobiMatch components
│   └── games/shinobi-typo/
│       ├── components/               # SinglePlayerArena, MultiplayerArena, RaceTrack, PassageDisplay, TypoResults
│       ├── data/passages.ts          # 30 curated passages (6 categories × 3 difficulties)
│       ├── hooks/                    # useTypingEngine.ts, useTypoMultiplayer.ts
│       ├── types/                    # typo.ts, multiplayer.ts
│       └── utils/                    # scoring.ts, storage.ts
└── tests/
    ├── gameLogic.test.ts             # ShinobiMatch config, deck, scoring, storage & invite URL tests
    ├── typoLogic.test.ts             # Shinobi Typo passages, WPM/accuracy & storage tests
    └── typoMultiplayer.test.ts       # 2P/3P/4P server-authoritative race, anti-cheat & SPA routing tests
```

---

## Local Development & Scripts

```bash
git clone https://github.com/aliefamsyar/picture-matching-game.git
cd picture-matching-game
npm install
npm run dev
```

> **Tip:** To run the serverless multiplayer APIs (`/api/room` and `/api/typo-room`) locally alongside Vite, run `npx vercel dev`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite frontend dev server (`http://localhost:5173`) |
| `npm test` | Run all 24 automated unit & server integration tests (`node:test`) |
| `npm run lint` | Run strict TypeScript check across `src/` and `api/` (`tsc -b`) |
| `npm run build` | Type-check and build production `dist/` bundle |
| `npm run preview` | Preview production bundle locally |
