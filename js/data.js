/* QuestFit — static game data */
'use strict';

const DIFFICULTIES = {
  beginner: {
    id: 'beginner', label: 'Beginner', icon: '🌱',
    blurb: 'Gentle start. Light reps, soft-hitting enemies.',
    baseW: 2, stepW: 5, maxW: 5,      // workouts required per day
    baseT: 2, stepT: 6, maxT: 5,      // tasks required per day
    rep: 1.0, repGrowth: 0.04,        // workout amount multiplier & per-level growth
    xp: 1.0, dmg: 0.6, tierOffset: 0, lootLuck: 0,
    // Missing a day costs less on Beginner: one wound at most, a calmer enemy, no noon attack, a lighter Penalty Zone.
    soft: { maxWounds: 1, anger: [1, 1.25], noon: false, penaltyMult: 1, penaltyXp: 0.25, forfeits: 1 },
  },
  intermediate: {
    id: 'intermediate', label: 'Intermediate', icon: '⚔️',
    blurb: 'Steady challenge. More quests, tougher enemies, better XP.',
    baseW: 3, stepW: 4, maxW: 6,
    baseT: 3, stepT: 5, maxT: 6,
    rep: 1.5, repGrowth: 0.05,
    xp: 1.25, dmg: 1.0, tierOffset: 1, lootLuck: 4,
  },
  hard: {
    id: 'hard', label: 'Hard', icon: '🔥',
    blurb: 'For veterans. Heavy reps, brutal enemies, best rewards.',
    baseW: 4, stepW: 3, maxW: 8,
    baseT: 3, stepT: 4, maxT: 7,
    rep: 2.2, repGrowth: 0.06,
    xp: 1.6, dmg: 1.5, tierOffset: 2, lootLuck: 8,
  },
};

/* Workout pool. base = amount at level 1 on Beginner. */
const WORKOUTS = [
  { id: 'pushups', attr: 'str',   name: 'Push-ups',          base: 8,  unit: 'reps',        xp: 25, icon: '💪' },
  { id: 'squats', attr: 'str',    name: 'Squats',            base: 12, unit: 'reps',        xp: 25, icon: '🦵' },
  { id: 'situps', attr: 'str',    name: 'Sit-ups',           base: 12, unit: 'reps',        xp: 20, icon: '🔄' },
  { id: 'plank', attr: 'end',     name: 'Plank',             base: 30, unit: 'sec',         xp: 20, icon: '🧱' },
  { id: 'lunges', attr: 'str',    name: 'Lunges',            base: 8,  unit: 'reps / leg',  xp: 25, icon: '🚶' },
  { id: 'jacks', attr: 'end',     name: 'Jumping jacks',     base: 25, unit: 'reps',        xp: 20, icon: '⭐' },
  { id: 'burpees', attr: 'end',   name: 'Burpees',           base: 6,  unit: 'reps',        xp: 35, icon: '💥' },
  { id: 'climbers', attr: 'end',  name: 'Mountain climbers', base: 20, unit: 'reps',        xp: 25, icon: '⛰️' },
  { id: 'bridges', attr: 'str',   name: 'Glute bridges',     base: 12, unit: 'reps',        xp: 20, icon: '🌉' },
  { id: 'wallsit', attr: 'end',   name: 'Wall sit',          base: 30, unit: 'sec',         xp: 25, icon: '🪑' },
  { id: 'walk', attr: 'end',      name: 'Walk or run',       base: 15, unit: 'min',         xp: 35, icon: '👟', growth: 0.5 },
  { id: 'stretch', attr: 'end',   name: 'Stretching',        base: 5,  unit: 'min',         xp: 15, icon: '🧘', growth: 0.5 },
  { id: 'superman', attr: 'str',  name: 'Superman hold',     base: 20, unit: 'sec',         xp: 20, icon: '🦸' },
  { id: 'calves', attr: 'str',    name: 'Calf raises',       base: 15, unit: 'reps',        xp: 15, icon: '🦶' },
];

const EFFORTS = {
  easy:   { label: 'Easy',   xp: 15 },
  medium: { label: 'Medium', xp: 25 },
  hard:   { label: 'Hard',   xp: 40 },
};

/* Water counter: a daily goal of 2 liters. One tap on + is 100 ml, a glass is 250 ml. */
/* The "What's new" timeline, newest first. Each player sees new entries once, the next time they open the app.
   To announce a change: add an entry at the top with a new id. Never reuse or change an old id. */
const UPDATES = [
  { id: 'raid', date: '2026-12-31', icon: '⚔️', title: 'Guild raids', items: [
    'Journey → Friends: make a guild or join one, up to 5 players.',
    'Fight one boss together each week. Your damage is how much of your own goal you do.',
    'If it falls, everyone who helped gets loot. Needs cloud sync.'] },
  { id: 'tower', date: '2026-12-31', icon: '🗼', title: 'The Endless Tower', items: [
    'Hero → Tower: short timed floors, a little harder each time, sized to your level.',
    'A guardian waits on every 10th floor with gear and Essence.',
    'Up to 3 new floors a day. Running out of time costs nothing.'] },
  { id: 'training', date: '2026-12-31', icon: '🏋️', title: 'Training mode', items: [
    'Tap Start training: your workouts one by one, set by set, with a rest timer.',
    'Leave any time and resume later.',
    'Gates have the same screen, against the clock.'] },
  { id: 'easier-day', date: '2026-12-31', icon: '✨', title: 'Easier every day', items: [
    'A Next quest card at the top: one tap on Done, or Skip for now.',
    'Your quests are grouped into morning, day and evening. Pick a time in Edit my quests.',
    'One morning window instead of several pop-ups.',
    'Beginner: a missed day now costs less.'] },
  { id: 'your-level', date: '2026-12-30', icon: '🎯', title: 'Quests that fit you', items: [
    'Daily challenges now follow your difficulty and level.',
    'After an exercise, tap Too easy or Too hard. The next one is adjusted for you.'] },
  { id: 'battle-rules', date: '2026-12-26', icon: '🛡️', title: 'Battles got smarter', items: [
    'Enemies wear armor. Tasks break it, then workouts hit twice as hard.',
    'A lost day leaves a wound: less max HP until you win 2 days in a row.',
    'Lose again and the enemy gets angrier and hits harder.',
    'No quest done by 12:00? The enemy strikes early.'] },
  { id: 'pixel-icons', date: '2026-12-26', icon: '🎨', title: 'Pixel icons everywhere', items: ['About 150 new hand-drawn icons replace the emojis.'] },
  { id: 'water', date: '2026-12-26', icon: '💧', title: 'Water counter', items: ['Tap + for every 100 ml. At 2 liters your water quest is done.'] },
  { id: 'friends', date: '2026-12-19', icon: '👥', title: 'Friends', items: ['Add friends with a code and compare your week on the leaderboard.'] },
  { id: 'looks', date: '2026-12-19', icon: '👀', title: 'New looks', items: ['Redrawn hair, beards and glasses, plus 6 eye shapes and 12 eye colors.'] },
  { id: 'system', date: '2026-12-18', icon: '🌀', title: 'The System', items: ['Gates, a Shadow Army, rank exams, hidden quests and the Gift Vault.'] },
  { id: 'pixel-art', date: '2026-12-18', icon: '👾', title: 'New pixel art', items: ['Your hero, all enemies, pets and gear were redrawn.'] },
];
/* Battle rules.
   armorShare: how much weaker workouts are while the enemy's armor is whole (tasks break the armor).
   anger: how hard the enemy hits after 0, 1, 2+ lost days in a row. wound: max HP lost per lost day.
   noon*: the enemy strikes early if nothing is done by that hour, for a part of its normal attack. */
/* The time of day for your own quests. from/to are hours. */
const TIMES_OF_DAY = {
  morning: { label: 'Morning', icon: '🌅', from: 0, to: 12 },
  day:     { label: 'Day',     icon: '☀️', from: 12, to: 17 },
  evening: { label: 'Evening', icon: '🌙', from: 17, to: 24 },
  any:     { label: 'Any time', icon: '📜' },
};
/* The Endless Tower. A floor's amounts are your usual workout amount times
   start + grow per floor (max maxMult). Every guardianEvery floors a guardian waits. */
const TOWER = { perDay: 3, start: 0.5, grow: 0.04, maxMult: 2.5, minutes: 10, guardianMinutes: 20, guardianEvery: 10 };
/* Guild raids: one shared boss a week. Each player's damage is the share of their OWN weekly goal they've done
   (up to 150%), so every difficulty counts the same. The boss has perMember HP for every player. */
