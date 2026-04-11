"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSpellSlotMaxForLevel = getSpellSlotMaxForLevel;
exports.syncSpellSlotsToLevel = syncSpellSlotsToLevel;
exports.restoreSpellSlots = restoreSpellSlots;
exports.getSpellSlotSummary = getSpellSlotSummary;
exports.getSpellDefinitions = getSpellDefinitions;
exports.getSpellById = getSpellById;
exports.getActiveSpellDefinition = getActiveSpellDefinition;
exports.formatSpellCondition = formatSpellCondition;
exports.formatSpellEffect = formatSpellEffect;
exports.getSpellDurationLabel = getSpellDurationLabel;
exports.getSpellModeLabel = getSpellModeLabel;
exports.getActiveSpellRemaining = getActiveSpellRemaining;
exports.getActiveSpellProgress = getActiveSpellProgress;
exports.getActiveSpellTone = getActiveSpellTone;
exports.expireActiveSpellIfNeeded = expireActiveSpellIfNeeded;
exports.applySpellRewardBonuses = applySpellRewardBonuses;
exports.buySpellScroll = buySpellScroll;
exports.buySpellScrollWithShards = buySpellScrollWithShards;
exports.castSpell = castSpell;
const obsidian_1 = require("obsidian");
const definitions_1 = require("./definitions");
const history_1 = require("./history");
const perks_1 = require("./perks");
const feats_1 = require("./feats");
function conditionMatches(condition, context) {
    switch (condition) {
        case 'all':
            return true;
        case 'task':
            return context.source === 'task';
        case 'note-modified':
            return context.source === 'note-modified';
        case 'daily-checkin':
            return context.source === 'daily-checkin';
        case 'note-score':
            return context.source === 'note-score';
        case 'd2plus':
            return context.source === 'task' && (context.difficulty ?? 0) >= 2;
        case 'd3':
            return context.source === 'task' && (context.difficulty ?? 0) >= 3;
        default:
            return false;
    }
}
function getSpellSlotMaxForLevel(level, maxCap = 6) {
    const tiers = [
        { minLevel: 1, slots: 1 },
        { minLevel: 3, slots: 2 },
        { minLevel: 6, slots: 3 },
        { minLevel: 10, slots: 4 },
        { minLevel: 15, slots: 5 },
        { minLevel: 20, slots: 6 }
    ];
    let slots = 1;
    for (const tier of tiers) {
        if (level >= tier.minLevel)
            slots = tier.slots;
    }
    return Math.max(1, Math.min(maxCap, slots));
}
function syncSpellSlotsToLevel(plugin, options) {
    const previousMax = plugin.state.magic.spellSlotsMax ?? 0;
    const bonusSlots = (0, feats_1.getFeatSpellSlotBonusFromIds)(plugin.state.profile.featsChosen);
    const nextMax = Math.min(plugin.settings.spellSlotMaxCap, getSpellSlotMaxForLevel(plugin.state.profile.level, plugin.settings.spellSlotMaxCap) + bonusSlots);
    plugin.state.magic.spellSlotsMax = nextMax;
    if (typeof plugin.state.magic.spellSlots !== 'number') {
        plugin.state.magic.spellSlots = nextMax;
    }
    if (options?.refill) {
        const restored = Math.max(0, nextMax - plugin.state.magic.spellSlots);
        plugin.state.magic.spellSlots = nextMax;
        return { max: nextMax, restored };
    }
    if (plugin.state.magic.spellSlots > nextMax) {
        plugin.state.magic.spellSlots = nextMax;
    }
    if (plugin.state.magic.spellSlots < 0) {
        plugin.state.magic.spellSlots = 0;
    }
    return { max: nextMax, restored: Math.max(0, nextMax - previousMax) };
}
function restoreSpellSlots(plugin, amount) {
    const { max } = syncSpellSlotsToLevel(plugin);
    const safeMax = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 0;
    const before = Number.isFinite(plugin.state.magic.spellSlots) ? Math.max(0, Math.floor(plugin.state.magic.spellSlots)) : 0;
    const restoreBy = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
    const next = Math.min(safeMax, before + restoreBy);
    plugin.state.magic.spellSlotsMax = safeMax;
    plugin.state.magic.spellSlots = next;
    return next - before;
}
function getSpellSlotSummary(plugin) {
    syncSpellSlotsToLevel(plugin);
    return `${plugin.state.magic.spellSlots}/${plugin.state.magic.spellSlotsMax} Spell Slot${plugin.state.magic.spellSlotsMax === 1 ? '' : 's'}`;
}
function getSpellDefinitions(plugin) {
    return definitions_1.SPELLS.filter(spell => plugin.state.magic.knownSpells.includes(spell.id));
}
function getSpellById(spellId) {
    return definitions_1.SPELLS.find(spell => spell.id === spellId);
}
function getActiveSpellDefinition(plugin) {
    const active = plugin.state.magic.activeSpell;
    if (!active)
        return undefined;
    return getSpellById(active.spellId);
}
function formatSpellCondition(condition) {
    switch (condition) {
        case 'all': return 'All rewards';
        case 'task': return 'Any task';
        case 'note-modified': return 'Note edits';
        case 'daily-checkin': return 'Daily check-in';
        case 'note-score': return 'Note scoring';
        case 'd2plus': return 'D2+ tasks';
        case 'd3': return 'D3 tasks';
        default: return 'Unknown trigger';
    }
}
function formatSpellEffect(effect) {
    const trigger = formatSpellCondition(effect.condition);
    switch (effect.type) {
        case 'gp-flat':
            return `+${effect.value} Gold on ${trigger}`;
        case 'gp-percent':
            return `+${effect.value}% Gold on ${trigger}`;
        case 'xp-flat':
            return `+${effect.value} XP on ${trigger}`;
        case 'shard-flat':
            return `+${effect.value} Shard${effect.value === 1 ? '' : 's'} on ${trigger}`;
        case 'streak-shield':
            return `+${effect.value} Streak Shield charge${effect.value === 1 ? '' : 's'} on ${trigger}`;
        default:
            return trigger;
    }
}
function getSpellDurationLabel(spell) {
    if (spell.durationMinutes) {
        const hours = Math.floor(spell.durationMinutes / 60);
        const minutes = spell.durationMinutes % 60;
        if (hours > 0 && minutes > 0)
            return `${hours}h ${minutes}m`;
        if (hours > 0)
            return `${hours} hour${hours === 1 ? '' : 's'}`;
        return `${minutes} minute${minutes === 1 ? '' : 's'}`;
    }
    if (spell.durationActions) {
        return `${spell.durationActions} action${spell.durationActions === 1 ? '' : 's'}`;
    }
    return 'Instant';
}
function getSpellModeLabel(spell) {
    if (spell.durationMinutes)
        return 'Timed Buff';
    if (spell.durationActions)
        return 'Charge Buff';
    return 'Spell';
}
function getActiveSpellRemaining(plugin) {
    const active = plugin.state.magic.activeSpell;
    if (!active)
        return 'No active spell';
    if (typeof active.remainingActions === 'number') {
        return `${active.remainingActions} action${active.remainingActions === 1 ? '' : 's'} remaining`;
    }
    if (active.expiresAt) {
        const ms = new Date(active.expiresAt).getTime() - Date.now();
        if (ms <= 0)
            return 'Expired';
        const totalMinutes = Math.ceil(ms / 60000);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        if (hours > 0)
            return `${hours}h ${minutes}m remaining`;
        return `${minutes}m remaining`;
    }
    return 'Active';
}
function getActiveSpellProgress(plugin) {
    const active = plugin.state.magic.activeSpell;
    const def = getActiveSpellDefinition(plugin);
    if (!active || !def)
        return undefined;
    if (typeof active.remainingActions === 'number' && typeof def.durationActions === 'number' && def.durationActions > 0) {
        const used = def.durationActions - active.remainingActions;
        return Math.max(0, Math.min(100, Math.round((used / def.durationActions) * 100)));
    }
    if (active.expiresAt && active.castAt) {
        const start = new Date(active.castAt).getTime();
        const end = new Date(active.expiresAt).getTime();
        const now = Date.now();
        const total = end - start;
        if (total <= 0)
            return 100;
        const elapsed = Math.max(0, Math.min(total, now - start));
        return Math.max(0, Math.min(100, Math.round((elapsed / total) * 100)));
    }
    return undefined;
}
function getActiveSpellTone(_plugin) {
    return 'buff';
}
function expireActiveSpellIfNeeded(plugin, quietly = false) {
    const active = plugin.state.magic.activeSpell;
    if (!active)
        return false;
    const expiredByTime = !!active.expiresAt && new Date(active.expiresAt).getTime() <= Date.now();
    const expiredByActions = typeof active.remainingActions === 'number' && active.remainingActions <= 0;
    if (!expiredByTime && !expiredByActions)
        return false;
    const def = getSpellById(active.spellId);
    plugin.state.magic.activeSpell = undefined;
    (0, history_1.addHistory)(plugin, 'spell-expired', `Spell expired: ${def?.name ?? active.spellId}`, {});
    if (!quietly)
        new obsidian_1.Notice(`${def?.name ?? 'Spell'} expired.`);
    return true;
}
function applySpellRewardBonuses(plugin, rewards, context) {
    expireActiveSpellIfNeeded(plugin, true);
    const active = plugin.state.magic.activeSpell;
    const definition = getActiveSpellDefinition(plugin);
    if (!active || !definition)
        return rewards;
    let usedAction = false;
    const next = { gold: rewards.gold ?? 0, xp: rewards.xp ?? 0, shards: rewards.shards ?? 0 };
    for (const effect of definition.effects) {
        if (!conditionMatches(effect.condition, context))
            continue;
        switch (effect.type) {
            case 'gp-flat':
                next.gold += effect.value;
                usedAction = true;
                break;
            case 'gp-percent':
                next.gold += Math.round(next.gold * (effect.value / 100));
                usedAction = true;
                break;
            case 'xp-flat':
                next.xp += effect.value;
                usedAction = true;
                break;
            case 'shard-flat':
                next.shards += effect.value;
                usedAction = true;
                break;
            case 'streak-shield':
                plugin.state.streaks.streakShieldCharges += effect.value;
                usedAction = true;
                break;
        }
    }
    if (usedAction && typeof active.remainingActions === 'number') {
        active.remainingActions -= 1;
        if (active.remainingActions <= 0) {
            expireActiveSpellIfNeeded(plugin);
        }
    }
    return next;
}
function buySpellScroll(plugin) {
    if (!plugin.settings.enableShop)
        return { ok: false, message: 'Coin Purse is disabled in settings.' };
    if (plugin.state.economy.gold < plugin.settings.spellScrollGoldCost)
        return { ok: false, message: 'Not enough Gold for a Spell Scroll.' };
    plugin.state.economy.gold -= plugin.settings.spellScrollGoldCost;
    plugin.state.economy.spellScrolls += 1;
    plugin.state.counters.shopPurchases += 1;
    (0, history_1.addHistory)(plugin, 'spell-scroll', 'Bought a Spell Scroll with Gold', { gold: -plugin.settings.spellScrollGoldCost, spellScrolls: 1 });
    return { ok: true, message: 'Bought a Spell Scroll.' };
}
function buySpellScrollWithShards(plugin) {
    const shardCost = plugin.settings.spellScrollShardCost;
    if (!plugin.settings.enableShop)
        return { ok: false, message: 'Coin Purse is disabled in settings.' };
    if (plugin.state.economy.shards < shardCost)
        return { ok: false, message: 'Not enough Shards for a Spell Scroll.' };
    plugin.state.economy.shards -= shardCost;
    plugin.state.economy.spellScrolls += 1;
    plugin.state.counters.shopPurchases += 1;
    (0, history_1.addHistory)(plugin, 'spell-scroll', 'Bought a Spell Scroll with Shards', { shards: -shardCost, spellScrolls: 1 });
    return { ok: true, message: 'Bought a Spell Scroll with Shards.' };
}
function castSpell(plugin, spellId) {
    const spell = getSpellById(spellId);
    if (!spell)
        return { ok: false, message: 'Spell not found.' };
    expireActiveSpellIfNeeded(plugin, true);
    syncSpellSlotsToLevel(plugin);
    if (plugin.state.economy.spellScrolls < spell.costScrolls)
        return { ok: false, message: 'Not enough Spell Scrolls.' };
    if (plugin.state.magic.spellSlots <= 0)
        return { ok: false, message: 'No Spell Slots remaining. Restore one with a daily check-in or level up.' };
    const replaced = plugin.state.magic.activeSpell ? getSpellById(plugin.state.magic.activeSpell.spellId) : undefined;
    if (replaced) {
        (0, history_1.addHistory)(plugin, 'spell-replaced', `Replaced active spell: ${replaced.name}`, {});
    }
    plugin.state.economy.spellScrolls -= spell.costScrolls;
    plugin.state.magic.spellSlots -= 1;
    const adjustedDuration = (0, perks_1.applySpellDurationPerks)(plugin, spell.durationMinutes, spell.durationActions);
    plugin.state.magic.activeSpell = {
        spellId: spell.id,
        castAt: new Date().toISOString(),
        expiresAt: adjustedDuration.durationMinutes ? new Date(Date.now() + adjustedDuration.durationMinutes * 60000).toISOString() : undefined,
        remainingActions: adjustedDuration.durationActions
    };
    plugin.state.counters.spellsCast += 1;
    (0, history_1.addHistory)(plugin, 'spell-cast', `Cast ${spell.name}`, { spellScrolls: -spell.costScrolls, spellSlots: -1 });
    const replacementText = replaced ? ` Replaced ${replaced.name}.` : '';
    const durationText = adjustedDuration.durationMinutes && adjustedDuration.durationMinutes !== spell.durationMinutes
        ? `${getSpellDurationLabel(spell)} → ${adjustedDuration.durationMinutes}m`
        : adjustedDuration.durationActions && adjustedDuration.durationActions !== spell.durationActions
            ? `${getSpellDurationLabel(spell)} → ${adjustedDuration.durationActions} actions`
            : getSpellDurationLabel(spell);
    return { ok: true, message: `Cast ${spell.name} — ${durationText}. ${plugin.state.magic.spellSlots}/${plugin.state.magic.spellSlotsMax} slots remain.${replacementText}`.trim() };
}
