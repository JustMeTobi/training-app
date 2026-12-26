# ⚔️ QuestFit

A game-like web app for workouts and daily tasks. Finish quests to earn XP and gold, level up your hero, beat enemies and bosses, collect gear and unlock achievements.

## Play

Open `index.html` in a browser, or host it free on **GitHub Pages** (Settings → Pages → *Deploy from a branch* → `main`, `/ (root)`). Progress is saved in your browser.

**Install it like an app:** on the GitHub Pages version, use *Add to Home Screen* (iPhone: Safari → Share) or *Install app* (Android Chrome). The installed app works offline.

## Features

**Core**
- Three modes: 🌱 Beginner, ⚔️ Intermediate and 🔥 Hard. The number of daily quests and the workout sizes grow as you level.
- A daily enemy you beat by finishing your required workouts and tasks. If it isn't beaten by midnight it hits back, and at 0 HP you're knocked out: you lose XP, a piece of gear, and owe your real-life forfeit.
- Real-life motivation: your reason, a daily reward, a big streak reward and a forfeit.

**Combat**
- 🏟️ **Battle scene:** your hero and today's enemy face off in an animated arena. Every quest you finish makes your hero run in and strike with the equipped weapon (sword slash, axe chop, hammer shockwave, double blade cut). Crits zoom and shake, combos glow, and each enemy type goes down its own way (melts, falls, crumbles, fades) with a coin shower. The background changes as you reach tougher enemies: meadow, forest, cave, frozen ruins, volcano. On rest days the enemy sleeps and your hero rests by a campfire.
- 💬 **Taunting enemies:** 200+ lines across 7 personalities (silly slimes, sneaky goblins, sarcastic skeletons, brutish orcs, spooky wraiths, arrogant dragons, a dramatic lich). They greet you by time of day, react to every hit, poke you when you've been idle, and get personal with your streak, reward and forfeit. Set them to Off, Normal or 🔥 Savage in Journey → Settings.
- 👑 **Weekly boss:** every quest you do during the week damages it. Beat it by Sunday midnight for Epic+ gear and gold.
- 💥 **Critical hits:** a chance for double XP and gold.
- ⚡ **Combos:** quests done within 15 minutes of each other stack an XP multiplier (up to +50%).
- 💬 **Enemy taunts** that change as the fight goes on.
- 📖 **Bestiary** of every monster type you've beaten.

