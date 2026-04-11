"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normaliseSettings = normaliseSettings;
exports.normaliseState = normaliseState;
const progression_1 = require("../engine/progression");
const definitions_1 = require("../engine/definitions");
const balance_1 = require("../engine/balance");
const spells_1 = require("../engine/spells");
const feats_1 = require("../engine/feats");
function dedupe(values) {
    return Array.from(new Set(values.map(v => v.trim()).filter(Boolean)));
}
function normaliseSettings(settings) {
    settings.xpPerNoteCreate = (0, balance_1.clampNumber)(settings.xpPerNoteCreate, 10, 0, 10000);
    settings.xpPerNoteModify = (0, balance_1.clampNumber)(settings.xpPerNoteModify, 2, 0, 10000);
    settings.xpPerTaskUnit = (0, balance_1.clampNumber)(settings.xpPerTaskUnit, 15, 0, 10000);
    settings.goldPerTaskUnit = (0, balance_1.clampNumber)(settings.goldPerTaskUnit, 10, 0, 10000);
    settings.shardsPerDailyCheckin = (0, balance_1.clampNumber)(settings.shardsPerDailyCheckin, 1, 0, 100);
    settings.shardsPerD2Task = (0, balance_1.clampNumber)(settings.shardsPerD2Task, 0, 0, 100);
    settings.shardsPerD3Task = (0, balance_1.clampNumber)(settings.shardsPerD3Task, 1, 0, 100);
    settings.noteScoreShardThreshold = (0, balance_1.clampNumber)(settings.noteScoreShardThreshold, 45, 1, 1000);
    settings.noteScoreShardHighThreshold = (0, balance_1.clampNumber)(settings.noteScoreShardHighThreshold, 70, settings.noteScoreShardThreshold, 1000);
    settings.globalXpMultiplier = (0, balance_1.clampNumber)(settings.globalXpMultiplier, 1, 0, 10);
    settings.globalGoldMultiplier = (0, balance_1.clampNumber)(settings.globalGoldMultiplier, 1, 0, 10);
    settings.globalShardMultiplier = (0, balance_1.clampNumber)(settings.globalShardMultiplier, 1, 0, 10);
    settings.levelUpShardBase = (0, balance_1.clampNumber)(settings.levelUpShardBase, 1, 0, 25);
    settings.spellScrollGoldCost = (0, balance_1.clampNumber)(settings.spellScrollGoldCost, 250, 1, 50000);
    settings.spellScrollShardCost = (0, balance_1.clampNumber)(settings.spellScrollShardCost, 4, 1, 5000);
    settings.spellScrollXpThreshold = (0, balance_1.clampNumber)(settings.spellScrollXpThreshold, 1000, 50, 1000000);
    settings.spellSlotMaxCap = (0, balance_1.clampNumber)(settings.spellSlotMaxCap, 6, 1, 20);
    settings.spellSlotsRestoredPerDailyCheckin = (0, balance_1.clampNumber)(settings.spellSlotsRestoredPerDailyCheckin, 1, 0, 20);
    settings.maxHistoryEntries = (0, balance_1.clampNumber)(settings.maxHistoryEntries, 500, 50, 5000);
    settings.taskSyncDebounceMs = (0, balance_1.clampNumber)(settings.taskSyncDebounceMs, 600, 0, 10000);
    settings.maxTasksPerFile = (0, balance_1.clampNumber)(settings.maxTasksPerFile, 250, 25, 5000);
    settings.portraitDropFolder = String(settings.portraitDropFolder ?? 'Assets/Portraits').trim().replace(/^\/+|\/+$/g, '') || 'Assets/Portraits';
    settings.completedTaskStatuses = Array.from(new Set((settings.completedTaskStatuses ?? ['x', 'X']).map(status => String(status ?? '').trim()).filter(Boolean).map(status => status[0])));
    if (settings.completedTaskStatuses.length === 0)
        settings.completedTaskStatuses = ['x', 'X'];
    settings.stripTasksPluginDates = Boolean(settings.stripTasksPluginDates ?? true);
    settings.stripTasksPluginRecurrence = Boolean(settings.stripTasksPluginRecurrence ?? true);
    settings.stripTasksPluginPriority = Boolean(settings.stripTasksPluginPriority ?? true);
    settings.stripDataviewInlineFields = Boolean(settings.stripDataviewInlineFields ?? true);
    settings.stripTaskBlockIds = Boolean(settings.stripTaskBlockIds ?? true);
    settings.excludedFolders = dedupe(settings.excludedFolders);
    settings.excludedTags = dedupe(settings.excludedTags.map(tag => {
        const trimmed = tag.trim();
        if (!trimmed)
            return '';
        return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    }));
    settings.availableRaces = dedupe(settings.availableRaces);
    settings.availableClasses = dedupe(settings.availableClasses);
    settings.availableTitles = dedupe(settings.availableTitles);
    return settings;
}
function normaliseState(state, settings) {
    state.version = Math.max(14, (0, balance_1.clampNumber)(state.version, 14, 1, 999));
    state.profile.level = (0, balance_1.clampNumber)(state.profile.level, 1, 1, 9999);
    state.profile.xp = (0, balance_1.clampNumber)(state.profile.xp, 0, 0, 10000000);
    state.profile.xpToNext = (0, progression_1.xpToNextLevel)(state.profile.level);
    state.profile.featPoints = (0, balance_1.clampNumber)(state.profile.featPoints, 0, 0, 999);
    state.profile.perkPoints = (0, balance_1.clampNumber)(state.profile.perkPoints, 0, 0, 999);
    state.profile.featsChosen = Array.from(new Set((state.profile.featsChosen ?? []).filter(Boolean)));
    state.profile.perksUnlocked = Array.from(new Set((state.profile.perksUnlocked ?? []).filter(Boolean)));
    state.profile.portrait.zoom = (0, balance_1.clampNumber)(state.profile.portrait.zoom, 100, 50, 200);
    state.profile.portrait.focusY = (0, balance_1.clampNumber)(state.profile.portrait.focusY, 0, -50, 50);
    state.profile.portrait.selectedId = state.profile.portrait.selectedId || 'scribe';
    state.profile.portrait.customImageUrl = String(state.profile.portrait.customImageUrl ?? '').trim();
    state.progression.activeXpBoostPercent = (0, balance_1.clampNumber)(state.progression.activeXpBoostPercent, 0, 0, 1000);
    state.progression.sessionXp = (0, balance_1.clampNumber)(state.progression.sessionXp, 0, 0, 10000000);
    state.progression.sessionScrollsEarned = (0, balance_1.clampNumber)(state.progression.sessionScrollsEarned, 0, 0, 10000);
    state.economy.gold = (0, balance_1.clampNumber)(state.economy.gold, 0, 0, 10000000);
    state.economy.shards = (0, balance_1.clampNumber)(state.economy.shards, 0, 0, 10000000);
    state.economy.spellScrolls = (0, balance_1.clampNumber)(state.economy.spellScrolls, 0, 0, 100000);
    state.economy.inventory = (state.economy.inventory ?? []).filter(item => item && item.quantity > 0).map(item => ({ ...item, quantity: (0, balance_1.clampNumber)(item.quantity, 1, 1, 9999), magnitude: (0, balance_1.clampNumber)(item.magnitude, 0, 0, 9999), itemType: item.itemType === 'equipment' ? 'equipment' : 'consumable' }));
    state.economy.equipped = state.economy.equipped ?? {};
    for (const slot of ['tool', 'trinket', 'attire']) {
        const instanceId = state.economy.equipped[slot];
        if (instanceId && !state.economy.inventory.some(item => item.instanceId === instanceId && item.itemType === 'equipment')) {
            delete state.economy.equipped[slot];
        }
    }
    state.crafting.recipesUnlocked = Array.from(new Set((state.crafting.recipesUnlocked ?? []).filter(Boolean)));
    state.history = (0, balance_1.trimHistory)(Array.isArray(state.history) ? state.history : [], settings.maxHistoryEntries);
    state.magic.knownSpells = Array.from(new Set((state.magic.knownSpells ?? []).filter(id => definitions_1.SPELLS.some(spell => spell.id === id))));
    if (state.magic.activeSpell && !state.magic.knownSpells.includes(state.magic.activeSpell.spellId)) {
        state.magic.activeSpell = undefined;
    }
    if (state.magic.activeSpell?.remainingActions != null) {
        state.magic.activeSpell.remainingActions = (0, balance_1.clampNumber)(state.magic.activeSpell.remainingActions, 0, 0, 999);
    }
    const slotMax = Math.min(settings.spellSlotMaxCap, (0, spells_1.getSpellSlotMaxForLevel)(state.profile.level, settings.spellSlotMaxCap) + (0, feats_1.getFeatSpellSlotBonusFromIds)(state.profile.featsChosen));
    state.magic.spellSlotsMax = (0, balance_1.clampNumber)(state.magic.spellSlotsMax, slotMax, 0, settings.spellSlotMaxCap);
    state.magic.spellSlotsMax = Math.max(slotMax, state.magic.spellSlotsMax);
    state.magic.spellSlots = (0, balance_1.clampNumber)(state.magic.spellSlots, state.magic.spellSlotsMax, 0, state.magic.spellSlotsMax);
    Object.values(state.taskData ?? {}).forEach(task => {
        task.difficulty = (0, balance_1.clampNumber)(task.difficulty, 1, 1, 3);
        task.rewardGold = (0, balance_1.clampNumber)(task.rewardGold, 0, 0, 100000);
        task.rewardXp = (0, balance_1.clampNumber)(task.rewardXp, 0, 0, 100000);
        task.rewardShards = (0, balance_1.clampNumber)(task.rewardShards, 0, 0, 100000);
        task.parsedRewardGold = (0, balance_1.clampNumber)(task.parsedRewardGold ?? task.rewardGold, task.rewardGold, 0, 100000);
        task.parsedRewardXp = (0, balance_1.clampNumber)(task.parsedRewardXp ?? task.rewardXp, task.rewardXp, 0, 100000);
        task.parsedRewardShards = (0, balance_1.clampNumber)(task.parsedRewardShards ?? task.rewardShards, task.rewardShards, 0, 100000);
    });
    return state;
}
