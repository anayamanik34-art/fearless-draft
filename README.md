# Fearless Draft

A League of Legends **Fearless Draft** organizer for the Sky's The Limit 2026 (Cloud9 x JetBrains) hackathon.
Built with React, TypeScript, Vite and Tailwind CSS.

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

Before every commit, check what is staged: `git diff --cached --name-only`.

## License

Code: MIT (see `LICENSE`). The GRID data is not covered and is not included.