**Rewards**
- 🪙 **Gold and shop:** health potions, streak shields, gear crates, epic crates and anime crates. Sell spare gear for gold.
- 🎁 **Daily chest:** gold, potions, a shield or gear.
- ✨ **Gear effects:** Rare gear has 1 effect, Epic 2, and Legendary 2 plus a **unique power**. Effects: Power (boss damage), Precision (crit), Fortune (gold), Vitality (HP), Armor, Luck, Regen and Swiftness (combo time). Unique powers: Executioner, Phoenix, Midas, Second Wind, Time Lord and Vampiric. Every gear type (sword, axe, hammer, blade, hood, crown, buckler, aegis…) looks different on your hero, glows in its effect's color and is colored by its material. 🔨 Reforge re-rolls an item's effects for gold.
- 🧩 **Gear sets:** 3 matching pieces give +4% XP, 5 give +12%.
- 🛠️ **Gear looks by material:** Wooden/Leather = Scavenger (straps, goggles, patches), Bronze/Iron = Dieselpunk (rivets, rust, porthole visors, gauges), Steel/Silver = Cyber knight (panel lines, glowing seams), Mythril/Obsidian = Neon cyberpunk (dark plates, neon lines), Dragonbone/Celestial = Mythic tech (horns, ridges, energy cores).
- 🎌 **Special sets:** Sea Rover, Ki Fighter, Shinobi, Shadow Hunter (anime-inspired, original designs), Deep Diver, Rust Mech and Alchemist. Pieces only come from the weekly boss (40% chance) and the Anime crate in the Shop. 3 and 5 pieces give set bonuses.
- 🎲 **Drop odds:** Epic and Legendary are rare (about 7% and 1% at the start, capped at 15% and 4%). The Shop shows your current odds.
- 🤒 **Sick day:** tap "I'm sick today" on the morning Daily Quest window (or "Feeling sick?" on the battle card later in the day, before you've done a quest) and pick Mild or Bad. Workouts disappear, your tasks become optional, and you get 3–4 small recovery quests (water, rest, something warm…). Finish 1 (Bad) or 2 (Mild) to heal 40% HP. No damage, and your streak is paused instead of lost. There's no limit: from sick day 4 on, only 1 easy quest is needed, and after 3+ sick days you get a welcome-back gift (gold + a potion) and 2 easier comeback days. Feeling better? Switch back from the battle card.
- 📲 **Enemy reminders (push notifications):** 4 times a day (you pick the times in Journey → Settings) today's enemy taunts you on your phone if your quests aren't done, even with the app closed. Quiet on rest days, sick days and once you've won. Needs cloud sync; on iPhone, add QuestFit to the Home Screen first (iOS 16.4+). Sent by the `send-reminders` Supabase function (see `supabase/functions/`), triggered every 15 minutes by pg_cron.
- 🐾 **Pets v2:** 10 pixel pets (Puppy, Slime, Cat, Owl, Baby Dragon, Spirit Fox, Turtle, Bunny, Drone Bot and the legendary Phoenix), each evolving at level 5 and 10 with a cutscene. Name your pet, see its mood (quests and treats make it happy: +25% bonus; it never gets sad), use its special move once a day from the battle card (Fetch, Absorb, Pounce, Wisdom, Fire Breath, Fox Fire, Shell Up, Hop Hop, Overclock, Rebirth), dress it up with accessories, and listen to it talk back to the enemy. Sometimes the phone reminder comes from your pet too.
- 🎖️ **Hunter rank:** a rank badge next to your name, from E up to S (levels 1, 5, 10, 18, 28 and 40), with a System popup when you rank up.
- 🔔 **Daily Quest notification:** the first time you open the app each day, a System window shows today's enemy, your quests, the reward and the penalty.
- 💫 **Premium feel:** pixel-art icons instead of emojis, a loot reveal (shaking chest, rarity beam, card flip, gold flash for Legendary, SET PIECE banner), XP and gold that count up, coins that fly into your purse, a check-off with a drawn tick and sparks, a breathing hero with a blade glint, and weapon-shaped slash trails.
- 🧑‍🎨 **Hero creator:** pick body (boy/girl), hair (8 styles), hair color, eye color, skin, scarf color, facial hair and glasses when you start (change them later under Gear → Appearance).
- 🎨 **Appearance:** hair styles and colors, skin tones, plus capes and pets you unlock.

**Progress**
- 🏅 **35 achievements.**
- 🌳 **Skill tree:** 1 point every 5 levels in Warrior, Scholar, Tank or Lucky.
- 📊 **Hero stats:** Strength, Endurance and Discipline grow from what you actually do.

**Daily variety**
- 🎲 **Quick Quests:** bored and have a few minutes? Roll a random 2, 5 or 15-minute workout or task (about 70 ideas, scaled to your level). Finish it in time for a ⚡ +25% speed bonus; 15% of them bring a 👾 wandering monster that drops gold or gear. They're bonus quests: they don't count toward the daily goal, and the first 5 each day give full rewards (50% after that).
- 🚌 **On the go:** a Quick Quest type for the bus, train or passenger seat: quiet, seated, phone-friendly challenges (learning, reading, podcasts, planning, journaling, mindfulness, discreet seated exercises), including 30-minute ones for a whole commute.
- ⭐ **Daily challenge:** a bonus quest each day.
- 🔄 **Swap:** reroll 1 workout per day.
- 😴 **Rest day:** pick a weekday. The enemy sleeps and one light activity keeps your streak.
- 📅 **Calendar, weekly chart and lifetime totals.**

**Habits**
- 📅 **Weekday quests:** your own quests can repeat every day, on certain weekdays (e.g. Gym on Mon/Wed/Fri) or today only.
- 🔥 **Streaks per habit** with a 30-day success rate, and **habit levels** (🥉 7, 🥈 30, 🥇 100, 💎 365 completions). See Journey → My habits.
- 🎁 **What's new:** a timeline of updates that opens once after each announced update. Open it again under **?**.
- 🛡️ **Battle rules:** tasks break the enemy's armor and workouts take its HP. Lost days leave wounds (less max HP until 2 wins in a row) and make the enemy hit harder, and it strikes early if nothing is done by 12:00.
- 💧 **Water counter:** tap + for every 100 ml (or Glass for 250 ml) and watch the bottle fill up. At 2 liters your water quest is ticked off by itself.
- 📝 **Notes** on finished quests; tap a day in the calendar to see what you did and your notes.
- 📊 **Weekly review** every Monday: wins, quests, top exercises, perfect habits, and tips for habits that slipped.
- 💪 **Progressive overload:** after doing a workout 10 times at the same amount, the app suggests a little more (you decide).

**Pets**
- 🐾 Pets hatch from **eggs** you earn (3-day streak, 7-day streak, 50 tasks, a wandering monster, 3 weekly bosses) or buy as a mystery egg. An egg hatches after 10 quests.
- Pets **grow to level 10** as you complete quests with them, giving a bonus that grows each level (gold, healing, crit, task XP or boss damage), and get bigger at levels 5 and 10.

**Practical**
- ☁️ **Cloud sync** between phone and computer with a free Supabase database. See [SUPABASE_SETUP.md](SUPABASE_SETUP.md).
- ❓ **Help and tour:** a first-time tour, plus help for every feature behind the ❓ button.
- 🔊 **Volume slider** and separate switches for sound effects and the enemy's talking blips.
- 📲 Installable app that works offline.
- 🔔 Daily reminder notification if the enemy isn't beaten by a time you choose.
- 🔄 **Backup and sync** between devices with a sync code or a backup file (Journey → Backup & sync).
- ⏱️ Built-in timer for timed workouts that completes the quest automatically.

## Project layout

```
index.html      page shell
manifest.json   app install info
sw.js           offline support (service worker)
icons/          app icons
css/style.css   styles
js/data.js      difficulties, workouts, enemies, gear, shop, achievements, cosmetics
js/game.js      game rules and saving (no DOM code)
js/art.js       pixel-style SVG hero, pets and enemies
js/sound.js     retro sound effects (Web Audio, no files)
js/taunts.js    enemy taunt lines and personalities
js/arena.js     animated battle scene
js/cloud.js     cloud sync (Supabase)
js/cloud-config.js  optional Supabase URL + anon key for all devices
js/ui.js        rendering and interaction
```
