# How AI tools helped build Fearless Draft

A running log of where AI assistants were used in this project, for the hackathon's AI bonus.
Add a line each time an AI tool does something meaningful. Be specific: what you asked, what it did, what you changed.

## Tools

- **Claude Code** (Anthropic): coding agent working on this computer.
- **Junie** (JetBrains): AI coding agent inside WebStorm.
- **WebStorm** (JetBrains): IDE used to run, read and edit the code.

During the final release checks, local GRID metadata was unavailable and was not accessed. WebStorm data-sharing
and training settings were not independently verified.

## Log

| Date | Tool | What it did |
|---|---|---|
| 2026-12-08 | Claude Code | Installed JetBrains Toolbox, created the React + TypeScript + Tailwind project, set up `.gitignore` and `STL_DATA_DIR` so the licensed data stays outside the repo. |
| 2026-12-08 | Claude Code | Built the first version: pro draft order, Best of 3/5 series, champion search, the Fearless lock rule, saving in the browser. |
| 2026-12-09 | Claude Code | Wrote `npm run stats`, which turns `meta/games.csv` and `meta/rosters.csv` into pick rates, win rates and team comfort picks, kept in an ignored folder. |
| 2026-12-09 | Claude Code | Added pick and ban suggestions that explain themselves (team history, pro pick rate, win rate, denying the opponent). |
| 2026-12-09 | Junie | Added champion pictures to the draft board. |
| 2026-12-09 | Junie | Added the Riot Games disclaimer notice to the page footer. |
| 2026-12-09 | Junie | Added saved per-team colours and applied them to team names, panel borders and scores. |
| 2026-12-09 | Junie | Added a series history showing completed games, winners, picks and bans. |
| 2026-12-09 | Junie | Added built-in Node tests for draft order, sides, scoring, pick history and Fearless availability rules. |
| 2026-12-09 | Claude Code | Added the "Comfort picks lost to Fearless" tracker, and checked that all 173 champion picture links from Junie's work load. |
| 2026-12-15 | OpenAI Codex | Added an isolated practice series, fictional statistics and lock explanations. Tested draft progression and saved-series restoration in Chromium. |
| 2026-12-25 | Junie (JetBrains) | Hardened local-storage restoration with saved-series validation and fresh-series fallback; added persistence and pick/ban recommendation regression tests, safe missing-stat handling and explicit tie ordering. |
| 2026-12-25 | Junie (JetBrains) | Added regression coverage for draft undo, skipped bans, side swaps, winner and series progression, Fearless availability and practice-save isolation; inspected GRID aggregation keys without accessing licensed records. Local GRID metadata was unavailable, so the possible `game_id` collision remains unverified and aggregation was left unchanged. |

## What worked well / what didn't

The practice draft made it possible to test suggestions without publishing licensed data. The first version reused pro-play labels for fictional statistics. We changed those labels and added a visible practice notice to keep the two sources distinct.
