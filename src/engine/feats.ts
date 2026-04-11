import type RPGEnginePlugin from "../main";
import type { FeatCategory, FeatDefinition, RewardSource, StatKey } from "../types";
import { FEATS } from "./definitions";

const FEAT_CATEGORY_LABELS: Record<FeatCategory, string> = {
  mind: 'Mind',
  momentum: 'Momentum',
  arcana: 'Arcana',
  craft: 'Craft'
};

export function getFeatById(featId: string): FeatDefinition | undefined {
  return FEATS.find(feat => feat.id === featId);
}

export function hasFeat(plugin: RPGEnginePlugin, featId: string): boolean {
  return plugin.state.profile.featsChosen.includes(featId);
}

export function getFeatCategoryLabel(category: FeatCategory): string {
  return FEAT_CATEGORY_LABELS[category] ?? category;
}

export function shouldAwardFeatPointAtLevel(level: number): boolean {
  if (level <= 20) return level % 5 === 0;
  return level % 4 === 0;
}

export function getFeatRewardBonus(plugin: RPGEnginePlugin, currency: 'xp' | 'gold' | 'shards', source: RewardSource): number {
  let total = 0;
  for (const featId of plugin.state.profile.featsChosen) {
    const feat = getFeatById(featId);
    if (!feat) continue;
    for (const effect of feat.effects) {
      if (effect.type !== 'reward-flat' || effect.currency !== currency || effect.source !== source) continue;
      total += effect.amount ?? 0;
    }
  }
  return total;
}

export function getFeatDisciplineTaskBonus(plugin: RPGEnginePlugin): number {
  let total = 0;
  for (const featId of plugin.state.profile.featsChosen) {
    const feat = getFeatById(featId);
    if (!feat) continue;
    for (const effect of feat.effects) {
      if (effect.type === 'discipline-task-flat') total += effect.amount ?? 0;
    }
  }
  return total;
}

export function getFeatLevelUpShardBonus(plugin: RPGEnginePlugin): number {
  let total = 0;
  for (const featId of plugin.state.profile.featsChosen) {
    const feat = getFeatById(featId);
    if (!feat) continue;
    for (const effect of feat.effects) {
      if (effect.type === 'levelup-shard-flat') total += effect.amount ?? 0;
    }
  }
  return total;
}

export function getFeatSpellScrollThreshold(baseThreshold: number, featIds: string[]): number {
  let multiplier = 1;
  for (const featId of featIds) {
    const feat = getFeatById(featId);
    if (!feat) continue;
    for (const effect of feat.effects) {
      if (effect.type === 'spell-scroll-threshold-percent') multiplier += (effect.percent ?? 0) / 100;
    }
  }
  return Math.max(50, Math.round(baseThreshold * multiplier));
}

export function getFeatSpellSlotBonusFromIds(featIds: string[]): number {
  let total = 0;
  for (const featId of featIds) {
    const feat = getFeatById(featId);
    if (!feat) continue;
    for (const effect of feat.effects) {
      if (effect.type === 'spell-slot-max-flat') total += effect.amount ?? 0;
    }
  }
  return total;
}

export function getFeatStatBonus(plugin: RPGEnginePlugin, statKey: StatKey): number {
  let total = 0;
  for (const featId of plugin.state.profile.featsChosen) {
    const feat = getFeatById(featId);
    if (!feat) continue;
    for (const effect of feat.effects) {
      if (effect.type === 'stat-flat' && effect.statKey === statKey) total += effect.amount ?? 0;
    }
  }
  return total;
}

export function getFeatUnlockReasons(plugin: RPGEnginePlugin, feat: FeatDefinition): string[] {
  const reasons: string[] = [];
  if (hasFeat(plugin, feat.id)) reasons.push('Already chosen');
  if (plugin.state.profile.featPoints < 1) reasons.push('Requires 1 feat point');
  if (plugin.state.profile.level < feat.minLevel) reasons.push(`Requires level ${feat.minLevel}`);
  for (const achievementId of feat.requiredAchievementIds ?? []) {
    const achievement = plugin.state.achievements.find(entry => entry.id === achievementId);
    if (!achievement?.unlocked) reasons.push(`Requires ${achievement?.name ?? achievementId}`);
  }
  return reasons;
}

export function canChooseFeat(plugin: RPGEnginePlugin, featId: string): { ok: boolean; reasons: string[] } {
  const feat = getFeatById(featId);
  if (!feat) return { ok: false, reasons: ['Feat not found'] };
  const reasons = getFeatUnlockReasons(plugin, feat);
  return { ok: reasons.length === 0, reasons };
}

export function getAvailableFeatsGrouped(plugin: RPGEnginePlugin) {
  const groups: Record<FeatCategory, FeatDefinition[]> = { mind: [], momentum: [], arcana: [], craft: [] };
  for (const feat of FEATS) groups[feat.category].push(feat);
  return groups;
}
