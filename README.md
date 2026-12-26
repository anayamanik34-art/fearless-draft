# Fearless Draft

A League of Legends **Fearless Draft** organizer for the Sky's The Limit 2026 (Cloud9 x JetBrains) hackathon.
Built with React, TypeScript, Vite and Tailwind CSS.

**Live demo:** https://fearless-draft-pi.vercel.app/

Select **Try Game 2** for a disposable practice series with fictional teams and invented match statistics. Search for Ahri to see why she is locked, then search for Akali to see that a previous ban has expired. Try the recommended bans and picks, then open Team comfort picks. Exit practice to return to your own series. Refreshing ends practice.

Licensed GRID statistics are available only in local development. The public practice example contains no GRID data.
GRID processing was not verified for this release because the configured licensed metadata files were unavailable.

## The problem

In **Fearless Draft**, any champion a team picks in a game can't be picked again by either team for the rest of the series.
By Game 3 or Game 5, a large part of each team's favourite champions is gone, and coaches have to track
dozens of locked champions while planning around a pool that shrinks every game. Doing that on paper or in a
spreadsheet is slow and easy to get wrong in the middle of a series.

**Fearless Draft** keeps track of the series and applies the rule automatically. When licensed GRID data is
configured locally, it can also show pro-match context for champions that are still available.

## Key features

1. **Series tracker with the real draft order.** Best of 3 or Best of 5, the standard 20-step pro pick and ban
   order, undo, skipped bans and side swaps. The loser of a game gets blue side next by default.
2. **The Fearless rule built in.** Champions picked earlier in the series are locked (🔒) for both teams, with
   who picked them and in which game. Bans reset every game.
3. **Local pro-play insight.** With locally configured GRID data, the app can show pick rates and win rates for
   champions and each represented team's most-played champions. Comfort picks lost to Fearless are crossed out.
4. **Pick and ban suggestions.** On every turn, the tool suggests champions that are still available, and says
   why: the team's own history with the champion, how often pros pick it, and how often it wins. On ban turns it
   suggests the opponent's comfort picks.
5. **Comfort picks lost to Fearless.** For teams represented in local GRID statistics, a tracker shows how many
   of their 10 most-played champions the series has already used up, and which ones the opponent took from them.

Other details: search champions by name (`khazix` finds Kha'Zix; press Enter when only one matches), and the
series is saved in your browser, so refreshing the page keeps it.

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