const RAID = {
  perMember: 80, minMembers: 2, maxMembers: 5, goalDays: 6, essence: 3, gold: 300, xp: 250,
  bosses: [
    { name: 'The Slumber Titan', tier: 4 }, { name: 'The Sugar Sovereign', tier: 1 }, { name: 'The Couch Colossus', tier: 5 },
    { name: 'The Doomscroll Hydra', tier: 7 }, { name: 'The Excuse Emperor', tier: 10 }, { name: 'The Snooze Warlord', tier: 2 },
  ],
};
const BATTLE = { armorShare: 0.5, anger: [1, 1.5, 2], wound: 0.1, maxWounds: 3, healWins: 2, noonHour: 12, noonHit: 0.25 };
const WATER = { goal: 2000, step: 100, glass: 250, max: 10000, quest: 'Drink 2 liters of water' };

const DEFAULT_TASKS = [
  { title: WATER.quest, effort: 'easy',   kind: 'task' },
  { title: 'Make your bed',           effort: 'easy',   kind: 'task' },
  { title: 'Read for 15 minutes',     effort: 'medium', kind: 'task' },
  { title: 'Tidy up for 10 minutes',  effort: 'easy',   kind: 'task' },
  { title: 'No phone 30 min before bed', effort: 'medium', kind: 'task' },
];

/* Enemies, ordered by tier. Drawn by art.js from these traits. */
/* Enemies are bad habits, ordered by tier (pixel art in sprites.js). */
const ENEMIES = [
  { name: 'Excuse Goblin' }, { name: 'Sugar Imp' }, { name: 'Snooze Knight' }, { name: 'Static Ninja' },
  { name: 'Couch Golem' }, { name: 'Doomscroll Demon' }, { name: 'Burnout Wraith' }, { name: 'Overthink Owl' },
  { name: 'Fast Food Ogre' }, { name: 'Deadline Reaper' }, { name: 'Sloth Dragon' },
];
/* Names used before the redesign, so saved enemies can be renamed. */
const OLD_ENEMY_NAMES = ['Slime', 'Bog Goblin', 'Bone Rattler', 'Shadow Wolf', 'Cave Orc', 'Stone Troll', 'Frost Wraith', 'Iron Golem', 'Ember Drake', 'Void Lich', 'Elder Dragon'];
const ENEMY_ADJECTIVES = ['Grumpy', 'Lazy', 'Sneaky', 'Furious', 'Ancient', 'Hungry', 'Sleepy', 'Wicked', 'Mighty', 'Cursed'];

/* Gear */
const SLOTS = {
  weapon: { label: 'Weapon', icon: '🗡️', bases: ['Sword', 'Axe', 'Blade', 'Hammer'] },
  helmet: { label: 'Helmet', icon: '⛑️', bases: ['Helm', 'Hood', 'Visor', 'Crown'] },
  armor:  { label: 'Armor',  icon: '🛡️', bases: ['Chestplate', 'Tunic', 'Mail', 'Cuirass'] },
  shield: { label: 'Shield', icon: '🔰', bases: ['Shield', 'Buckler', 'Aegis', 'Bulwark'] },
  boots:  { label: 'Boots',  icon: '🥾', bases: ['Boots', 'Greaves', 'Treads', 'Sabatons'] },
};
const MATERIALS = ['Wooden', 'Leather', 'Bronze', 'Iron', 'Steel', 'Silver', 'Mythril', 'Obsidian', 'Dragonbone', 'Celestial'];
const RARITIES = {
  common:    { label: 'Common',    color: '#9ca3af', min: 2,  max: 3,  weight: 60 },
  rare:      { label: 'Rare',      color: '#3b82f6', min: 4,  max: 6,  weight: 28 },
  epic:      { label: 'Epic',      color: '#a855f7', min: 7,  max: 10, weight: 10 },
  legendary: { label: 'Legendary', color: '#f59e0b', min: 12, max: 15, weight: 2 },
};
const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];

/* Rank titles by level */
const RANKS = [
  { level: 1,  title: 'Novice' },
  { level: 3,  title: 'Squire' },
  { level: 6,  title: 'Adventurer' },
  { level: 10, title: 'Knight' },
  { level: 15, title: 'Champion' },
  { level: 20, title: 'Hero' },
  { level: 30, title: 'Legend' },
  { level: 40, title: 'Mythic' },
];

/* ---------- v2: engagement features ---------- */

const ATTRS = {
  str: { label: 'Strength',   icon: '💪', color: '#ef4444', blurb: 'Grows from strength workouts' },
  end: { label: 'Endurance',  icon: '🫀', color: '#22c55e', blurb: 'Grows from cardio and holds' },
  dis: { label: 'Discipline', icon: '🧠', color: '#60a5fa', blurb: 'Grows from daily tasks' },
};

const SKILLS = {
  warrior: { label: 'Warrior', icon: '⚔️', max: 5, desc: '+5% XP from workouts per point' },
  scholar: { label: 'Scholar', icon: '📚', max: 5, desc: '+5% XP from tasks per point' },
  tank:    { label: 'Tank',    icon: '🛡️', max: 5, desc: '+10 max HP per point' },
  lucky:   { label: 'Lucky',   icon: '🍀', max: 5, desc: '+3% crit chance and better loot per point' },
};

const SHOP = [
  { id: 'potion', name: 'Health potion', icon: '🧪', desc: 'Restores 40% of your HP.', price: () => 50 },
  { id: 'shield', name: 'Streak shield', icon: '🛡️', desc: 'Saves your streak once if you lose a day. Used automatically. Max 3.', price: () => 150, max: 3 },
  { id: 'crate',  name: 'Gear crate',    icon: '📦', desc: 'A random piece of gear for your level.', price: (lvl) => 120 + lvl * 10 },
  { id: 'treat',  name: 'Pet treat',     icon: '🍖', desc: 'Your pet gets happier (+25 mood). Happy pets give +25% bonus.', price: () => 40 },
  { id: 'egg',    name: 'Mystery egg',   icon: '🥚', desc: 'A random pet egg you don\'t have yet. Hatches after 10 quests.', price: () => 600 },
  { id: 'epic',   name: 'Epic crate',    icon: '💎', desc: 'Guaranteed Epic or Legendary gear.', price: (lvl) => 450 + lvl * 20 },
];

/* Daily challenges. They follow each player's difficulty and level:
   ex + mult: that many times the amount the app would give you in that exercise (or 1.6 x your own quest, if that is more).
   n: [Beginner, Intermediate, Hard] at level 1, growing a little per level up to max.
   t can also be a list of three texts, one per difficulty. */
const CHALLENGES = [
  { t: 'Plank for {n} in total (breaks allowed)', ex: 'plank', mult: 2.5, kind: 'workout', icon: '🧱' },
  { t: 'Walk {n} steps', n: [5000, 7500, 10000], grow: 0.02, round: 500, max: 15000, kind: 'workout', icon: '👣' },
  { t: '{n} push-ups spread over the day', ex: 'pushups', mult: 2.5, kind: 'workout', icon: '💪' },
  { t: '{n} squats in a row', ex: 'squats', mult: 1.8, kind: 'workout', icon: '🦵' },
  { t: ['Take the stairs instead of the elevator 3 times', 'Take the stairs all day', 'Take the stairs all day, two steps at a time'], kind: 'workout', icon: '🪜' },
  { t: 'Stretch for {n} minutes', ex: 'stretch', mult: 2, kind: 'workout', icon: '🧘' },
  { t: '{n} minutes of jumping rope or jacks', n: [3, 5, 8], grow: 0.03, round: 1, max: 15, kind: 'workout', icon: '⭐' },
  { t: 'End your shower with {n} seconds of cold water', n: [15, 30, 60], grow: 0.04, round: 5, max: 180, kind: 'task', icon: '🚿' },
  { t: ['No soda today', 'No candy or soda today', 'No added sugar today'], kind: 'task', icon: '🍬' },
  { t: ['Drink water with every meal', 'Only drink water until 18:00', 'Only drink water today'], kind: 'task', icon: '💧' },
  { t: 'Meditate for {n} minutes', n: [5, 10, 15], grow: 0.02, round: 1, max: 30, kind: 'task', icon: '🧘' },
  { t: ['No social media until 12:00', 'No social media until 15:00', 'No social media until 18:00'], kind: 'task', icon: '📵' },
  { t: 'Cook a healthy meal', kind: 'task', icon: '🥗' },
  { t: ['Go to bed before 23:30', 'Go to bed before 23:00', 'Go to bed before 22:30'], kind: 'task', icon: '🛌' },
  { t: 'Write down 3 things you are grateful for', kind: 'task', icon: '📝' },
  { t: 'Spend {n} minutes outside', n: [15, 20, 30], grow: 0.02, round: 5, max: 60, kind: 'task', icon: '🌳' },
];
/* Personal fit per exercise: each "Too easy" is one step up, each "Too hard" one step down. */
const FIT = { step: 1.15, min: -5, max: 10 };

