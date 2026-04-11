import type RPGEnginePlugin from '../main';
import { addHistory } from './history';
import { getSpellScrollThreshold } from './perks';
import { getFeatLevelUpShardBonus, getFeatSpellScrollThreshold, shouldAwardFeatPointAtLevel } from './feats';
import { syncSpellSlotsToLevel } from './spells';

export function xpToNextLevel(level: number): number {
  return 100 + (level - 1) * 50;
}

export function applyXp(plugin: RPGEnginePlugin, baseXp: number): number {
  const boosted = Math.round(baseXp * plugin.settings.globalXpMultiplier * (1 + plugin.state.progression.activeXpBoostPercent / 100));
  plugin.state.profile.xp += boosted;
  plugin.state.progression.lastRewardAt = new Date().toISOString();
  plugin.state.progression.sessionXp += boosted;
  maybeAwardSessionSpellScroll(plugin);
  return boosted;
}

export function maybeAwardSessionSpellScroll(plugin: RPGEnginePlugin): number {
  const adjustedThreshold = getFeatSpellScrollThreshold(getSpellScrollThreshold(plugin, plugin.settings.spellScrollXpThreshold), plugin.state.profile.featsChosen);
  const totalEarned = Math.floor(plugin.state.progression.sessionXp / adjustedThreshold);
  const delta = totalEarned - plugin.state.progression.sessionScrollsEarned;
  if (delta > 0) {
    plugin.state.progression.sessionScrollsEarned = totalEarned;
    plugin.state.economy.spellScrolls += delta;
    addHistory(plugin, 'spell-scroll', `Earned ${delta} Spell Scroll${delta === 1 ? '' : 's'} from Session XP`, { spellScrolls: delta });
  }
  return Math.max(0, delta);
}

function reconcileSessionSpellScrolls(plugin: RPGEnginePlugin): number {
  const adjustedThreshold = getFeatSpellScrollThreshold(getSpellScrollThreshold(plugin, plugin.settings.spellScrollXpThreshold), plugin.state.profile.featsChosen);
  const totalEarned = Math.floor(plugin.state.progression.sessionXp / adjustedThreshold);
  const delta = totalEarned - plugin.state.progression.sessionScrollsEarned;
  if (delta === 0) return 0;

  plugin.state.progression.sessionScrollsEarned = totalEarned;
  if (delta > 0) {
    plugin.state.economy.spellScrolls += delta;
    addHistory(plugin, 'spell-scroll', `Earned ${delta} Spell Scroll${delta === 1 ? '' : 's'} from Session XP`, { spellScrolls: delta });
    return delta;
  }

  const removed = Math.min(plugin.state.economy.spellScrolls, Math.abs(delta));
  if (removed > 0) {
    plugin.state.economy.spellScrolls -= removed;
    addHistory(plugin, 'spell-scroll', `Lost ${removed} Session Spell Scroll${removed === 1 ? '' : 's'}`, { spellScrolls: -removed });
  }
  return -removed;
}

export function resetSessionProgress(plugin: RPGEnginePlugin) {
  plugin.state.progression.sessionXp = 0;
  plugin.state.progression.sessionScrollsEarned = 0;
}

export function removeXp(plugin: RPGEnginePlugin, amount: number): number {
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

    if (plugin.state.profile.level <= 1) break;
    plugin.state.profile.level -= 1;
    plugin.state.profile.xpToNext = xpToNextLevel(plugin.state.profile.level);
    plugin.state.profile.xp = plugin.state.profile.xpToNext;
  }

  plugin.state.profile.xpToNext = xpToNextLevel(plugin.state.profile.level);
  reconcileSessionSpellScrolls(plugin);
  syncSpellSlotsToLevel(plugin);
  return removed;
}

export function checkLevelUp(plugin: RPGEnginePlugin): number {
  let levelsGained = 0;
  while (plugin.state.profile.xp >= plugin.state.profile.xpToNext) {
    plugin.state.profile.xp -= plugin.state.profile.xpToNext;
    plugin.state.profile.level += 1;
    plugin.state.profile.xpToNext = xpToNextLevel(plugin.state.profile.level);
    plugin.state.economy.shards += plugin.settings.levelUpShardBase + getFeatLevelUpShardBonus(plugin);
    levelsGained += 1;
    if (shouldAwardFeatPointAtLevel(plugin.state.profile.level)) {
      plugin.state.profile.featPoints += 1;
    }
    if (plugin.state.profile.level % 3 === 0) {
      plugin.state.profile.perkPoints += 1;
    }
  }
  if (levelsGained > 0) {
    syncSpellSlotsToLevel(plugin, { refill: true });
  } else {
    syncSpellSlotsToLevel(plugin);
  }
  return levelsGained;
}
