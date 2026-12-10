# DeadTime implementation plan

## Product approach
DeadTime will be implemented as a mobile-first React/TypeScript single-page RPG productivity app using the initialized Webdev React/Express/Drizzle starter. The MVP uses localStorage as the durable single-user store so every interaction is immediately functional without requiring login, while the state shape is intentionally serializable and ready to move behind the existing server/database layer later.

## Visual direction
- **Design movement:** premium indie pixel-art RPG HUD inspired directly by the supplied DeadTime reference, with midnight navy, indigo, purple, moonlit landscape scenes, green action buttons, gold XP accents, and compact rounded game panels.
- **Core principles:** game-first hierarchy, compact mobile panels, one consistent adventurer identity, high-contrast action feedback.
- **Color philosophy:** deep navy and indigo create a night-world atmosphere; purple supplies magic and progression; green marks safe/complete actions; gold marks XP, rewards, and level milestones.
- **Layout paradigm:** centered mobile game viewport on desktop, bottom navigation fixed inside the viewport, layered scene banners behind data panels, and focused full-screen views for quests, skills, timer, and combat.
- **Signature elements:** moonlit pixel landscape banners, green capsule CTA buttons, and dark bordered cards with tiny stat labels and reward chips.
- **Interaction philosophy:** every card is actionable or visibly informative; completion produces an immediate reward pulse/toast, and disabled/locked states explain the requirement.
- **Animation:** subtle float on scene particles, progress fills, reward popups, timer ring motion, and a level-up glow without heavy effects.
- **Typography system:** compact bold display headings with a pixel-like fallback stack and readable system sans body copy; uppercase micro-labels for RPG HUD data.
- **Brand essence:** a real-life productivity RPG for people who want visible, rewarding momentum. Personality: adventurous, encouraging, focused.
- **Brand voice:** direct and gameful. Examples: “Your next upgrade is one quest away.” / “Keep questing. Your world is waking up.”
- **Wordmark & logo:** crown-marked DEADTIME wordmark with a small green status dot.
- **Signature brand color:** luminous quest green `#68e89a`.

## Architecture
- `client/src/App.tsx`: app shell, navigation state, local persistence, and screen routing.
- `client/src/pages/Home.tsx`: the complete product UI and reusable view components for dashboard, quest creation, skills, tree, dungeon, avatar, pomodoro, inventory, and world.
- `client/src/index.css`: theme tokens, pixel-art scene styling, responsive mobile viewport, cards, buttons, animations, and accessibility states.
- `public/manus-routes.json`: route manifest for the SPA entry route.
- `server/` and `drizzle/`: preserved initialized backend for future cloud sync; no blocking API dependency in the MVP.

## Functional scope
- Create, edit/delete, cancel, and complete quests with category, difficulty, duration, calculated XP, completion date, daily progress, streaks, and anti-repeat completion state.
- XP leveling with increasingly expensive levels, skill points, five stats, skill upgrades, and a branching skill tree with locked/unlocked nodes.
- Persistent inventory, gold/gems/resources, equipment slots and stat effects, achievements, house/world upgrades, dungeon combat, and Pomodoro focus sessions.
- Responsive layout optimized for 390px-class mobile screens while centered and contained on desktop.

## Build workflow
Use the initialized pnpm toolchain. Register TypeScript diagnostics through Webdev runtime configuration, declare the Vite/Express dev command through `runtime/dev-commands`, validate with `pnpm check`, `pnpm build`, and HTTP checks for `/`, `/manus-routes.json`, and `/api/health`. Save the implementation to the canonical main branch checkpoint after validation.
