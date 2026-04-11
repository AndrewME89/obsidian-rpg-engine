"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PERKS = exports.PERK_CATEGORIES = void 0;
exports.getPerkDefinitions = getPerkDefinitions;
exports.getPerkById = getPerkById;
exports.hasPerk = hasPerk;
exports.getPerkCategories = getPerkCategories;
exports.getPerkRewardBonus = getPerkRewardBonus;
exports.getSpellScrollThreshold = getSpellScrollThreshold;
exports.applySpellDurationPerks = applySpellDurationPerks;
exports.getPerkUnlockReasons = getPerkUnlockReasons;
exports.canUnlockPerk = canUnlockPerk;
exports.unlockPerk = unlockPerk;
const history_1 = require("./history");
const equipment_1 = require("./equipment");
exports.PERK_CATEGORIES = [
    { id: 'mind', name: 'Mind', description: 'Knowledge, revision, and scoring throughput.' },
    { id: 'momentum', name: 'Momentum', description: 'Task rewards, discipline, and forward motion.' },
    { id: 'arcana', name: 'Arcana', description: 'Spellcasting efficiency and magical sustain.' }
];
exports.PERKS = [
    {
        id: 'scribes-instinct',
        name: "Scribe's Instinct",
        category: 'mind',
        tier: 1,
        description: 'Gain +2 XP whenever you create a note.',
        costPoints: 1,
        unlock: { level: 2 },
        effects: [{ type: 'reward-flat', currency: 'xp', amount: 2, source: 'note-created' }]
    },
    {
        id: 'deep-revision',
        name: 'Deep Revision',
        category: 'mind',
        tier: 2,
        description: 'Gain +2 XP whenever you modify a note. Requires Knowledge 15.',
        costPoints: 1,
        costShards: 1,
        parentId: 'scribes-instinct',
        unlock: { level: 4, statKey: 'knowledge', statMin: 15 },
        effects: [{ type: 'reward-flat', currency: 'xp', amount: 2, source: 'note-modified' }]
    },
    {
        id: 'gilded-checklist',
        name: 'Gilded Checklist',
        category: 'momentum',
        tier: 1,
        description: 'Gain +4 Gold whenever you complete a task.',
        costPoints: 1,
        unlock: { level: 2 },
        effects: [{ type: 'reward-flat', currency: 'gold', amount: 4, source: 'task' }]
    },
    {
        id: 'crystal-finish',
        name: 'Crystal Finish',
        category: 'momentum',
        tier: 2,
        description: 'Gain +1 Shard on D3 tasks. Requires 15 completed tasks.',
        costPoints: 1,
        costShards: 2,
        parentId: 'gilded-checklist',
        unlock: { level: 5, counterKey: 'tasksCompleted', counterMin: 15 },
        effects: [{ type: 'reward-flat', currency: 'shards', amount: 1, source: 'task', difficultyAtLeast: 3 }]
    },
    {
        id: 'scroll-savant',
        name: 'Scroll Savant',
        category: 'arcana',
        tier: 1,
        description: 'Spell Scrolls are earned 10% faster from Session XP.',
        costPoints: 1,
        costShards: 2,
        unlock: { level: 3 },
        effects: [{ type: 'spell-scroll-threshold-percent', percent: -10 }]
    },
    {
        id: 'ritual-attunement',
        name: 'Ritual Attunement',
        category: 'arcana',
        tier: 2,
        description: 'Timed spells last 25% longer and action spells gain +1 action. Requires Focus 10.',
        costPoints: 1,
        costShards: 2,
        parentId: 'scroll-savant',
        unlock: { level: 6, statKey: 'focus', statMin: 10 },
        effects: [
            { type: 'spell-duration-percent', percent: 25 },
            { type: 'spell-actions-flat', amount: 1 }
        ]
    }
];
function getPerkDefinitions() {
    return exports.PERKS;
}
function getPerkById(perkId) {
    return exports.PERKS.find(perk => perk.id === perkId);
}
function hasPerk(plugin, perkId) {
    return plugin.state.profile.perksUnlocked.includes(perkId);
}
function getPerkCategories() {
    return exports.PERK_CATEGORIES;
}
function getPerkRewardBonus(plugin, currency, source, difficulty) {
    let total = 0;
    for (const perkId of plugin.state.profile.perksUnlocked) {
        const perk = getPerkById(perkId);
        if (!perk)
            continue;
        for (const effect of perk.effects) {
            if (effect.type !== 'reward-flat' || effect.currency !== currency || effect.source !== source)
                continue;
            if ((effect.difficultyAtLeast ?? 0) > (difficulty ?? 0))
                continue;
            total += effect.amount ?? 0;
        }
    }
    return total;
}
function getSpellScrollThreshold(plugin, baseThreshold) {
    let multiplier = 1;
    for (const perkId of plugin.state.profile.perksUnlocked) {
        const perk = getPerkById(perkId);
        if (!perk)
            continue;
        for (const effect of perk.effects) {
            if (effect.type !== 'spell-scroll-threshold-percent')
                continue;
            multiplier += (effect.percent ?? 0) / 100;
        }
    }
    return Math.max(50, Math.round(baseThreshold * multiplier));
}
function applySpellDurationPerks(plugin, durationMinutes, durationActions) {
    let nextMinutes = durationMinutes;
    let nextActions = durationActions;
    for (const perkId of plugin.state.profile.perksUnlocked) {
        const perk = getPerkById(perkId);
        if (!perk)
            continue;
        for (const effect of perk.effects) {
            if (effect.type === 'spell-duration-percent' && typeof nextMinutes === 'number') {
                nextMinutes = Math.max(1, Math.round(nextMinutes * (1 + (effect.percent ?? 0) / 100)));
            }
            if (effect.type === 'spell-actions-flat' && typeof nextActions === 'number') {
                nextActions = Math.max(1, nextActions + (effect.amount ?? 0));
            }
        }
    }
    return { durationMinutes: nextMinutes, durationActions: nextActions };
}
function getPerkUnlockReasons(plugin, perk) {
    const reasons = [];
    if (hasPerk(plugin, perk.id))
        reasons.push('Already unlocked');
    if (plugin.state.profile.perkPoints < perk.costPoints)
        reasons.push(`Requires ${perk.costPoints} perk point${perk.costPoints === 1 ? '' : 's'}`);
    const shardCost = perk.costShards ?? 0;
    if (plugin.state.economy.shards < shardCost)
        reasons.push(`Requires ${shardCost} Shards`);
    if (plugin.state.profile.level < perk.unlock.level)
        reasons.push(`Requires level ${perk.unlock.level}`);
    if (perk.parentId && !hasPerk(plugin, perk.parentId)) {
        reasons.push(`Requires ${getPerkById(perk.parentId)?.name ?? perk.parentId}`);
    }
    if (perk.unlock.statKey && perk.unlock.statMin && (0, equipment_1.getEffectiveStatValue)(plugin, perk.unlock.statKey) < perk.unlock.statMin) {
        reasons.push(`Requires ${perk.unlock.statKey} ${perk.unlock.statMin}`);
    }
    if (perk.unlock.counterKey && perk.unlock.counterMin) {
        const current = plugin.state.counters[perk.unlock.counterKey];
        if (current < perk.unlock.counterMin)
            reasons.push(`Requires ${perk.unlock.counterMin} ${perk.unlock.counterKey}`);
    }
    return reasons;
}
function canUnlockPerk(plugin, perkId) {
    const perk = getPerkById(perkId);
    if (!perk)
        return { ok: false, reasons: ['Perk not found'] };
    const reasons = getPerkUnlockReasons(plugin, perk);
    return { ok: reasons.length === 0, reasons };
}
function unlockPerk(plugin, perkId) {
    const perk = getPerkById(perkId);
    if (!perk)
        return { ok: false, message: 'Perk not found.' };
    const check = canUnlockPerk(plugin, perkId);
    if (!check.ok)
        return { ok: false, message: check.reasons.join(' · ') };
    plugin.state.profile.perkPoints -= perk.costPoints;
    const shardCost = perk.costShards ?? 0;
    plugin.state.economy.shards -= shardCost;
    plugin.state.profile.perksUnlocked.push(perk.id);
    (0, history_1.addHistory)(plugin, 'perk', `Unlocked perk: ${perk.name}`, { perkPoints: -perk.costPoints, shards: -shardCost });
    return { ok: true, message: `Unlocked ${perk.name}.` };
}
