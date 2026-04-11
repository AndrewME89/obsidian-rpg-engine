import type RPGEnginePlugin from "../main";

export function clampNumber(value: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
}

export function scaleGoldReward(plugin: RPGEnginePlugin, amount: number): number {
  return Math.max(0, Math.round(amount * plugin.settings.globalGoldMultiplier));
}

export function scaleShardReward(plugin: RPGEnginePlugin, amount: number): number {
  return Math.max(0, Math.round(amount * plugin.settings.globalShardMultiplier));
}

export function trimHistory<T>(items: T[], max: number): T[] {
  return items.slice(0, Math.max(10, max));
}
