# Self Improvement — 30-Day Engineering Foundations

A local-only tracker for the coding-fluency and system-design plan. DSA is intentionally excluded.

## Open it

- Run `npm install` once after cloning.
- Double-click `start-tracker.command` to start both the tracker and machine-local progress storage.
- Open `http://localhost:4173` if the browser does not open automatically.

## Where progress lives

Progress is saved in two places when the launcher is running:

1. Browser `localStorage` for instant saves.
2. `data/progress.json` on this computer for recovery across browser profiles.

The progress file is Git-ignored and is never pushed. If the machine-local service is unavailable, the tracker continues in browser-only mode. Use **Export JSON** periodically for an additional portable backup; **Import** restores it.

Practice code belongs in the sibling `engineering-foundations-lab` folder, not in the tracker source. Days 5, 12, 19, and 26 are buffers—when work gets hectic, use the next buffer instead of doubling the following weekday.
