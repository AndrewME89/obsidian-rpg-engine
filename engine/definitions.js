"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DIFFICULTY_HELP = exports.RECIPES = exports.SPELLS = exports.SPELL_SCROLL_XP_THRESHOLD = exports.SPELL_SCROLL_GOLD_COST = exports.INGREDIENTS = exports.SHOP_ITEMS = exports.FEATS = exports.PORTRAIT_PRESETS = exports.DEFAULT_TITLES = exports.DEFAULT_CLASSES = exports.DEFAULT_RACES = exports.ACHIEVEMENTS = void 0;
exports.ACHIEVEMENTS = [
    { id: 'first-note', name: 'First Blood', description: 'Create your first note.', target: 1 },
    { id: 'ten-notes', name: 'Scribe Initiate', description: 'Create 10 notes.', target: 10 },
    { id: 'task-runner', name: 'Quest Goblin', description: 'Complete 10 tasks.', target: 10 },
    { id: 'week-streak', name: 'Seven-Day Ritual', description: 'Reach a 7-day streak.', target: 7 },
    { id: 'craft-one', name: 'Kitchen Witch', description: 'Craft your first item.', target: 1 },
    { id: 'use-one', name: 'Actually Uses Consumables', description: 'Use your first item.', target: 1 },
    { id: 'spell-slinger', name: 'Scroll Goblin', description: 'Cast your first spell.', target: 1 }
];
exports.DEFAULT_RACES = ['Human', 'Elf', 'Half-Elf', 'Tiefling', 'Dwarf', 'Gnome', 'Dragonborn'];
exports.DEFAULT_CLASSES = ['Archivist', 'Scholar', 'Bard', 'Artificer', 'Wizard', 'Rogue', 'Ranger'];
exports.DEFAULT_TITLES = ['Vault Adventurer', 'Lorekeeper', 'Quest Goblin', 'Midnight Scribe', 'Dungeon Clerk'];
exports.PORTRAIT_PRESETS = [
    { id: 'scribe', name: 'Scribe', emoji: '🧙', subtitle: 'Ink-stained arcane gremlin', sourceType: 'preset' },
    { id: 'ranger', name: 'Ranger', emoji: '🏹', subtitle: 'Tracker of scattered quests', sourceType: 'preset' },
    { id: 'bard', name: 'Bard', emoji: '🎻', subtitle: 'Chaotic charisma engine', sourceType: 'preset' },
    { id: 'knight', name: 'Knight', emoji: '🛡️', subtitle: 'Defender of the vault', sourceType: 'preset' },
    { id: 'rogue', name: 'Rogue', emoji: '🗡️', subtitle: 'Professional checkbox assassin', sourceType: 'preset' },
    { id: 'custom-image', name: 'Custom Image', emoji: '🖼️', subtitle: 'Use your own portrait URL or vault image path', sourceType: 'external' }
];
exports.FEATS = [
    {
        id: 'quick-quill',
        name: 'Quick Quill',
        category: 'mind',
        description: 'Gain +2 XP whenever you create a note.',
        minLevel: 3,
        effects: [{ type: 'reward-flat', currency: 'xp', amount: 2, source: 'note-created' }]
    },
    {
        id: 'font-of-knowledge',
        name: 'Font of Knowledge',
        category: 'mind',
        description: 'Gain +1 XP whenever you modify a note.',
        minLevel: 5,
        effects: [{ type: 'reward-flat', currency: 'xp', amount: 1, source: 'note-modified' }]
    },
    {
        id: 'keen-mind',
        name: 'Keen Mind',
        category: 'mind',
        description: 'Gain +3 XP whenever you score a note.',
        minLevel: 8,
        effects: [{ type: 'reward-flat', currency: 'xp', amount: 3, source: 'note-score' }]
    },
    {
        id: 'observant',
        name: 'Observant',
        category: 'mind',
        description: 'Gain +1 Knowledge permanently.',
        minLevel: 10,
        effects: [{ type: 'stat-flat', statKey: 'knowledge', amount: 1 }]
    },
    {
        id: 'tight-purse',
        name: 'Tight Purse',
        category: 'momentum',
        description: 'Gain +5 Gold whenever you complete a task.',
        minLevel: 5,
        effects: [{ type: 'reward-flat', currency: 'gold', amount: 5, source: 'task' }]
    },
    {
        id: 'grit-engine',
        name: 'Grit Engine',
        category: 'momentum',
        description: 'Gain +1 Discipline whenever you complete a task.',
        minLevel: 5,
        effects: [{ type: 'discipline-task-flat', amount: 1 }]
    },
    {
        id: 'resilient',
        name: 'Resilient',
        category: 'momentum',
        description: 'Gain +1 Resilience permanently.',
        minLevel: 9,
        effects: [{ type: 'stat-flat', statKey: 'resilience', amount: 1 }]
    },
    {
        id: 'chef',
        name: 'Chef',
        category: 'momentum',
        description: 'Long Rests grant +2 XP and +2 Gold. Requires Seven-Day Ritual.',
        minLevel: 7,
        requiredAchievementIds: ['week-streak'],
        effects: [
            { type: 'reward-flat', currency: 'xp', amount: 2, source: 'daily-checkin' },
            { type: 'reward-flat', currency: 'gold', amount: 2, source: 'daily-checkin' }
        ]
    },
    {
        id: 'shard-sniffer',
        name: 'Shard Sniffer',
        category: 'arcana',
        description: 'Gain +1 extra Shard every time you level up.',
        minLevel: 5,
        effects: [{ type: 'levelup-shard-flat', amount: 1 }]
    },
    {
        id: 'ritual-caster',
        name: 'Ritual Caster',
        category: 'arcana',
        description: 'Spell Scrolls are earned 5% faster from Session XP. Requires Scroll Goblin.',
        minLevel: 8,
        requiredAchievementIds: ['spell-slinger'],
        effects: [{ type: 'spell-scroll-threshold-percent', percent: -5 }]
    },
    {
        id: 'war-caster',
        name: 'War Caster',
        category: 'arcana',
        description: 'Gain +1 maximum Spell Slot.',
        minLevel: 12,
        effects: [{ type: 'spell-slot-max-flat', amount: 1 }]
    },
    {
        id: 'fey-touched',
        name: 'Fey Touched',
        category: 'arcana',
        description: 'Gain +1 Focus permanently.',
        minLevel: 10,
        effects: [{ type: 'stat-flat', statKey: 'focus', amount: 1 }]
    },
    {
        id: 'artificers-touch',
        name: "Artificer's Touch",
        category: 'craft',
        description: 'Gain +4 XP and +3 Gold whenever you craft an item. Requires Kitchen Witch.',
        minLevel: 6,
        requiredAchievementIds: ['craft-one'],
        effects: [
            { type: 'reward-flat', currency: 'xp', amount: 4, source: 'crafting' },
            { type: 'reward-flat', currency: 'gold', amount: 3, source: 'crafting' }
        ]
    },
    {
        id: 'practical-magic',
        name: 'Practical Magic',
        category: 'craft',
        description: 'Gain +1 Shard whenever you craft an item.',
        minLevel: 11,
        effects: [{ type: 'reward-flat', currency: 'shards', amount: 1, source: 'crafting' }]
    }
];
exports.SHOP_ITEMS = [
    {
        id: 'minor-xp-tonic',
        name: 'Minor XP Tonic',
        description: 'Applies a 25% XP boost to future gains.',
        costGold: 50,
        effect: 'xp-boost',
        magnitude: 25
    },
    {
        id: 'streak-shield',
        name: 'Streak Shield',
        description: 'Prevents one streak break from being catastrophic.',
        costGold: 75,
        effect: 'streak-shield',
        magnitude: 1
    },
    {
        id: 'discipline-manual',
        name: 'Discipline Manual',
        description: 'Grants +1 Discipline when used.',
        costGold: 90,
        effect: 'stat-bonus',
        magnitude: 1,
        statKey: 'discipline'
    },
    {
        id: 'shard-cache',
        name: 'Shard Cache',
        description: 'Crack it open for 3 Shards.',
        costGold: 120,
        effect: 'shard-grant',
        magnitude: 3
    },
    {
        id: 'resonant-tonic',
        name: 'Resonant Tonic',
        description: 'A shard-fed brew that applies a 50% XP boost to future gains.',
        costShards: 4,
        effect: 'xp-boost',
        magnitude: 50
    },
    {
        id: 'focus-prism',
        name: 'Focus Prism',
        description: 'A compressed prism that grants +1 Focus when used.',
        costShards: 5,
        effect: 'stat-bonus',
        magnitude: 1,
        statKey: 'focus'
    }
];
exports.INGREDIENTS = [
    { id: 'ink', name: 'Ink', description: 'The residue of note-taking and idea wrangling.', rarity: 'common', sourceHint: 'Mostly earned from creating and modifying notes.' },
    { id: 'thread', name: 'Thread', description: 'Binding fibre for keeping streaks and systems intact.', rarity: 'common', sourceHint: 'Most common from check-ins, routines, and lower-difficulty tasks.' },
    { id: 'crystal', name: 'Crystal', description: 'A sharper focus reagent used in study brews.', rarity: 'uncommon', sourceHint: 'Usually earned from stronger notes, moderate tasks, and focused systems work.' },
    { id: 'ember', name: 'Ember', description: 'A stubborn little heat source for protective crafting.', rarity: 'uncommon', sourceHint: 'Usually earned from high-difficulty tasks, milestone work, and heavier vault pushes.' }
];
exports.SPELL_SCROLL_GOLD_COST = 250;
exports.SPELL_SCROLL_XP_THRESHOLD = 1000;
exports.SPELLS = [
    {
        id: 'rogues-perception',
        name: "Spell of Rogue's Perception",
        description: 'Gain +5 Gold from every Gold reward for 1 hour.',
        costScrolls: 1,
        durationMinutes: 60,
        effects: [{ type: 'gp-flat', value: 5, condition: 'all' }]
    },
    {
        id: 'scholarly-recall',
        name: 'Spell of Scholarly Recall',
        description: 'Gain +3 XP whenever you modify a note for 1 hour.',
        costScrolls: 1,
        durationMinutes: 60,
        effects: [{ type: 'xp-flat', value: 3, condition: 'note-modified' }]
    },
    {
        id: 'arcane-momentum',
        name: 'Spell of Arcane Momentum',
        description: 'Gain +10 XP on D2 or D3 tasks for 1 hour.',
        costScrolls: 1,
        durationMinutes: 60,
        effects: [{ type: 'xp-flat', value: 10, condition: 'd2plus' }]
    },
    {
        id: 'lucky-pockets',
        name: 'Spell of Lucky Pockets',
        description: 'The next 5 Gold rewards gain +10 Gold.',
        costScrolls: 1,
        durationActions: 5,
        effects: [{ type: 'gp-flat', value: 10, condition: 'all' }]
    },
    {
        id: 'crystal-cant',
        name: 'Spell of Crystal Cant',
        description: 'The next 3 rewarding actions gain +1 Shard.',
        costScrolls: 1,
        durationActions: 3,
        effects: [{ type: 'shard-flat', value: 1, condition: 'all' }]
    }
];
exports.RECIPES = [
    {
        id: 'scribe-tonic',
        name: 'Scribe Tonic',
        description: 'Distils raw note residue into a small XP boost draught.',
        category: 'tonic',
        tier: 1,
        ingredients: { ink: 2, crystal: 1 },
        resultItemId: 'minor-xp-tonic',
        craftRewards: { xp: 8, gold: 5 }
    },
    {
        id: 'streak-ward',
        name: 'Streak Ward',
        description: 'Keeps a bad day from drop-kicking your streak.',
        category: 'ward',
        tier: 1,
        ingredients: { thread: 2, ember: 1 },
        resultItemId: 'streak-shield',
        craftRewards: { xp: 10, gold: 4 }
    },
    {
        id: 'discipline-codex',
        name: 'Discipline Codex',
        description: 'A bound manual for weaponising consistency.',
        category: 'manual',
        tier: 2,
        ingredients: { ink: 2, thread: 2, crystal: 1 },
        resultItemId: 'discipline-manual',
        unlockLevel: 3,
        unlockShardsCost: 2,
        unlockItemsCrafted: 2,
        craftRewards: { xp: 14, gold: 8 }
    },
    {
        id: 'shard-distillate',
        name: 'Shard Distillate',
        description: 'Compresses rare scraps into crackable crystal value.',
        category: 'crystal',
        tier: 3,
        ingredients: { crystal: 2, ember: 2, ink: 1 },
        resultItemId: 'shard-cache',
        unlockLevel: 4,
        unlockShardsCost: 3,
        unlockItemsCrafted: 4,
        craftRewards: { xp: 18, gold: 10, shards: 1 }
    },
    {
        id: 'testbench-minor-tonic',
        name: 'Testbench Minor Tonic',
        description: 'Cheap batch recipe for hammering the craft engine without melting your whole stash.',
        category: 'test-bench',
        tier: 1,
        ingredients: { ink: 1, thread: 1 },
        resultItemId: 'minor-xp-tonic',
        unlockItemsCrafted: 1,
        craftRewards: { xp: 5, gold: 2 }
    },
    {
        id: 'testbench-prism-polish',
        name: 'Testbench Prism Polish',
        description: 'Calibration brew for repeated crafting preview and reward checks.',
        category: 'test-bench',
        tier: 2,
        ingredients: { crystal: 1, ink: 1, thread: 1 },
        resultItemId: 'focus-prism',
        unlockLevel: 3,
        unlockItemsCrafted: 3,
        craftRewards: { xp: 9, gold: 4 }
    },
    {
        id: 'testbench-resonant-tonic',
        name: 'Testbench Resonant Tonic',
        description: 'Shard-fed test recipe for medium-tier crafting load checks.',
        category: 'test-bench',
        tier: 3,
        ingredients: { crystal: 2, ember: 1, thread: 1 },
        resultItemId: 'resonant-tonic',
        unlockLevel: 5,
        unlockShardsCost: 2,
        unlockItemsCrafted: 5,
        craftRewards: { xp: 12, gold: 6, shards: 1 }
    },
    {
        id: 'testbench-cache-run',
        name: 'Testbench Cache Run',
        description: 'A deliberately chunky recipe for stress-testing repeated outputs and shard loops.',
        category: 'test-bench',
        tier: 4,
        ingredients: { crystal: 2, ember: 2, ink: 2, thread: 2 },
        resultItemId: 'shard-cache',
        unlockLevel: 6,
        unlockShardsCost: 3,
        unlockItemsCrafted: 8,
        craftRewards: { xp: 16, gold: 9, shards: 2 }
    }
];
exports.DIFFICULTY_HELP = {
    1: 'D1: quick, simple, low-effort. Usually under 15 minutes.',
    2: 'D2: moderate, focused, meaningful. Usually 15 to 45 minutes.',
    3: 'D3: major, demanding, or high-friction. Usually 45+ minutes.'
};