const BOSS_TITLES = ['Warlord', 'Overlord', 'Tyrant', 'Dread King', 'Destroyer', 'Ancient One'];

const TAUNTS = {
  fresh:    ["You'll never finish those squats…", 'Back to bed, little hero.', "I've already won. You're still in pajamas.", 'Workouts? Ha! Not today.', "Go on, scroll your phone. I'll wait."],
  hurt:     ['Lucky hit! That won\'t happen again.', 'Is that all you\'ve got?', "Okay, that one stung. Barely.", 'Hmph. Keep dreaming.'],
  almost:   ['N-no, not the plank!', 'Wait, wait! Let\'s talk about this!', "I'm feeling a bit… wobbly.", 'Please, no more push-ups!'],
  beaten:   ['You win this time…', 'I\'ll be back tomorrow. Stronger!', 'Ugh… so many reps…', '*faints dramatically*'],
  sleeping: ['Zzz… rest day… zzz…', '*snores loudly*', 'Zzz… do a little stretch… zzz…'],
};

const LOOKS = {
  hairStyles: ['Short', 'Spiky', 'Long', 'Mohawk', 'Ponytail', 'Bald', 'Bob', 'Buns'],
  bodies: ['Boy', 'Girl'],
  beards: ['None', 'Stubble', 'Mustache', 'Goatee', 'Full beard'],
  glasses: ['None', 'Round', 'Square', 'Shades'],
  hairColors: ['#5b3a1e', '#1f1f1f', '#e8c15a', '#b4441e', '#e5e7eb', '#3b82f6', '#ec4899', '#22c55e'],
  skins: ['#f2c29b', '#e0a87a', '#c68642', '#8d5524', '#5c3a1e'],
  capes: [
    { id: 'red', clue: 'Some doors don\'t let you leave.',     name: 'Red Cape',     color: '#dc2626', req: { level: 5 } },
    { id: 'emerald', name: 'Emerald Cape', color: '#059669', req: { ach: 'streak_7' } },
    { id: 'royal',   name: 'Royal Cape',   color: '#2563eb', req: { level: 10 } },
    { id: 'shadow',  name: 'Shadow Cape',  color: '#4c1d95', req: { ach: 'boss_1' } },
    { id: 'gold',    name: 'Golden Cape',  color: '#d97706', req: { level: 20 } },
  ],
  pets: [
    { id: 'dog',    name: 'Puppy' },
    { id: 'slime',  name: 'Pet Slime' },
    { id: 'cat',    name: 'Cat' },
    { id: 'owl',    name: 'Owl' },
    { id: 'dragon', name: 'Baby Dragon' },
  ],
};

/* Achievements. test(s, ctx) runs against the save; ctx = { hour, perfect, combo } */
const ACHIEVEMENTS = [
  { id: 'first_quest', icon: '👣', name: 'First Step',       desc: 'Complete your first quest',          test: s => s.stats.workouts + s.stats.tasks >= 1 },
  { id: 'first_blood', icon: '🗡️', name: 'First Blood',      desc: 'Defeat your first enemy',            test: s => s.stats.enemies >= 1 },
  { id: 'enemies_10',  icon: '🏹', name: 'Monster Hunter',   desc: 'Defeat 10 enemies',                  test: s => s.stats.enemies >= 10 },
  { id: 'enemies_50',  icon: '☠️', name: 'Slayer',           desc: 'Defeat 50 enemies',                  test: s => s.stats.enemies >= 50 },
  { id: 'boss_1',      icon: '👑', name: 'Boss Slayer',      desc: 'Defeat a weekly boss',               test: s => s.stats.bosses >= 1 },
  { id: 'boss_5',      icon: '🐲', name: "Overlord's Bane",  desc: 'Defeat 5 weekly bosses',             test: s => s.stats.bosses >= 5 },
  { id: 'streak_3',    icon: '🔥', name: 'On a Roll',        desc: 'Reach a 3-day streak',               test: s => s.hero.bestStreak >= 3 },
  { id: 'streak_7',    icon: '⛓️', name: 'Iron Will',        desc: 'Reach a 7-day streak',               test: s => s.hero.bestStreak >= 7 },
  { id: 'streak_30',   icon: '🌋', name: 'Unstoppable',      desc: 'Reach a 30-day streak',              test: s => s.hero.bestStreak >= 30 },
  { id: 'workouts_10', icon: '🏋️', name: 'Getting Started',  desc: 'Complete 10 workouts',               test: s => s.stats.workouts >= 10 },
  { id: 'workouts_100',icon: '💯', name: 'Centurion',        desc: 'Complete 100 workouts',              test: s => s.stats.workouts >= 100 },
  { id: 'workouts_500',icon: '🗿', name: 'Titan',            desc: 'Complete 500 workouts',              test: s => s.stats.workouts >= 500 },
  { id: 'tasks_10',    icon: '📋', name: 'Organized',        desc: 'Complete 10 tasks',                  test: s => s.stats.tasks >= 10 },
  { id: 'tasks_100',   icon: '🦉', name: 'Taskmaster',       desc: 'Complete 100 tasks',                 test: s => s.stats.tasks >= 100 },
  { id: 'level_5',     icon: '⭐', name: 'Adventurer',       desc: 'Reach level 5',                      test: (s, c) => c.level >= 5 },
  { id: 'level_10',    icon: '🌟', name: 'Knighted',         desc: 'Reach level 10',                     test: (s, c) => c.level >= 10 },
  { id: 'level_20',    icon: '💫', name: 'Hero of Legend',   desc: 'Reach level 20',                     test: (s, c) => c.level >= 20 },
  { id: 'level_30',    icon: '🌠', name: 'Mythic',           desc: 'Reach level 30',                     test: (s, c) => c.level >= 30 },
  { id: 'crit_1',      icon: '💥', name: 'Critical!',        desc: 'Land a critical hit',                test: s => s.stats.crits >= 1 },
  { id: 'crit_25',     icon: '🎯', name: 'Sharp Eye',        desc: 'Land 25 critical hits',              test: s => s.stats.crits >= 25 },
  { id: 'combo_3',     icon: '⚡', name: 'Combo Starter',    desc: 'Reach a ×3 combo',                   test: s => s.stats.maxCombo >= 3 },
  { id: 'combo_6',     icon: '🌩️', name: 'Combo King',       desc: 'Reach a ×6 combo',                   test: s => s.stats.maxCombo >= 6 },
  { id: 'early_bird',  icon: '🐦', name: 'Early Bird',       desc: 'Beat the enemy before noon',         test: s => s.stats.earlyWins >= 1 },
  { id: 'night_owl',   icon: '🌙', name: 'Night Owl',        desc: 'Complete a quest after 22:00',       test: (s, c) => c.hour >= 22 },
  { id: 'perfect',     icon: '✨', name: 'Perfectionist',    desc: 'Complete every quest in a day',      test: (s, c) => c.perfect },
  { id: 'legendary',   icon: '🏆', name: 'Legendary!',       desc: 'Own a Legendary item',               test: s => s.inventory.some(i => i.rarity === 'legendary') },
  { id: 'full_set',    icon: '🧥', name: 'Fashionista',      desc: 'Wear a full 5-piece gear set',       test: (s, c) => c.setCount >= 5 },
  { id: 'gold_1000',   icon: '💰', name: 'Moneybags',        desc: 'Earn 1,000 gold in total',           test: s => s.stats.goldEarned >= 1000 },
  { id: 'chests_10',   icon: '🗝️', name: 'Treasure Hunter',  desc: 'Open 10 daily chests',               test: s => s.stats.chests >= 10 },
  { id: 'challenge_1', icon: '🎖️', name: 'Challenger',       desc: 'Complete a daily challenge',         test: s => s.stats.challenges >= 1 },
  { id: 'challenge_10',icon: '🥇', name: 'Daredevil',        desc: 'Complete 10 daily challenges',       test: s => s.stats.challenges >= 10 },
  { id: 'timer_10',    icon: '⏱️', name: 'Timekeeper',       desc: 'Finish 10 workouts with the timer',  test: s => s.stats.timers >= 10 },
  { id: 'bestiary_5',  icon: '📖', name: 'Monster Expert',   desc: 'Defeat 5 different monster types',   test: s => Object.keys(s.bestiary).length >= 5 },
  { id: 'pushups_1000',icon: '🦾', name: 'Push-up Pro',      desc: 'Do 1,000 push-ups in total',         test: s => (s.stats.reps.pushups || 0) >= 1000 },
  { id: 'potion_1',    icon: '🧪', name: 'Quick Fix',        desc: 'Drink a health potion',              test: s => s.stats.potions >= 1 },
  { id: 'pet_1',       icon: '🐣', name: 'Hatchling',        desc: 'Hatch your first pet',               test: s => Object.values(s.pets || {}).some(p => p.status === 'hatched') },
  { id: 'pet_max',     icon: '🐾', name: 'Best Friends',     desc: 'Raise a pet to level 10',            test: s => Object.values(s.pets || {}).some(p => p.level >= 10) },
  { id: 'habit_bronze',icon: '🥉', name: 'Habit Forming',    desc: 'Get a habit to Bronze (7 times)',    test: s => Object.values(s.habits || {}).some(h => h.total >= 7) },
  { id: 'habit_gold',  icon: '🥇', name: 'Creature of Habit', desc: 'Get a habit to Gold (100 times)',   test: s => Object.values(s.habits || {}).some(h => h.total >= 100) },
  { id: 'go_10',       icon: '🚌', name: 'Road Scholar',     desc: 'Complete 10 on-the-go quests',       test: s => (s.stats.onTheGo || 0) >= 10 },
  { id: 'quick_10',    icon: '🎲', name: 'Side Quester',     desc: 'Complete 10 Quick Quests',           test: s => (s.stats.quick || 0) >= 10 },
  { id: 'quick_50',    icon: '🎰', name: 'Never Bored',      desc: 'Complete 50 Quick Quests',           test: s => (s.stats.quick || 0) >= 50 },
  { id: 'monster_1',   icon: '👾', name: 'Monster Ambush',   desc: 'Defeat a wandering monster',         test: s => (s.stats.monsters || 0) >= 1 },
  { id: 'reforge_1',   icon: '🔨', name: 'Blacksmith',       desc: 'Reforge a piece of gear',            test: s => (s.stats.reforges || 0) >= 1 },
  { id: 'unique_1',    icon: '🌟', name: 'One of a Kind',    desc: 'Equip gear with a unique power',     test: (s, c) => c.uniques >= 1 },
  { id: 'power_50',    icon: '🔥', name: 'Heavy Hitter',     desc: 'Reach +50% Power from gear',         test: (s, c) => c.power >= 50 },
];

