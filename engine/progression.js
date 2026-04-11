"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.xpToNextLevel = xpToNextLevel;
exports.applyXp = applyXp;
exports.maybeAwardSessionSpellScroll = maybeAwardSessionSpellScroll;
exports.resetSessionProgress = resetSessionProgress;
exports.removeXp = removeXp;
exports.checkLevelUp = checkLevelUp;
const history_1 = require("./history");
const perks_1 = require("./perks");
const feats_1 = require("./feats");
const spells_1 = require("./spells");
function xpToNextLevel(level) {
    return 100 + (level - 1) * 50;
}
function applyXp(plugin, baseXp) {
    const boosted = Math.round(baseXp * plugin.settings.globalXpMultiplier * (1 + plugin.state.progression.activeXpBoostPercent / 100));
    plugin.state.profile.xp += boosted;
    plugin.state.progression.lastRewardAt = new Date().toISOString();
    plugin.state.progression.sessionXp += boosted;
    maybeAwardSessionSpellScroll(plugin);
    return boosted;
}
function maybeAwardSessionSpellScroll(plugin) {
    const adjustedThreshold = (0, feats_1.getFeatSpellScrollThreshold)((0, perks_1.getSpellScrollThreshold)(plugin, plugin.settings.spellScrollXpThreshold), plugin.state.profile.featsChosen);
    const totalEarned = Math.floor(plugin.state.progression.sessionXp / adjustedThreshold);
    const delta = totalEarned - plugin.state.progression.sessionScrollsEarned;
    if (delta > 0) {
        plugin.state.progression.sessionScrollsEarned = totalEarned;
        plugin.state.economy.spellScrolls += delta;
        (0, history_1.addHistory)(plugin, 'spell-scroll', `Earned ${delta} Spell Scroll${delta === 1 ? '' : 's'} from Session XP`, { spellScrolls: delta });
    }
    return Math.max(0, delta);
}
function reconcileSessionSpellScrolls(plugin) {
    const adjustedThreshold = (0, feats_1.getFeatSpellScrollThreshold)((0, perks_1.getSpellScrollThreshold)(plugin, plugin.settings.spellScrollXpThreshold), plugin.state.profile.featsChosen);
    const totalEarned = Math.floor(plugin.state.progression.sessionXp / adjustedThreshold);
    const delta = totalEarned - plugin.state.progression.sessionScrollsEarned;
    if (delta === 0)
        return 0;
    plugin.state.progression.sessionScrollsEarned = totalEarned;
    if (delta > 0) {
        plugin.state.economy.spellScrolls += delta;
        (0, history_1.addHistory)(plugin, 'spell-scroll', `Earned ${delta} Spell Scroll${delta === 1 ? '' : 's'} from Session XP`, { spellScrolls: delta });
        return delta;
    }
    const removed = Math.min(plugin.state.economy.spellScrolls, Math.abs(delta));
    if (removed > 0) {
        plugin.state.economy.spellScrolls -= removed;
        (0, history_1.addHistory)(plugin, 'spell-scroll', `Lost ${removed} Session Spell Scroll${removed === 1 ? '' : 's'}`, { spellScrolls: -removed });
    }
    return -removed;
}
function resetSessionProgress(plugin) {
    plugin.state.progression.sessionXp = 0;
    plugin.state.progression.sessionScrollsEarned = 0;
}
function removeXp(plugin, amount) {
    let remaining = Math.max(0, Math.round(amount));
    let removed = 0;
    plugin.state.progression.sessionXp = Math.max(0, plugin.state.progression.sessionXp - remaining);
    while (remaining > 0) {
        if (plugin.state.profile.xp >= remaining) {
            plugin.state.profile.xp -= remaining;
            removed += remaining;
            remaining = 0;
            break;
        }
        const spent = plugin.state.profile.xp;
        plugin.state.profile.xp = 0;
        removed += spent;
        remaining -= spent;
        if (plugin.state.profile.level <= 1)
            break;
        plugin.state.profile.level -= 1;
        plugin.state.profile.xpToNext = xpToNextLevel(plugin.state.profile.level);
        plugin.state.profile.xp = plugin.state.profile.xpToNext;
    }
    plugin.state.profile.xpToNext = xpToNextLevel(plugin.state.profile.level);
    reconcileSessionSpellScrolls(plugin);
    (0, spells_1.syncSpellSlotsToLevel)(plugin);
    return removed;
}
function checkLevelUp(plugin) {
    let levelsGained = 0;
    while (plugin.state.profile.xp >= plugin.state.profile.xpToNext) {
        plugin.state.profile.xp -= plugin.state.profile.xpToNext;
        plugin.state.profile.level += 1;
        plugin.state.profile.xpToNext = xpToNextLevel(plugin.state.profile.level);
        plugin.state.economy.shards += plugin.settings.levelUpShardBase + (0, feats_1.getFeatLevelUpShardBonus)(plugin);
        levelsGained += 1;
        if ((0, feats_1.shouldAwardFeatPointAtLevel)(plugin.state.profile.level)) {
            plugin.state.profile.featPoints += 1;
        }
        if (plugin.state.profile.level % 3 === 0) {
            plugin.state.profile.perkPoints += 1;
        }
    }
    if (levelsGained > 0) {
        (0, spells_1.syncSpellSlotsToLevel)(plugin, { refill: true });
    }
    else {
        (0, spells_1.syncSpellSlotsToLevel)(plugin);
    }
    return levelsGained;
}
