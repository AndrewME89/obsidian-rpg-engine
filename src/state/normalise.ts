import type { GameState } from "../types";
import { xpToNextLevel } from "../engine/progression";
import { SPELLS } from "../engine/definitions";
import { clampNumber, trimHistory } from "../engine/balance";
import { getSpellSlotMaxForLevel } from "../engine/spells";
import { getFeatSpellSlotBonusFromIds } from "../engine/feats";
import type { RPGEngineSettings } from "../settings";

function dedupe(values: string[]): string[] {
  return Array.from(new Set(values.map(v => v.trim()).filter(Boolean)));
}

export function normaliseSettings(settings: RPGEngineSettings): RPGEngineSettings {
  settings.xpPerNoteCreate = clampNumber(settings.xpPerNoteCreate, 10, 0, 10000);
  settings.xpPerNoteModify = clampNumber(settings.xpPerNoteModify, 2, 0, 10000);
  settings.xpPerTaskUnit = clampNumber(settings.xpPerTaskUnit, 15, 0, 10000);
  settings.goldPerTaskUnit = clampNumber(settings.goldPerTaskUnit, 10, 0, 10000);
  settings.shardsPerDailyCheckin = clampNumber(settings.shardsPerDailyCheckin, 1, 0, 100);
  settings.shardsPerD2Task = clampNumber(settings.shardsPerD2Task, 0, 0, 100);
  settings.shardsPerD3Task = clampNumber(settings.shardsPerD3Task, 1, 0, 100);
  settings.noteScoreShardThreshold = clampNumber(settings.noteScoreShardThreshold, 45, 1, 1000);
  settings.noteScoreShardHighThreshold = clampNumber(settings.noteScoreShardHighThreshold, 70, settings.noteScoreShardThreshold, 1000);
  settings.globalXpMultiplier = clampNumber(settings.globalXpMultiplier, 1, 0, 10);
  settings.globalGoldMultiplier = clampNumber(settings.globalGoldMultiplier, 1, 0, 10);
  settings.globalShardMultiplier = clampNumber(settings.globalShardMultiplier, 1, 0, 10);
  settings.levelUpShardBase = clampNumber(settings.levelUpShardBase, 1, 0, 25);
  settings.spellScrollGoldCost = clampNumber(settings.spellScrollGoldCost, 250, 1, 50000);
  settings.spellScrollShardCost = clampNumber(settings.spellScrollShardCost, 4, 1, 5000);
  settings.spellScrollXpThreshold = clampNumber(settings.spellScrollXpThreshold, 1000, 50, 1000000);
  settings.spellSlotMaxCap = clampNumber(settings.spellSlotMaxCap, 6, 1, 20);
  settings.spellSlotsRestoredPerDailyCheckin = clampNumber(settings.spellSlotsRestoredPerDailyCheckin, 1, 0, 20);
  settings.maxHistoryEntries = clampNumber(settings.maxHistoryEntries, 500, 50, 5000);
  settings.taskSyncDebounceMs = clampNumber(settings.taskSyncDebounceMs, 600, 0, 10000);
  settings.maxTasksPerFile = clampNumber(settings.maxTasksPerFile, 250, 25, 5000);
  settings.portraitDropFolder = String(settings.portraitDropFolder ?? 'Assets/Portraits').trim().replace(/^\/+|\/+$/g, '') || 'Assets/Portraits';
  settings.completedTaskStatuses = Array.from(new Set((settings.completedTaskStatuses ?? ['x', 'X']).map(status => String(status ?? '').trim()).filter(Boolean).map(status => status[0])));
  if (settings.completedTaskStatuses.length === 0) settings.completedTaskStatuses = ['x', 'X'];
  settings.stripTasksPluginDates = Boolean(settings.stripTasksPluginDates ?? true);
  settings.stripTasksPluginRecurrence = Boolean(settings.stripTasksPluginRecurrence ?? true);
  settings.stripTasksPluginPriority = Boolean(settings.stripTasksPluginPriority ?? true);
  settings.stripDataviewInlineFields = Boolean(settings.stripDataviewInlineFields ?? true);
  settings.stripTaskBlockIds = Boolean(settings.stripTaskBlockIds ?? true);
  settings.excludedFolders = dedupe(settings.excludedFolders);
  settings.excludedTags = dedupe(settings.excludedTags.map(tag => {
    const trimmed = tag.trim();
    if (!trimmed) return '';
    return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  }));
  settings.availableRaces = dedupe(settings.availableRaces);
  settings.availableClasses = dedupe(settings.availableClasses);
  settings.availableTitles = dedupe(settings.availableTitles);
  return settings;
}