/* ---------- v3: gear effects ---------- */
/* Random bonus effects on rare+ gear. min/max scale up with the item's material tier. */
const EFFECTS = {
  power:  { label: 'Power',      icon: '⚔️', unit: '%',   min: 6, max: 14, perTier: 2,   color: '#ef4444', suffix: 'of Fury',     desc: v => `+${v}% damage to bosses` },
  crit:   { label: 'Precision',  icon: '💥', unit: '%',   min: 2, max: 5,  perTier: 0.5, color: '#facc15', suffix: 'of Precision', desc: v => `+${v}% critical hit chance` },
  gold:   { label: 'Fortune',    icon: '🪙', unit: '%',   min: 8, max: 18, perTier: 2,   color: '#f59e0b', suffix: 'of Greed',     desc: v => `+${v}% gold from everything` },
  hp:     { label: 'Vitality',   icon: '❤️', unit: '',    min: 6, max: 14, perTier: 2,   color: '#f43f5e', suffix: 'of the Bear',  desc: v => `+${v} max HP` },
  armor:  { label: 'Armor',      icon: '🛡️', unit: '%',   min: 4, max: 8,  perTier: 1,   color: '#94a3b8', suffix: 'of the Wall',  desc: v => `−${v}% damage taken at night` },
  luck:   { label: 'Luck',       icon: '🍀', unit: '',    min: 3, max: 7,  perTier: 1,   color: '#22c55e', suffix: 'of Clovers',   desc: v => `+${v} luck (rarer loot)` },
  regen:  { label: 'Regen',      icon: '💚', unit: '',    min: 1, max: 3,  perTier: 0.3, color: '#4ade80', suffix: 'of Mending',   desc: v => `Heal ${v} HP per quest` },
  combo:  { label: 'Swiftness',  icon: '⚡', unit: ' min', min: 2, max: 5,  perTier: 0.5, color: '#a855f7', suffix: 'of the Wind',  desc: v => `Combo window +${v} min` },
};
/* Which effects each slot tends to roll (more entries = more likely). */
const SLOT_EFFECTS = {
  weapon: ['power', 'power', 'power', 'crit', 'crit', 'gold', 'regen'],
  helmet: ['crit', 'luck', 'luck', 'hp', 'gold', 'armor'],
  armor:  ['hp', 'hp', 'armor', 'armor', 'regen', 'gold'],
  shield: ['armor', 'armor', 'armor', 'hp', 'hp', 'power'],
  boots:  ['combo', 'combo', 'combo', 'regen', 'luck', 'gold'],
};
const EFFECT_COUNT = { common: 0, rare: 1, epic: 2, legendary: 2 };

/* One unique power on every Legendary item. */
const UNIQUES = {
  executioner: { name: 'Executioner', icon: '🪓', color: '#dc2626', desc: 'Critical hits deal ×3 instead of ×2' },
  phoenix:     { name: 'Phoenix',     icon: '🔥', color: '#fb923c', desc: 'Once per week, survive a knockout with 1 HP' },
  midas:       { name: 'Midas',       icon: '👑', color: '#fbbf24', desc: 'Double gold from enemies and chests' },
  secondwind:  { name: 'Second Wind', icon: '🌬️', color: '#38bdf8', desc: 'Your first quest each day gives ×1.5 XP and double boss damage' },
  timelord:    { name: 'Time Lord',   icon: '⏳', color: '#c084fc', desc: 'Combo window 30 min and combo bonus up to +80%' },
  vampire:     { name: 'Vampiric',    icon: '🦇', color: '#be123c', desc: 'Critical hits heal 15 HP' },
};

