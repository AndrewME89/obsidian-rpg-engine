import type RPGEnginePlugin from '../main';
import { addHistory } from './history';

export function getTaskShardBonus(plugin: RPGEnginePlugin, difficulty: number): number {
  if (difficulty >= 3) return plugin.settings.shardsPerD3Task;
  if (difficulty >= 2) return plugin.settings.shardsPerD2Task;
  return 0;
}

export function getDailyCheckinShardBonus(plugin: RPGEnginePlugin): number {
  return plugin.settings.shardsPerDailyCheckin;
}

export function getNoteScoreShardBonus(plugin: RPGEnginePlugin, score: number): number {
  if (score >= plugin.settings.noteScoreShardHighThreshold) return 2;
  if (score >= plugin.settings.noteScoreShardThreshold) return 1;
  return 0;
}

export function getShardFlowSummary(plugin: RPGEnginePlugin): string[] {
  const lines = [
    `Daily check-in: +${plugin.settings.shardsPerDailyCheckin}`,
    `D2 tasks: +${plugin.settings.shardsPerD2Task}`,
    `D3 tasks: +${plugin.settings.shardsPerD3Task}`,
    `Strong note scores: +1 at ${plugin.settings.noteScoreShardThreshold}+ / +2 at ${plugin.settings.noteScoreShardHighThreshold}+`,
    '7-day streak milestones: +2',
    `Level-up shards: +${plugin.settings.levelUpShardBase}${plugin.state.profile.featsChosen.includes('shard-sniffer') ? ' (+1 with Shard Sniffer)' : ''}`
  ];
  return lines;
}

export function awardShardMilestone(plugin: RPGEnginePlugin, amount: number, summary: string): number {
  if (amount <= 0) return 0;
  plugin.state.economy.shards += amount;
  addHistory(plugin, 'shard', summary, { shards: amount });
  return amount;
}
