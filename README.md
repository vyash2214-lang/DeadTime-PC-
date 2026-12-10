# DeadTime

A gamified to-do app: finish real-life quests to earn XP, gold and gear, then spend keys to fight bosses.

## Features
- Email + password accounts (scrypt hashing, HttpOnly session cookies, rate limits, account lockout, CSRF checks); guest mode for local-only play
- First-run dialogue with Pip where you name your hero (e.g. Ari) and pick a cape colour; XP starts at 0
- Quests (repeat daily), streaks, daily reward cycle, pomodoro, skills + skill tree
- 28 pieces of gear in 5 rarities, shop, potions, 14 trophies, house upgrades and decorations
- 5 turn-based bosses (Slime King, Bone Warden, Shadow Knight, Crystal Dragon, Void Lich) with telegraphed moves, guard, power strike, arcane burst, poison, wards and loot
- Sign out of all devices, password change that revokes other sessions
- Mobile-ready: safe-area insets, installable (web manifest), 16px inputs, works from 320px up
- Progress syncs to your account (and is cached offline on the device)

## Run
```
pnpm install
pnpm dev            # development
pnpm test           # server auth + game engine tests
pnpm build && pnpm start   # production
```

## Configuration (environment variables)
| Variable | Purpose |
|---|---|
| `NODE_ENV=production` | Enables Secure `__Host-` cookies, HSTS and CSP. Serve over HTTPS. |
| `PORT` | HTTP port (default 3000) |
| `DATABASE_URL` | MySQL connection string. Tables are created automatically. If unset, accounts/saves are kept in a JSON file. |
| `DATA_DIR` | Folder for the JSON file store when `DATABASE_URL` is unset (default `./data`). Mount a persistent volume here. |

Behind a reverse proxy, keep `trust proxy` (already set to 1) so rate limits see real client IPs.

## Layout
- `server/auth/` - auth + cloud save API (`core.ts` logic, `store.ts` file store, `mysqlStore.ts`)
- `client/src/lib/game.ts`, `rpg.ts` - game engine and content (pure functions, unit tested)
- `client/src/pages/` - Login, Splash, CharacterCreate, Home shell and `screens/`

## Desktop (PC) version
The desktop app wraps the same game in Electron. It runs its own small local server on `127.0.0.1`, so accounts and saves are stored on the player's computer (in the app's user-data folder) and no hosting or database is needed.

One-time setup:
```
pnpm install
pnpm add -D electron electron-builder
```
Commands:
| Command | What it does |
|---|---|
| `pnpm desktop:dev` | Build and open the desktop app for testing |
| `pnpm desktop:dist` | Build a Windows installer + portable `.exe` into `release/` |
| `pnpm desktop:dist:mac` / `desktop:dist:linux` | Same for macOS (run on a Mac) / Linux AppImage |

Tagging a release (`git tag v1.0.0 && git push --tags`) or running the "Desktop build" workflow on GitHub builds all three automatically (`.github/workflows/desktop.yml`); download the files from the workflow's Artifacts.

Notes: F11 toggles full screen. Windows may show a SmartScreen warning until the installer is code-signed. Desktop and web versions keep separate accounts/saves.