/* ---------- v4: Quick Quests ---------- */
/* {n} is replaced with an amount scaled to level and difficulty (base/unit). time = minutes it takes. */
const QUICK_QUESTS = [
  // ⚡ 2-minute workouts
  { kind: 'workout', time: 2, icon: '🦵', t: '{n} squats', base: 12, unit: 'reps', ex: 'squats' },
  { kind: 'workout', time: 2, icon: '💪', t: '{n} push-ups', base: 8, unit: 'reps', ex: 'pushups' },
  { kind: 'workout', time: 2, icon: '⭐', t: '{n} jumping jacks', base: 30, unit: 'reps', ex: 'jacks' },
  { kind: 'workout', time: 2, icon: '🧱', t: 'Plank for {n} seconds', base: 30, unit: 'sec', ex: 'plank' },
  { kind: 'workout', time: 2, icon: '🦶', t: '{n} calf raises', base: 20, unit: 'reps', ex: 'calves' },
  { kind: 'workout', time: 2, icon: '🔄', t: '{n} sit-ups', base: 12, unit: 'reps', ex: 'situps' },
  { kind: 'workout', time: 2, icon: '🪑', t: 'Wall sit for {n} seconds', base: 30, unit: 'sec', ex: 'wallsit' },
  { kind: 'workout', time: 2, icon: '🚶', t: '{n} lunges per leg', base: 8, unit: 'reps', ex: 'lunges' },
  { kind: 'workout', time: 2, icon: '🌉', t: '{n} glute bridges', base: 15, unit: 'reps', ex: 'bridges' },
  { kind: 'workout', time: 2, icon: '⛰️', t: '{n} mountain climbers', base: 20, unit: 'reps', ex: 'climbers' },
  { kind: 'workout', time: 2, icon: '🦸', t: 'Superman hold for {n} seconds', base: 20, unit: 'sec', ex: 'superman' },
  { kind: 'workout', time: 2, icon: '💥', t: '{n} burpees', base: 5, unit: 'reps', ex: 'burpees' },
  { kind: 'workout', time: 2, icon: '🪜', t: 'Run up and down the stairs {n} times', base: 3, unit: 'times' },
  { kind: 'workout', time: 2, icon: '🙆', t: 'Neck and shoulder rolls for 2 minutes', fixedTimer: 120 },
  // ⏱️ 5-minute workouts
  { kind: 'workout', time: 5, icon: '🧘', t: 'Full-body stretch for 5 minutes', fixedTimer: 300 },
  { kind: 'workout', time: 5, icon: '🔁', t: 'Mini circuit: {n} squats, {n} push-ups, {n} sit-ups', base: 10, unit: 'reps' },
  { kind: 'workout', time: 5, icon: '💃', t: 'Dance to 2 of your favorite songs' },
  { kind: 'workout', time: 5, icon: '🪢', t: 'Jump rope (or pretend!) for {n} seconds', base: 90, unit: 'sec' },
  { kind: 'workout', time: 5, icon: '💥', t: '{n} burpees', base: 10, unit: 'reps', ex: 'burpees' },
  { kind: 'workout', time: 5, icon: '🧱', t: 'Plank challenge: {n} seconds in total', base: 60, unit: 'sec', ex: 'plank' },
  { kind: 'workout', time: 5, icon: '🥊', t: 'Shadow boxing for 3 minutes', fixedTimer: 180 },
  { kind: 'workout', time: 5, icon: '🧘', t: '5-minute yoga flow', fixedTimer: 300 },
  { kind: 'workout', time: 5, icon: '🚶', t: 'Quick walk around the block' },
  { kind: 'workout', time: 5, icon: '⭐', t: '{n} jumping jacks', base: 60, unit: 'reps', ex: 'jacks' },
  { kind: 'workout', time: 5, icon: '🦵', t: 'Squat challenge: {n} squats', base: 30, unit: 'reps', ex: 'squats' },
  // 🕐 15-minute workouts
  { kind: 'workout', time: 15, icon: '👟', t: 'Brisk walk for {n} minutes', base: 15, unit: 'min', ex: 'walk', growth: 0.3 },
  { kind: 'workout', time: 15, icon: '🏃', t: 'Go for a 15-minute jog', fixedTimer: 900 },
  { kind: 'workout', time: 15, icon: '🔁', t: 'Circuit: 3 rounds of {n} squats, push-ups and sit-ups', base: 10, unit: 'reps' },
  { kind: 'workout', time: 15, icon: '🧘', t: '15 minutes of yoga or stretching', fixedTimer: 900 },
  { kind: 'workout', time: 15, icon: '🚴', t: 'Bike ride for 15 minutes' },
  { kind: 'workout', time: 15, icon: '📺', t: 'Do a 15-minute workout video' },
  { kind: 'workout', time: 15, icon: '⚽', t: 'Play an active game or sport for 15 minutes' },
  { kind: 'workout', time: 15, icon: '🪜', t: 'Stair workout: {n} rounds up and down', base: 8, unit: 'rounds' },
  // ⚡ 2-minute tasks
  { kind: 'task', time: 2, icon: '💧', t: 'Drink a full glass of water' },
  { kind: 'task', time: 2, icon: '🛏️', t: 'Make your bed' },
  { kind: 'task', time: 2, icon: '📦', t: 'Put 5 things back where they belong' },
  { kind: 'task', time: 2, icon: '🌬️', t: 'Take 10 slow, deep breaths' },
  { kind: 'task', time: 2, icon: '📝', t: 'Write down one thing you are grateful for' },
  { kind: 'task', time: 2, icon: '📱', t: "Text a friend you haven't talked to in a while" },
  { kind: 'task', time: 2, icon: '🗂️', t: 'Clear your desk surface' },
  { kind: 'task', time: 2, icon: '🖼️', t: 'Delete 20 old photos or screenshots' },
  { kind: 'task', time: 2, icon: '🪟', t: 'Open a window and get fresh air' },
  { kind: 'task', time: 2, icon: '📋', t: "Plan tomorrow's top 3 tasks" },
  { kind: 'task', time: 2, icon: '🍎', t: 'Eat a piece of fruit' },
  { kind: 'task', time: 2, icon: '😊', t: 'Give someone a genuine compliment' },
  // ⏱️ 5-minute tasks
  { kind: 'task', time: 5, icon: '🗄️', t: 'Tidy one drawer or shelf' },
  { kind: 'task', time: 5, icon: '🍽️', t: 'Do the dishes or empty the dishwasher' },
  { kind: 'task', time: 5, icon: '📖', t: 'Read 5 pages of a book' },
  { kind: 'task', time: 5, icon: '📧', t: 'Clear 20 emails from your inbox' },
  { kind: 'task', time: 5, icon: '🧘', t: 'Meditate for 5 minutes', fixedTimer: 300 },
  { kind: 'task', time: 5, icon: '🥕', t: 'Prepare a healthy snack' },
  { kind: 'task', time: 5, icon: '📓', t: 'Write a short journal entry' },
  { kind: 'task', time: 5, icon: '🪴', t: 'Water the plants or take out the trash' },
  { kind: 'task', time: 5, icon: '🗣️', t: 'Learn 5 words in a new language' },
  { kind: 'task', time: 5, icon: '🧽', t: 'Wipe down the kitchen counters' },
  { kind: 'task', time: 5, icon: '✂️', t: 'Unsubscribe from 5 newsletters' },
  { kind: 'task', time: 5, icon: '📞', t: 'Call a family member' },
  // 🕐 15-minute tasks
  { kind: 'task', time: 15, icon: '🧹', t: 'Clean one room for 15 minutes', fixedTimer: 900 },
  { kind: 'task', time: 15, icon: '📚', t: 'Read for 15 minutes', fixedTimer: 900 },
  { kind: 'task', time: 15, icon: '🥗', t: "Meal prep tomorrow's lunch" },
  { kind: 'task', time: 15, icon: '🛍️', t: 'Declutter: fill a bag with things to donate' },
  { kind: 'task', time: 15, icon: '🎓', t: 'Learn something new with a 15-minute tutorial' },
  { kind: 'task', time: 15, icon: '👕', t: 'Fold and put away laundry' },
  { kind: 'task', time: 15, icon: '🎯', t: 'Work 15 focused minutes on a personal project', fixedTimer: 900 },
  { kind: 'task', time: 15, icon: '🗓️', t: 'Plan your week' },
  { kind: 'task', time: 15, icon: '🌳', t: 'Go outside without your phone for 15 minutes', fixedTimer: 900 },
  { kind: 'task', time: 15, icon: '🎸', t: 'Practice an instrument or hobby' },
  { kind: 'task', time: 15, icon: '🧺', t: 'Vacuum the floors' },
];
/* 🚌 On the go: quiet, seated, phone-friendly challenges for the bus, train or passenger seat. */
QUICK_QUESTS.push(
  // ⚡ 2 min
  { go: true, kind: 'workout', time: 2, icon: '🧍', t: 'Sit up straight: shoulders back and down for 2 minutes', fixedTimer: 120 },
  { go: true, kind: 'workout', time: 2, icon: '🦶', t: '{n} seated calf raises', base: 25, unit: 'reps', ex: 'calves' },
  { go: true, kind: 'workout', time: 2, icon: '💪', t: 'Brace your core: 5 × 15-second holds', fixedTimer: 120 },
  { go: true, kind: 'task', time: 2, icon: '🌬️', t: 'Box breathing: in 4, hold 4, out 4, hold 4, for 2 minutes', fixedTimer: 120 },
  { go: true, kind: 'task', time: 2, icon: '📝', t: 'Write down 3 things you are grateful for in your notes app' },
  { go: true, kind: 'task', time: 2, icon: '💬', t: 'Send a kind message to someone you care about' },
  { go: true, kind: 'task', time: 2, icon: '🖼️', t: 'Delete 20 old photos or screenshots' },
  { go: true, kind: 'task', time: 2, icon: '🎯', t: 'Write down your top 3 goals for today' },
  // ⏱️ 5 min
  { go: true, kind: 'workout', time: 5, icon: '🙆', t: 'Seated neck, shoulder and wrist stretches', fixedTimer: 300 },
  { go: true, kind: 'workout', time: 5, icon: '🍑', t: '{n} glute squeezes (hold each for 3 seconds)', base: 20, unit: 'reps' },
  { go: true, kind: 'task', time: 5, icon: '🗣️', t: 'Practice a language in a language app for 5 minutes', fixedTimer: 300 },
  { go: true, kind: 'task', time: 5, icon: '📖', t: 'Read 5 pages of a book or e-book' },
  { go: true, kind: 'task', time: 5, icon: '📧', t: 'Clear 20 emails from your inbox' },
  { go: true, kind: 'task', time: 5, icon: '✂️', t: 'Unsubscribe from 5 newsletters or apps that spam you' },
  { go: true, kind: 'task', time: 5, icon: '🧘', t: 'Guided breathing or meditation with headphones', fixedTimer: 300 },
  { go: true, kind: 'task', time: 5, icon: '📋', t: 'Plan your evening: what will you do after work?' },
  { go: true, kind: 'task', time: 5, icon: '💡', t: 'Brainstorm 10 ideas for something you want to improve' },
  { go: true, kind: 'task', time: 5, icon: '🧠', t: 'Do a sudoku, crossword or brain puzzle' },
  // 🕐 15 min
  { go: true, kind: 'task', time: 15, icon: '🎧', t: 'Listen to 15 minutes of a podcast that teaches you something', fixedTimer: 900 },
  { go: true, kind: 'task', time: 15, icon: '📚', t: 'Read for 15 minutes (book, e-book or audiobook)', fixedTimer: 900 },
  { go: true, kind: 'task', time: 15, icon: '🗣️', t: 'Language practice for 15 minutes', fixedTimer: 900 },
  { go: true, kind: 'task', time: 15, icon: '🗓️', t: 'Plan your week: appointments, workouts and meals' },
  { go: true, kind: 'task', time: 15, icon: '📓', t: 'Journal: how are you feeling and what do you want from this week?' },
  { go: true, kind: 'task', time: 15, icon: '💰', t: 'Check your budget and spending for this month' },
  { go: true, kind: 'task', time: 15, icon: '🎓', t: 'Watch a short lesson or tutorial (with headphones)' },
  { go: true, kind: 'task', time: 15, icon: '📱', t: 'Clean up your phone: delete unused apps and sort your home screen' },
  { go: true, kind: 'task', time: 15, icon: '🛒', t: 'Plan your meals and write a grocery list' },
  { go: true, kind: 'workout', time: 15, icon: '🧘', t: 'Seated mobility: ankles, hips, back and neck', fixedTimer: 900 },
  // 🚌 30 min (a whole commute)
  { go: true, kind: 'task', time: 30, icon: '📚', t: 'Read for 30 minutes', fixedTimer: 1800 },
  { go: true, kind: 'task', time: 30, icon: '🎧', t: 'Listen to a full podcast episode or audiobook chapter', fixedTimer: 1800 },
  { go: true, kind: 'task', time: 30, icon: '🗣️', t: 'Language session: 30 minutes of practice', fixedTimer: 1800 },
  { go: true, kind: 'task', time: 30, icon: '🎓', t: 'Take one lesson of an online course', fixedTimer: 1800 },
  { go: true, kind: 'task', time: 30, icon: '✍️', t: 'Write: a journal entry, a story, or plans for a project', fixedTimer: 1800 },
  { go: true, kind: 'task', time: 30, icon: '🗓️', t: 'Big planning session: your week, goals and to-do list' },
  { go: true, kind: 'task', time: 30, icon: '🧠', t: 'Learn about a topic you are curious about (articles or videos)', fixedTimer: 1800 },
  { go: true, kind: 'task', time: 30, icon: '🧘', t: 'Phone-free ride: music or silence, just look out the window and relax', fixedTimer: 1800 },
);
const QUICK_TIMES = { 2: { label: '2 min', icon: '⚡', xp: 15 }, 5: { label: '5 min', icon: '⏱️', xp: 25 }, 15: { label: '15 min', icon: '🕐', xp: 45 }, 30: { label: '30 min', icon: '🚌', xp: 75 } };
const QUICK_FULL_PER_DAY = 5;

