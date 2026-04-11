import type RPGEnginePlugin from '../main';
import type { StatKey } from '../types';
import { addHistory } from './history';
import { getEffectiveStatValue } from './equipment';

export type PerkCategoryId = 'mind' | 'momentum' | 'arcana';
export type PerkSource = 'note-created' | 'note-modified' | 'task' | 'daily-checkin' | 'note-score' | 'crafting';
export type PerkEffectType = 'reward-flat' | 'spell-scroll-threshold-percent' | 'spell-duration-percent' | 'spell-actions-flat';

export interface PerkCategoryDefinition {
  id: PerkCategoryId;
  name: string;
  description: string;
}

export interface PerkUnlockRequirement {
  level: number;
  statKey?: StatKey;
  statMin?: number;
  counterKey?: keyof RPGEnginePlugin['state']['counters'];
  counterMin?: number;
}

export interface PerkEffectDefinition {
  type: PerkEffectType;
  currency?: 'xp' | 'gold' | 'shards';
  amount?: number;
  source?: PerkSource;
  difficultyAtLeast?: number;
  percent?: number;
}

export interface PerkDefinition {
  id: string;
  name: string;
  category: PerkCategoryId;
  tier: number;
  description: string;
  costPoints: number;
  costShards?: number;
  parentId?: string;
  unlock: PerkUnlockRequirement;
  effects: PerkEffectDefinition[];
}

export const PERK_CATEGORIES: PerkCategoryDefinition[] = [
  { id: 'mind', name: 'Mind', description: 'Knowledge, revision, and scoring throughput.' },
  { id: 'momentum', name: 'Momentum', description: 'Task rewards, discipline, and forward motion.' },
  { id: 'arcana', name: 'Arcana', description: 'Spellcasting efficiency and magical sustain.' }
];

export const PERKS: PerkDefinition[] = [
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

export function getPerkDefinitions() {
  return PERKS;
}

export function getPerkById(perkId: string): PerkDefinition | undefined {
  return PERKS.find(perk => perk.id === perkId);
}

export function hasPerk(plugin: RPGEnginePlugin, perkId: string): boolean {
  return plugin.state.profile.perksUnlocked.includes(perkId);
}

export function getPerkCategories() {
  return PERK_CATEGORIES;
}

export function getPerkRewardBonus(plugin: RPGEnginePlugin, currency: 'xp' | 'gold' | 'shards', source: PerkSource, difficulty?: number): number {
  let total = 0;
  for (const perkId of plugin.state.profile.perksUnlocked) {
    const perk = getPerkById(perkId);
    if (!perk) continue;
    for (const effect of perk.effects) {
      if (effect.type !== 'reward-flat' || effect.currency !== currency || effect.source !== source) continue;
      if ((effect.difficultyAtLeast ?? 0) > (difficulty ?? 0)) continue;
      total += effect.amount ?? 0;
    }
  }
  return total;
}

export function getSpellScrollThreshold(plugin: RPGEnginePlugin, baseThreshold: number): number {
  let multiplier = 1;
  for (const perkId of plugin.state.profile.perksUnlocked) {
    const perk = getPerkById(perkId);
    if (!perk) continue;
    for (const effect of perk.effects) {
      if (effect.type !== 'spell-scroll-threshold-percent') continue;
      multiplier += (effect.percent ?? 0) / 100;
    }
  }
  return Math.max(50, Math.round(baseThreshold * multiplier));
}

export function applySpellDurationPerks(plugin: RPGEnginePlugin, durationMinutes?: number, durationActions?: number): { durationMinutes?: number; durationActions?: number } {
  let nextMinutes = durationMinutes;
  let nextActions = durationActions;
  for (const perkId of plugin.state.profile.perksUnlocked) {
    const perk = getPerkById(perkId);
    if (!perk) continue;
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

export function getPerkUnlockReasons(plugin: RPGEnginePlugin, perk: PerkDefinition): string[] {
  const reasons: string[] = [];
  if (hasPerk(plugin, perk.id)) reasons.push('Already unlocked');
  if (plugin.state.profile.perkPoints < perk.costPoints) reasons.push(`Requires ${perk.costPoints} perk point${perk.costPoints === 1 ? '' : 's'}`);
  const shardCost = perk.costShards ?? 0;
  if (plugin.state.economy.shards < shardCost) reasons.push(`Requires ${shardCost} Shards`);
  if (plugin.state.profile.level < perk.unlock.level) reasons.push(`Requires level ${perk.unlock.level}`);
  if (perk.parentId && !hasPerk(plugin, perk.parentId)) {
    reasons.push(`Requires ${getPerkById(perk.parentId)?.name ?? perk.parentId}`);
  }
  if (perk.unlock.statKey && perk.unlock.statMin && getEffectiveStatValue(plugin, perk.unlock.statKey) < perk.unlock.statMin) {
    reasons.push(`Requires ${perk.unlock.statKey} ${perk.unlock.statMin}`);
  }
  if (perk.unlock.counterKey && perk.unlock.counterMin) {
    const current = plugin.state.counters[perk.unlock.counterKey] as number;
    if (current < perk.unlock.counterMin) reasons.push(`Requires ${perk.unlock.counterMin} ${perk.unlock.counterKey}`);
  }
  return reasons;
}

export function canUnlockPerk(plugin: RPGEnginePlugin, perkId: string): { ok: boolean; reasons: string[] } {
  const perk = getPerkById(perkId);
  if (!perk) return { ok: false, reasons: ['Perk not found'] };
  const reasons = getPerkUnlockReasons(plugin, perk);
  return { ok: reasons.length === 0, reasons };
}

export function unlockPerk(plugin: RPGEnginePlugin, perkId: string): { ok: boolean; message: string } {
  const perk = getPerkById(perkId);
  if (!perk) return { ok: false, message: 'Perk not found.' };
  const check = canUnlockPerk(plugin, perkId);
  if (!check.ok) return { ok: false, message: check.reasons.join(' · ') };

  plugin.state.profile.perkPoints -= perk.costPoints;
  const shardCost = perk.costShards ?? 0;
  plugin.state.economy.shards -= shardCost;
  plugin.state.profile.perksUnlocked.push(perk.id);
  addHistory(plugin, 'perk', `Unlocked perk: ${perk.name}`, { perkPoints: -perk.costPoints, shards: -shardCost });
  return { ok: true, message: `Unlocked ${perk.name}.` };
}
