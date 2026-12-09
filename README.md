# Fearless Draft

A League of Legends **Fearless Draft** organizer for the Sky's The Limit 2026 (Cloud9 x JetBrains) hackathon.
Built with React, TypeScript, Vite and Tailwind CSS.

## What it does

- Pick a Best of 3 or Best of 5 series and name the two teams.
- Each game follows the standard pro draft order: 3 bans each, 3 picks, 2 more bans each, 2 more picks (20 steps).
- **Fearless rule:** a champion picked in any earlier game is locked (🔒) for both teams for the rest of the series. Bans reset every game.
- Search champions by name (`khazix` finds Kha'Zix; press Enter when only one matches). Undo, skip a ban, swap sides.
- The series is saved in your browser, so refreshing the page keeps it.

## Run it

```
npm install
npm run dev
```

## The hackathon data

The GRID data is licensed and **must never be copied into or committed to this repo**.
Keep it in its own folder next to this project and point to it with `STL_DATA_DIR`:

1. Copy `.env.example` to `.env.local` (this file is not committed).
2. Set `STL_DATA_DIR` to your data folder (default `../stl-hackathon-2026-grid-starter`).
3. Check it with `npm run check-data`.
4. Run `npm run stats` to build pro-play stats (pick rates, win rates, each team's most-played champions).
   They are written to `data-cache/`, which is ignored by git, and are only served by the local dev server.
   They are never part of the built site, so a deployed copy runs without them.

Before every commit, check what is staged: `git diff --cached --name-only`.

## License

Code: MIT (see `LICENSE`). The GRID data is not covered and is not included.