/* ---------- v5: exercise tracking for custom workouts ---------- */
/* Words that identify a known exercise in a quest title (lowercase, spaces/hyphens ignored). */
const EXERCISE_ALIASES = {
  pushups:  ['pushup', 'pressup', 'armhævning', 'armhaevning'],
  squats:   ['squat', 'knæbøj', 'knaeboej'],
  situps:   ['situp', 'crunch', 'mavebøj', 'mavebøjning'],
  plank:    ['plank', 'planke'],
  lunges:   ['lunge', 'udfald'],
  jacks:    ['jumpingjack', 'sprællemand', 'spraellemand'],
  burpees:  ['burpee'],
  climbers: ['mountainclimber', 'climber', 'bjergbestiger'],
  bridges:  ['glutebridge', 'bridge', 'hoftebro'],
  wallsit:  ['wallsit', 'vægsid', 'vaegsid'],
  walk:     ['walk', 'run', 'jog', 'gå', 'løb', 'tur'],
  stretch:  ['stretch', 'yoga', 'udstræk', 'stræk'],
  superman: ['superman'],
  calves:   ['calfraise', 'calf', 'tåhæv', 'lægge'],
};
const CUSTOM_UNITS = ['reps', 'sec', 'min', 'km', 'times'];

/* ---------- v7: pets, habits ---------- */
/* Pets hatch from eggs you earn, then grow (max level 10) as you complete quests while they're with you. */
const PETS = {
  dog:     { name: 'Puppy',       forms: ['Puppy', 'Wolf Pup', 'Spirit Wolf'],          icon: '🐶', egg: 'Reach a 3-day streak',                 test: s => s.hero.bestStreak >= 3,
             bonus: lv => ({ gold: lv }),                   bonusText: lv => `+${lv}% gold`,
             move: { id: 'fetch', name: 'Fetch', icon: '🦴', desc: 'Digs up some gold right now' } },
  slime:   { name: 'Pet Slime',   forms: ['Pet Slime', 'Jelly Knight', 'King Slime'],   icon: '🟢', egg: 'Defeat a wandering monster',           test: s => (s.stats.monsters || 0) >= 1,
             bonus: lv => ({ regen: Math.ceil(lv / 2) }),    bonusText: lv => `Heal ${Math.ceil(lv / 2)} HP per quest`,
             move: { id: 'absorb', name: 'Absorb', icon: '🫧', desc: 'Soaks up half of tonight\'s damage' } },
  cat:     { name: 'Cat',         forms: ['Cat', 'Shadow Cat', 'Nekomata'],             icon: '🐱', egg: 'Reach a 7-day streak',                 test: s => s.hero.bestStreak >= 7,
             bonus: lv => ({ crit: lv * 0.5 }),             bonusText: lv => `+${lv * 0.5}% crit chance`,
             move: { id: 'pounce', name: 'Pounce', icon: '🐾', desc: 'Your next quest is a guaranteed crit' } },
  owl:     { name: 'Owl',         forms: ['Owl', 'Scholar Owl', 'Arcane Owl'],          icon: '🦉', egg: 'Complete 50 tasks',                    test: s => s.stats.tasks >= 50,
             bonus: lv => ({ taskXp: lv * 2 }),             bonusText: lv => `+${lv * 2}% XP from tasks`,
             move: { id: 'wisdom', name: 'Wisdom', icon: '📖', desc: 'Your next task gives double XP' } },
  dragon:  { name: 'Baby Dragon', forms: ['Baby Dragon', 'Drake', 'Ember Dragon'],      icon: '🐲', egg: 'Defeat 3 weekly bosses',               test: s => s.stats.bosses >= 3,
             bonus: lv => ({ power: lv * 3 }),              bonusText: lv => `+${lv * 3}% boss damage`,
             move: { id: 'firebreath', name: 'Fire Breath', icon: '🔥', desc: 'A big blast of fire at the weekly boss' } },
  fox:     { name: 'Spirit Fox',  forms: ['Kit', 'Spirit Fox', 'Four-Tail Kitsune'],        icon: '🦊', egg: 'Reach a 14-day streak',                test: s => s.hero.bestStreak >= 14,
             bonus: lv => ({ luck: lv }),                   bonusText: lv => `+${lv} luck (better drops)`,
             move: { id: 'foxfire', name: 'Fox Fire', icon: '✨', desc: 'Today\'s enemy drops at least Rare gear' } },
  turtle:  { name: 'Turtle',      forms: ['Turtle', 'Shell Guard', 'Ancient Tortoise'], icon: '🐢', egg: 'Finish 5 rest or sick days',           test: s => (s.history || []).filter(h => (h.rest || h.sick) && h.met).length >= 5,
             bonus: lv => ({ hp: lv * 3 }),                 bonusText: lv => `+${lv * 3} max HP`,
             move: { id: 'shellup', name: 'Shell Up', icon: '🛡️', desc: 'Heals 30% of your HP' } },
  bunny:   { name: 'Bunny',       forms: ['Bunny', 'Swift Hare', 'Moon Rabbit'],        icon: '🐰', egg: 'Beat the enemy before noon 10 times',  test: s => (s.stats.earlyWins || 0) >= 10,
             bonus: lv => ({ combo: Math.ceil(lv / 2) }),    bonusText: lv => `Combo window +${Math.ceil(lv / 2)} min`,
             move: { id: 'hop', name: 'Hop Hop', icon: '💨', desc: 'Starts a ×3 combo for your next quest' } },
  drone:   { name: 'Drone Bot',   forms: ['Drone Bot', 'Scout Mech', 'Titan Core'],     icon: '🤖', egg: 'Wear a full special set (5 pieces)',   test: s => !!s.stats.fullSet,
             bonus: lv => ({ armor: Math.round(lv * 1.5) }), bonusText: lv => `−${Math.round(lv * 1.5)}% damage taken`,
             move: { id: 'overclock', name: 'Overclock', icon: '⚡', desc: 'Your next quest gives +50% XP and gold' } },
  phoenix: { name: 'Phoenix',     forms: ['Phoenix Chick', 'Firebird', 'Phoenix'],      icon: '🐦‍🔥', egg: 'Reach a 30-day streak (legendary)',   test: s => s.hero.bestStreak >= 30, legendary: true,
             bonus: lv => ({ regen: Math.ceil(lv / 2) }),    bonusText: lv => `Heal ${Math.ceil(lv / 2)} HP per quest · saves your streak once a month`,
             move: { id: 'rebirth', name: 'Rebirth', icon: '🔥', desc: 'Heals 50% of your HP' } },
};
/* Pet accessories: bought once, worn by any pet. Some need a special-set piece first. */
const PET_ACCESSORIES = [
  { id: 'party',    name: 'Party hat',     icon: '🎉', price: 150 },
  { id: 'bow',      name: 'Bow',           icon: '🎀', price: 150 },
  { id: 'flower',   name: 'Flower',        icon: '🌼', price: 120 },
  { id: 'glasses',  name: 'Cool shades',   icon: '🕶️', price: 220 },
  { id: 'pirate',   name: 'Pirate hat',    icon: '🏴‍☠️', price: 260, needSet: 'rover' },
  { id: 'headband', name: 'Ki headband',   icon: '🥋', price: 260, needSet: 'ki' },
  { id: 'crown',    name: 'Tiny crown',    icon: '👑', price: 300 },
  { id: 'wizard',   name: 'Wizard hat',    icon: '🧙', price: 240 },
  { id: 'scarf',    name: 'Hero scarf',    icon: '🧣', price: 160 },
  { id: 'headphones', name: 'Headphones',  icon: '🎧', price: 200 },
];
const PET_MOODS = [[85, 'Ecstatic', '💖'], [65, 'Happy', '😊'], [45, 'Content', '🙂'], [0, 'Calm', '😌']];
const PET_HATCH = 10;          // quests needed to hatch an egg
const PET_MAX_LEVEL = 10;
const petXpNeed = (lv) => 4 + lv * 3;

