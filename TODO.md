# DeadTime delivery outcomes

## Mobile RPG shell and visual system
- Recreate the supplied DeadTime visual language with deep navy/indigo backgrounds, purple atmospheric lighting, green action buttons, gold XP accents, compact dark bordered panels, pixel-art-inspired fantasy scene treatments, consistent character identity, and a centered mobile layout on desktop.
- Provide working navigation for Home, Quests, Skills, Inventory, and Avatar, plus in-app access to Skill Tree, Dungeon, Pomodoro, and Your World.
- Keep touch targets comfortable, prevent horizontal overflow, and make the mobile-style application responsive across phone and desktop sizes.

## Quest lifecycle and progression
- Support quest creation with custom name, category, difficulty, time estimate, calculated XP reward, save to active quests, dashboard update, and completion interaction.
- Support quest editing, deletion, cancellation, completion date, and prevent the same quest instance from being completed repeatedly for farming.
- Award XP, coins/resources, update daily progress, level up with increasing requirements, award skill points, and persist player level, XP, quests, completed quests, currencies, skills, inventory, equipment, achievements, streaks, Pomodoro statistics, and world upgrades.
- Track total quests, completed quests, XP earned, daily completion percentage, focus sessions, current streak, best streak, and streak bonuses without deleting historical statistics on a new local calendar day.

## Skills and RPG systems
- Provide five upgradeable skills: Intelligence, Strength, Social, Creativity, and Discipline, each with an icon, description, upgrade state, skill point cost, and persistent stat effect.
- Provide a branching Skill Tree with Intelligence, Strength, and Social branches, glowing connected nodes, locked padlocks, selected-node details, required level/previous skill, unlock cost, and a functional unlock action.
- Provide dungeon entry, multiple difficulty choices, turn-based attack/potion/ability combat, boss health, player stats, rewards for victory, and no loss of productivity progress on defeat.
- Provide Avatar tabs for Gear, Stats, and Customize; equipment slots can be equipped/unequipped and affect stats; customize exposes unlockable cosmetic choices while keeping the same base adventurer identity.

## Timer, inventory, world, and rewards
- Provide Focus, Short Break, and Long Break Pomodoro modes with 25/5/15 minute defaults, start/pause/resume/reset, mode switching, accurate elapsed timing across navigation, completion notification, focus-session tracking, and small XP bonuses.
- Provide Inventory Resources and Decorations tabs with collectible quantities, selection details, spend-resource decoration unlocks, and automatic updates when rewards are earned or spent.
- Provide Your World with a house, trees, moon, stars, forest atmosphere, house/structure/decor unlock actions, resource spending, and visible progression messaging.
- Provide achievements including First Quest, Bookworm, Warrior, Consistency, Focus Master, Adventurer, Dungeon Slayer, and Builder, with XP/coin/gem/cosmetic rewards.

## Quality and delivery
- Ensure every button, tab, card, and interactive element has a meaningful behavior or clear disabled explanation; do not leave dead controls.
- Serve `public/manus-routes.json`, keep the existing server health endpoint, pass TypeScript checks and production build, and save the finished implementation as a canonical checkpoint.
