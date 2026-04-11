"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFeatById = getFeatById;
exports.hasFeat = hasFeat;
exports.getFeatCategoryLabel = getFeatCategoryLabel;
exports.shouldAwardFeatPointAtLevel = shouldAwardFeatPointAtLevel;
exports.getFeatRewardBonus = getFeatRewardBonus;
exports.getFeatDisciplineTaskBonus = getFeatDisciplineTaskBonus;
exports.getFeatLevelUpShardBonus = getFeatLevelUpShardBonus;
exports.getFeatSpellScrollThreshold = getFeatSpellScrollThreshold;
exports.getFeatSpellSlotBonusFromIds = getFeatSpellSlotBonusFromIds;
exports.getFeatStatBonus = getFeatStatBonus;
exports.getFeatUnlockReasons = getFeatUnlockReasons;
exports.canChooseFeat = canChooseFeat;
exports.getAvailableFeatsGrouped = getAvailableFeatsGrouped;
const definitions_1 = require("./definitions");
const FEAT_CATEGORY_LABELS = {
    mind: 'Mind',
    momentum: 'Momentum',
    arcana: 'Arcana',
    craft: 'Craft'
};
function getFeatById(featId) {
    return definitions_1.FEATS.find(feat => feat.id === featId);
}
function hasFeat(plugin, featId) {
    return plugin.state.profile.featsChosen.includes(featId);
}
function getFeatCategoryLabel(category) {
    return FEAT_CATEGORY_LABELS[category] ?? category;
}
function shouldAwardFeatPointAtLevel(level) {
    if (level <= 20)
        return level % 5 === 0;
    return level % 4 === 0;
}
function getFeatRewardBonus(plugin, currency, source) {
    let total = 0;
    for (const featId of plugin.state.profile.featsChosen) {
        const feat = getFeatById(featId);
        if (!feat)
            continue;
        for (const effect of feat.effects) {
            if (effect.type !== 'reward-flat' || effect.currency !== currency || effect.source !== source)
                continue;
            total += effect.amount ?? 0;
        }
    }
    return total;
}
function getFeatDisciplineTaskBonus(plugin) {
    let total = 0;
    for (const featId of plugin.state.profile.featsChosen) {
        const feat = getFeatById(featId);
        if (!feat)
            continue;
        for (const effect of feat.effects) {
            if (effect.type === 'discipline-task-flat')
                total += effect.amount ?? 0;
        }
    }
    return total;
}
function getFeatLevelUpShardBonus(plugin) {
    let total = 0;
    for (const featId of plugin.state.profile.featsChosen) {
        const feat = getFeatById(featId);
        if (!feat)
            continue;
        for (const effect of feat.effects) {
            if (effect.type === 'levelup-shard-flat')
                total += effect.amount ?? 0;
        }
    }
    return total;
}
function getFeatSpellScrollThreshold(baseThreshold, featIds) {
    let multiplier = 1;
    for (const featId of featIds) {
        const feat = getFeatById(featId);
        if (!feat)
            continue;
        for (const effect of feat.effects) {
            if (effect.type === 'spell-scroll-threshold-percent')
                multiplier += (effect.percent ?? 0) / 100;
        }
    }
    return Math.max(50, Math.round(baseThreshold * multiplier));
}
function getFeatSpellSlotBonusFromIds(featIds) {
    let total = 0;
    for (const featId of featIds) {
        const feat = getFeatById(featId);
        if (!feat)
            continue;
        for (const effect of feat.effects) {
            if (effect.type === 'spell-slot-max-flat')
                total += effect.amount ?? 0;
        }
    }
    return total;
}
function getFeatStatBonus(plugin, statKey) {
    let total = 0;
    for (const featId of plugin.state.profile.featsChosen) {
        const feat = getFeatById(featId);
        if (!feat)
            continue;
        for (const effect of feat.effects) {
            if (effect.type === 'stat-flat' && effect.statKey === statKey)
                total += effect.amount ?? 0;
        }
    }
    return total;
}
function getFeatUnlockReasons(plugin, feat) {
    const reasons = [];
    if (hasFeat(plugin, feat.id))
        reasons.push('Already chosen');
    if (plugin.state.profile.featPoints < 1)
        reasons.push('Requires 1 feat point');
    if (plugin.state.profile.level < feat.minLevel)
        reasons.push(`Requires level ${feat.minLevel}`);
    for (const achievementId of feat.requiredAchievementIds ?? []) {
        const achievement = plugin.state.achievements.find(entry => entry.id === achievementId);
        if (!achievement?.unlocked)
            reasons.push(`Requires ${achievement?.name ?? achievementId}`);
    }
    return reasons;
}
function canChooseFeat(plugin, featId) {
    const feat = getFeatById(featId);
    if (!feat)
        return { ok: false, reasons: ['Feat not found'] };
    const reasons = getFeatUnlockReasons(plugin, feat);
    return { ok: reasons.length === 0, reasons };
}
function getAvailableFeatsGrouped(plugin) {
    const groups = { mind: [], momentum: [], arcana: [], craft: [] };
    for (const feat of definitions_1.FEATS)
        groups[feat.category].push(feat);
    return groups;
}