export function normaliseState(state: GameState, settings: RPGEngineSettings): GameState {
  state.version = Math.max(14, clampNumber(state.version, 14, 1, 999));
  state.profile.level = clampNumber(state.profile.level, 1, 1, 9999);
  state.profile.xp = clampNumber(state.profile.xp, 0, 0, 10_000_000);
  state.profile.xpToNext = xpToNextLevel(state.profile.level);
  state.profile.featPoints = clampNumber(state.profile.featPoints, 0, 0, 999);
  state.profile.perkPoints = clampNumber(state.profile.perkPoints, 0, 0, 999);
  state.profile.featsChosen = Array.from(new Set((state.profile.featsChosen ?? []).filter(Boolean)));
  state.profile.perksUnlocked = Array.from(new Set((state.profile.perksUnlocked ?? []).filter(Boolean)));
  state.profile.portrait.zoom = clampNumber(state.profile.portrait.zoom, 100, 50, 200);
  state.profile.portrait.focusY = clampNumber(state.profile.portrait.focusY, 0, -50, 50);
  state.profile.portrait.selectedId = state.profile.portrait.selectedId || 'scribe';
  state.profile.portrait.customImageUrl = String(state.profile.portrait.customImageUrl ?? '').trim();
  state.progression.activeXpBoostPercent = clampNumber(state.progression.activeXpBoostPercent, 0, 0, 1000);
  state.progression.sessionXp = clampNumber(state.progression.sessionXp, 0, 0, 10_000_000);
  state.progression.sessionScrollsEarned = clampNumber(state.progression.sessionScrollsEarned, 0, 0, 10000);
  state.economy.gold = clampNumber(state.economy.gold, 0, 0, 10_000_000);
  state.economy.shards = clampNumber(state.economy.shards, 0, 0, 10_000_000);
  state.economy.spellScrolls = clampNumber(state.economy.spellScrolls, 0, 0, 100000);
  state.economy.inventory = (state.economy.inventory ?? []).filter(item => item && item.quantity > 0).map(item => ({ ...item, quantity: clampNumber(item.quantity, 1, 1, 9999), magnitude: clampNumber(item.magnitude, 0, 0, 9999), itemType: item.itemType === 'equipment' ? 'equipment' : 'consumable' }));
  state.economy.equipped = state.economy.equipped ?? {};
  for (const slot of ['tool', 'trinket', 'attire'] as const) {
    const instanceId = state.economy.equipped[slot];
    if (instanceId && !state.economy.inventory.some(item => item.instanceId === instanceId && item.itemType === 'equipment')) {
      delete state.economy.equipped[slot];
    }
  }
  state.crafting.recipesUnlocked = Array.from(new Set((state.crafting.recipesUnlocked ?? []).filter(Boolean)));
  state.history = trimHistory(Array.isArray(state.history) ? state.history : [], settings.maxHistoryEntries);
  state.magic.knownSpells = Array.from(new Set((state.magic.knownSpells ?? []).filter(id => SPELLS.some(spell => spell.id === id))));
  if (state.magic.activeSpell && !state.magic.knownSpells.includes(state.magic.activeSpell.spellId)) {
    state.magic.activeSpell = undefined;
  }
  if (state.magic.activeSpell?.remainingActions != null) {
    state.magic.activeSpell.remainingActions = clampNumber(state.magic.activeSpell.remainingActions, 0, 0, 999);
  }
  const slotMax = Math.min(settings.spellSlotMaxCap, getSpellSlotMaxForLevel(state.profile.level, settings.spellSlotMaxCap) + getFeatSpellSlotBonusFromIds(state.profile.featsChosen));
  state.magic.spellSlotsMax = clampNumber(state.magic.spellSlotsMax, slotMax, 0, settings.spellSlotMaxCap);
  state.magic.spellSlotsMax = Math.max(slotMax, state.magic.spellSlotsMax);
  state.magic.spellSlots = clampNumber(state.magic.spellSlots, state.magic.spellSlotsMax, 0, state.magic.spellSlotsMax);
  Object.values(state.taskData ?? {}).forEach(task => {
    task.difficulty = clampNumber(task.difficulty, 1, 1, 3);
    task.rewardGold = clampNumber(task.rewardGold, 0, 0, 100000);
    task.rewardXp = clampNumber(task.rewardXp, 0, 0, 100000);
    task.rewardShards = clampNumber(task.rewardShards, 0, 0, 100000);
    task.parsedRewardGold = clampNumber(task.parsedRewardGold ?? task.rewardGold, task.rewardGold, 0, 100000);
    task.parsedRewardXp = clampNumber(task.parsedRewardXp ?? task.rewardXp, task.rewardXp, 0, 100000);
    task.parsedRewardShards = clampNumber(task.parsedRewardShards ?? task.rewardShards, task.rewardShards, 0, 100000);
  });
  return state;
}