/* Your own habits level up with total completions. */
const HABIT_LEVELS = [
  { n: 0,   name: 'New',     icon: '🌱' },
  { n: 7,   name: 'Bronze',  icon: '🥉' },
  { n: 30,  name: 'Silver',  icon: '🥈' },
  { n: 100, name: 'Gold',    icon: '🥇' },
  { n: 365, name: 'Diamond', icon: '💎' },
];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/* ---------- v9: special gear sets (only from weekly bosses and the Anime crate) ---------- */
/* Original designs inspired by anime styles and the user's reference pictures. */
const GEAR_SETS = {
  rover:     { name: 'Sea Rover',     icon: '🏴‍☠️', style: 'Pirate captain', pieces: { weapon: 'Cutlass', helmet: 'Captain Hat', armor: 'Rover Coat', shield: 'Wheel Buckler', boots: 'Sea Boots' },
               bonus: { 3: { gold: 10 }, 5: { gold: 25, xp: 5 } }, text: { 3: '+10% gold', 5: '+25% gold and +5% XP' } },
  ki:        { name: 'Ki Fighter',    icon: '🥋', style: 'Martial artist', pieces: { weapon: 'Ki Gauntlets', helmet: 'Training Headband', armor: 'Weighted Gi', shield: 'Ki Wristband', boots: 'Training Boots' },
               bonus: { 3: { crit: 4 }, 5: { crit: 10 } }, text: { 3: '+4% crit chance', 5: '+10% crit chance and a golden ki aura' } },
  shinobi:   { name: 'Shinobi',       icon: '🍃', style: 'Ninja', pieces: { weapon: 'Kunai', helmet: 'Forehead Protector', armor: 'Flak Vest', shield: 'Ninja Scroll', boots: 'Shinobi Sandals' },
               bonus: { 3: { combo: 5 }, 5: { combo: 12, crit: 3 } }, text: { 3: 'Combo window +5 min', 5: 'Combo window +12 min and +3% crit' } },
  shadow:    { name: 'Shadow Hunter', icon: '🌑', style: 'Shadow hunter', pieces: { weapon: 'Twin Daggers', helmet: 'Hunter Hood', armor: 'Shadow Coat', shield: 'Shadow Orb', boots: 'Shadow Boots' },
               bonus: { 3: { power: 15 }, 5: { power: 35 } }, text: { 3: '+15% boss damage', 5: '+35% boss damage and glowing eyes' } },
  diver:     { name: 'Deep Diver',    icon: '🤿', style: 'Brass diving suit', pieces: { weapon: 'Rusty Anchor', helmet: 'Diving Helmet', armor: 'Diving Suit', shield: 'Porthole Shield', boots: 'Lead Boots' },
               bonus: { 3: { hp: 15 }, 5: { hp: 40, armor: 10 } }, text: { 3: '+15 max HP', 5: '+40 max HP and −10% damage taken' } },
  mech:      { name: 'Rust Mech',     icon: '🤖', style: 'Rusted battle mech', pieces: { weapon: 'Arc Fist', helmet: 'Mech Faceplate', armor: 'Rust Plate', shield: 'Gear Shield', boots: 'Piston Boots' },
               bonus: { 3: { armor: 10 }, 5: { armor: 25, power: 10 } }, text: { 3: '−10% damage taken', 5: '−25% damage taken and +10% boss damage' } },
  alchemist: { name: 'Alchemist',     icon: '⚗️', style: 'Wandering alchemist', pieces: { weapon: 'Potion Staff', helmet: 'Gas Mask', armor: 'Wanderer Coat', shield: 'Vial Belt', boots: 'Strapped Boots' },
               bonus: { 3: { regen: 2 }, 5: { regen: 5, hp: 15 } }, text: { 3: 'Heal 2 HP per quest', 5: 'Heal 5 HP per quest and +15 max HP' } },
};
/* Gear look families by material tier. */
const GEAR_FAMILIES = ['Scavenger', 'Scavenger', 'Dieselpunk', 'Dieselpunk', 'Cyber knight', 'Cyber knight', 'Neon cyberpunk', 'Neon cyberpunk', 'Mythic tech', 'Mythic tech'];
LOOKS.eyes = ['blue', 'brown', 'green', 'amber', 'purple', 'red', 'gray', 'teal', 'pink', 'gold', 'dark', 'odd'];
LOOKS.eyeColors = { blue: '#2f8bff', brown: '#8a5a2b', green: '#2fbf6a', amber: '#ff9a2e', purple: '#9a5aff', red: '#ff4a5a', gray: '#9aa6b8', teal: '#22c8c0', pink: '#ff7ac8', gold: '#ffd23f', dark: '#3a2a22', odd: 'linear-gradient(90deg, #2f8bff 50%, #ff9a2e 50%)' };
LOOKS.eyeShapes = ['Round', 'Sharp', 'Soft', 'Sleepy', 'Sparkle', 'Cat'];
LOOKS.scarves = ['#ff7a18', '#2fb6ff', '#e33b3b', '#22c55e', '#f6f6f6', '#1f2937', '#a855f7'];
SHOP.splice(SHOP.findIndex(s => s.id === 'epic') + 1, 0, { id: 'anime', name: 'Anime crate', icon: '🎌', desc: 'A piece from a special set: Sea Rover, Ki Fighter, Shinobi, Shadow Hunter, Deep Diver, Rust Mech or Alchemist. Always Epic or better.', price: (lvl) => 900 + lvl * 25 });

/* Hunter rank (shown as a badge next to your name). */
const HUNTER_RANKS = [
  { rank: 'E', level: 1,  color: '#9aa3b2', title: 'E-Rank Hunter', blurb: 'Everyone starts here.' },
  { rank: 'D', level: 5,  color: '#3ee07a', title: 'D-Rank Hunter', blurb: 'You showed up, day after day.' },
  { rank: 'C', level: 10, color: '#2fb6ff', title: 'C-Rank Hunter', blurb: 'A real habit is forming.' },
  { rank: 'B', level: 18, color: '#b56bff', title: 'B-Rank Hunter', blurb: 'Most people never get this far.' },
  { rank: 'A', level: 28, color: '#ff8a1e', title: 'A-Rank Hunter', blurb: 'Elite. Your discipline is a weapon.' },
  { rank: 'S', level: 40, color: '#ffc93c', title: 'S-Rank Hunter', blurb: 'The strongest. Few ever reach S.' },
];

/* Sick day: recovery quests instead of workouts. mild: only offered on a Mild sick day. */
const LONG_SICK = 4;           // from sick day 4 on, sick mode is pure encouragement: only 1 easy quest, a welcome-back gift after
const SICK_LEVELS = {
  mild: { label: 'Mild', icon: '🤧', desc: 'A cold, but still up and about', need: 2, count: 4 },
  bad:  { label: 'Bad',  icon: '🤒', desc: 'Fever, staying in bed', need: 1, count: 3 },
};
const RECOVERY_QUESTS = [
  { id: 'water',   icon: '💧', title: 'Drink 6 glasses of water' },
  { id: 'nap',     icon: '😴', title: 'Take a nap or go to bed early' },
  { id: 'warm',    icon: '🍵', title: 'Have tea, soup or something warm' },
  { id: 'meds',    icon: '💊', title: 'Take your medicine or check your temperature' },
  { id: 'air',     icon: '🪟', title: 'Air out your room for 10 minutes' },
  { id: 'shower',  icon: '🚿', title: 'Take a warm shower' },
  { id: 'fruit',   icon: '🍊', title: 'Eat some fruit or veggies' },
  { id: 'screens', icon: '📵', title: '30 minutes of rest with no screens' },
  { id: 'breathe', icon: '🧘', title: '5 minutes of slow breathing' },
  { id: 'walk',    icon: '🚶', title: 'A short, gentle walk', mild: true },
  { id: 'hands',   icon: '🤧', title: 'Wash your hands and clear the tissues' },
];
ACHIEVEMENTS.push({ id: 'sick_back', icon: '🌤️', name: 'Back on Your Feet', desc: 'Come back after being sick for 3 or more days', test: s => (s.stats.longRecoveries || 0) >= 1 });
ACHIEVEMENTS.push({ id: 'sick_1', icon: '🩹', name: 'Get-Well Soon', desc: 'Finish your recovery quests on a sick day', test: s => (s.stats.recoveries || 0) >= 1 });

/* ---------- v10: The System (Solo Leveling style progression) ---------- */
/* Daily Reward Box grades: one star each for clearing before 18:00, the daily challenge, and going beyond
   (every quest on the list plus at least one Quick Quest). */
const BOX_GRADES = [
  { id: 'bronze',   name: 'Bronze',   color: '#d08a4e', essence: 0, gold: 1,   rarity: null },
  { id: 'silver',   name: 'Silver',   color: '#c3cbd8', essence: 0, gold: 1.5, rarity: null },
  { id: 'gold',     name: 'Gold',     color: '#ffc93c', essence: 1, gold: 2.2, rarity: 'rare' },
  { id: 'platinum', clue: 'Do more than you were asked. Then do it again.', name: 'Platinum', color: '#7ae8ff', essence: 3, gold: 3,   rarity: 'epic' },
];
const BOX_STARS = [
  { id: 'early', icon: '⏰', text: 'Clear the daily quest before 18:00' },
  { id: 'challenge', icon: '⭐', text: 'Finish the daily challenge' },
  { id: 'beyond', icon: '🔥', text: 'Go beyond: every quest on your list + a Quick Quest' },
];
/* Penalty Zone: missed the daily quest? Survive this before noon (or within 4 hours of seeing it). */
const PENALTY_QUESTS = [
  { exId: 'squats',  mult: 1.6, text: 'Survive: {n} squats' },
  { exId: 'pushups', mult: 1.6, text: 'Survive: {n} push-ups' },
  { exId: 'jacks',   mult: 1.8, text: 'Survive: {n} jumping jacks' },
  { exId: 'burpees', mult: 1.6, text: 'Survive: {n} burpees' },
  { exId: 'climbers', mult: 1.7, text: 'Survive: {n} mountain climbers' },
];
/* Gates (instant dungeons): a timed run of workouts. Red gates: you can't leave. */
const GATE_RANKS = {
  E: { color: '#9aa3b2', n: 3, mult: 0.6, minutes: 30, gold: 80,  xp: 120, essence: 1, rarity: null },
  D: { color: '#3ee07a', n: 3, mult: 0.8, minutes: 30, gold: 130, xp: 200, essence: 1, rarity: null },
  C: { color: '#2fb6ff', n: 4, mult: 1.0, minutes: 40, gold: 200, xp: 320, essence: 2, rarity: 'rare' },
  B: { color: '#b56bff', n: 4, mult: 1.2, minutes: 45, gold: 300, xp: 480, essence: 2, rarity: 'rare' },
  A: { color: '#ff8a1e', n: 5, mult: 1.4, minutes: 50, gold: 450, xp: 700, essence: 3, rarity: 'epic' },
  S: { color: '#ffc93c', n: 5, mult: 1.7, minutes: 60, gold: 700, xp: 1000, essence: 5, rarity: 'epic' },
};
const GATE_ORDER = ['E', 'D', 'C', 'B', 'A', 'S'];
const MAX_KEYS = 3;
/* Shadow Army: weekly bosses you extracted. Bonus per shadow (Soldier); Elite ×2, Marshal ×3.
   Loyalty: a missed daily costs one shadow 1 loyalty; at 0 it deserts. Gold or Platinum days restore it. */
const SHADOWS = [
  { name: 'Grim',      bonus: { gold: 6 },             text: v => `+${v.gold}% gold` },
  { name: 'Sprinkle',  bonus: { regen: 1 },            text: v => `heal ${v.regen} HP per quest` },
  { name: 'Sir Snorr', bonus: { armor: 4 },            text: v => `−${v.armor}% damage taken` },
  { name: 'Glitch',    bonus: { crit: 2 },             text: v => `+${v.crit}% crit chance` },
  { name: 'Cushion',   bonus: { hp: 15 },              text: v => `+${v.hp} max HP` },
  { name: 'Scroll',    bonus: { xp: 4 },               text: v => `+${v.xp}% XP` },
  { name: 'Ember',     bonus: { combo: 4 },            text: v => `combo window +${v.combo} min` },
  { name: 'Hoot',      bonus: { taskXp: 6 },           text: v => `+${v.taskXp}% task XP` },
  { name: 'Grease',    bonus: { power: 10 },           text: v => `+${v.power}% boss damage` },
  { name: 'Tick',      bonus: { crit: 3, power: 5 },   text: v => `+${v.crit}% crit, +${v.power}% boss damage` },
  { name: 'Kaiser',    bonus: { xp: 6, power: 10 },    text: v => `+${v.xp}% XP, +${v.power}% boss damage` },
];
const SHADOW_GRADES = ['Soldier', 'Elite', 'Marshal'];
const SHADOW_LOYALTY = 3;
/* Job change: unlocked at level 15 after a 7-day trial (clear the daily quest 7 days in a row). */
const JOB_LEVEL = 15;
const JOB_TRIAL_DAYS = 7;
const JOBS = {
  monarch:   { name: 'Shadow Monarch', icon: '👑', color: '#8a6aff', text: 'Shadows give ×1.5 bonuses, +15% extraction chance and 1 extra attempt', bonus: {} },
  berserker: { name: 'Berserker',      icon: '🪓', color: '#ff4a4a', text: '+25% boss damage and +5% crit chance', bonus: { power: 25, crit: 5 } },
  assassin:  { name: 'Assassin',       icon: '🗡️', color: '#2fffd0', text: '+8% crit chance and combo window +10 min', bonus: { crit: 8, combo: 10 } },
  guardian:  { name: 'Guardian',       icon: '🛡️', color: '#2fb6ff', text: '−15% damage taken and +30 max HP', bonus: { armor: 15, hp: 30 } },
};
/* Rank-up exam (Reassessment): 3 days, each cleared before 18:00 with the exam quest done. */
const EXAM_DAYS = 3;
/* Hidden quests: revealed by the System once you get close. */
const HIDDEN_QUESTS = [
  { id: 'dawn', clue: 'The System watches those who rise before the sun.',     name: 'Dawn Raider',         goal: 'Clear the daily quest before 08:00 three times', need: 3, show: 1, stat: s => s.stats.dawnWins || 0, essence: 2, gold: 150 },
  { id: 'iron', clue: 'An unbroken chain grows heavy... and strong.',     name: 'Iron Will',           goal: 'Reach a 14-day streak',                         need: 14, show: 7, stat: s => s.hero.bestStreak || 0, essence: 3, gold: 300 },
  { id: 'combo', clue: 'Strike again and again before the moment fades.',    name: 'Chain Lightning',     goal: 'Reach a ×8 combo',                              need: 8, show: 5, stat: s => s.stats.maxCombo || 0, essence: 2, gold: 150 },
  { id: 'gates', clue: 'Doors open for those who dare to enter them.',    name: 'Gatebreaker',         goal: 'Clear 5 gates',                                 need: 5, show: 1, stat: s => s.stats.gatesCleared || 0, essence: 3, gold: 300 },
  { id: 'army', clue: 'The fallen wait for a voice to command them.',     name: 'Army of the Dead',    goal: 'Command 3 shadows at once',                     need: 3, show: 1, stat: s => (s.sys && s.sys.shadows.length) || 0, essence: 3, gold: 300 },
  { id: 'platinum', name: 'Beyond the Limit',    goal: 'Earn 5 Platinum reward boxes',                  need: 5, show: 1, stat: s => s.stats.platinum || 0, essence: 4, gold: 400 },
  { id: 'survivor', clue: 'Only the punished learn to endure.', name: 'The Weak Shall Rise', goal: 'Survive the Penalty Zone 3 times',              need: 3, show: 1, stat: s => s.stats.penaltySurvived || 0, essence: 2, gold: 150 },
  { id: 'red',      name: 'Point of No Return',  goal: 'Clear a Red Gate',                              need: 1, show: 0, stat: s => s.stats.redCleared || 0, essence: 5, gold: 500, near: s => !!(s.sys && (s.sys.keys.some(k => k.red) || (s.sys.gate && s.sys.gate.red))) },
];
