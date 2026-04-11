import { Notice, TFile } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { processGameEvent } from './rulesEngine';

type RewardKey = 'gp' | 'xp' | 'shards';

interface ParsedTaskLine {
  id: string;
  legacyId: string;
  signature: string;
  occurrenceIndex: number;
  isComplete: boolean;
  rawText: string;
  cleanText: string;
  difficulty: number;
  rewardGold: number;
  rewardXp: number;
  rewardShards: number;
  line: number;
  indent: number;
  status: string;
}

const TASK_LINE_REGEX = /^(\s*)([-+*]|\d+\.)\s+\[([^\]])\]\s+(.*)$/;
const REWARD_TAG_REGEX = /\[(gp|gold|xp|shards|shard)\s*:\s*([+-]?\d+)\]/gi;
const DIFFICULTY_TAG_REGEX = /\[(d|diff|difficulty)\s*:\s*(\d+)\]/gi;
const ANY_BRACKET_TAG_REGEX = /\[([^\]]+)\]/g;
const TASKS_PLUGIN_DATE_REGEXES = [
  /\s*✅\s*\d{4}-\d{2}-\d{2}/g,
  /\s*➕\s*\d{4}-\d{2}-\d{2}/g,
  /\s*📅\s*\d{4}-\d{2}-\d{2}/g,
  /\s*⏳\s*\d{4}-\d{2}-\d{2}/g,
  /\s*🛫\s*\d{4}-\d{2}-\d{2}/g,
  /\s*⛔\s*\d{4}-\d{2}-\d{2}/g,
  /\s*🗓️\s*\d{4}-\d{2}-\d{2}/g,
  /\s*🗓\s*\d{4}-\d{2}-\d{2}/g
];
const TASKS_PLUGIN_RECURRENCE_REGEXES = [
  /\s*🔁\s+.+?(?=(\s+[✅➕📅⏳🛫⛔🆔]|\s+\[[^\]]+\]|\s+\^[\w-]+|$))/g,
  /\s*🆔\s+[A-Za-z0-9_-]+/g
];
const TASKS_PLUGIN_PRIORITY_REGEXES = [
  /\s*[🔺⏫🔼🔽⏬]/g,
  /\s*‼️/g,
  /\s*‼/g
];
const DATAVIEW_INLINE_FIELD_REGEX = /\s*\[[A-Za-z0-9_\- ]+::[^\]]+\]/g;
const BLOCK_ID_REGEX = /\s+\^[A-Za-z0-9_-]+$/g;

function buildTaskSignature(cleanText: string, difficulty: number, rewardGold: number, rewardXp: number, rewardShards: number, indent: number): string {
  return [cleanText, `d${difficulty}`, `gp${rewardGold}`, `xp${rewardXp}`, `sh${rewardShards}`, `in${indent}`].join('::');
}


function normaliseTaskText(text: string, plugin: RPGEnginePlugin): string {
  let output = text;
  output = output.replace(REWARD_TAG_REGEX, '');
  output = output.replace(DIFFICULTY_TAG_REGEX, '');

  if (plugin.settings.stripTasksPluginDates) {
    for (const regex of TASKS_PLUGIN_DATE_REGEXES) output = output.replace(regex, '');
  }
  if (plugin.settings.stripTasksPluginRecurrence) {
    for (const regex of TASKS_PLUGIN_RECURRENCE_REGEXES) output = output.replace(regex, '');
  }
  if (plugin.settings.stripTasksPluginPriority) {
    for (const regex of TASKS_PLUGIN_PRIORITY_REGEXES) output = output.replace(regex, '');
  }
  if (plugin.settings.stripDataviewInlineFields) {
    output = output.replace(DATAVIEW_INLINE_FIELD_REGEX, '');
  }
  if (plugin.settings.stripTaskBlockIds) {
    output = output.replace(BLOCK_ID_REGEX, '');
  }

  output = output.replace(/\s+/g, ' ').trim();
  return output || 'Task';
}

function parseRewards(text: string): Record<RewardKey, number> {
  const totals: Record<RewardKey, number> = { gp: 0, xp: 0, shards: 0 };
  for (const match of text.matchAll(REWARD_TAG_REGEX)) {
    const rawKey = (match[1] ?? '').toLowerCase();
    const value = Number(match[2] ?? 0) || 0;
    const key: RewardKey = rawKey === 'gold' ? 'gp' : rawKey === 'shard' ? 'shards' : rawKey as RewardKey;
    totals[key] += value;
  }
  return totals;
}

function parseDifficulty(text: string): number {
  let difficulty = 1;
  for (const match of text.matchAll(DIFFICULTY_TAG_REGEX)) {
    difficulty = Number(match[2] ?? difficulty) || difficulty;
  }
  return Math.max(1, Math.min(3, difficulty));
}

function collectInvalidTags(text: string, plugin: RPGEnginePlugin): string[] {
  const invalid: string[] = [];
  for (const [, content] of text.matchAll(ANY_BRACKET_TAG_REGEX)) {
    const tag = String(content ?? '').trim();
    if (!tag) continue;
    if (/^(gp|gold|xp|shards|shard)\s*:\s*[+-]?\d+$/i.test(tag)) continue;
    if (/^(d|diff|difficulty)\s*:\s*\d+$/i.test(tag)) continue;
    if (plugin.settings.stripDataviewInlineFields && /^[A-Za-z0-9_\- ]+::.+$/i.test(tag)) continue;
    if (/^.{0,32}$/.test(tag) && /^[a-z0-9_-]+(?::[^\]]+)?$/i.test(tag)) {
      invalid.push(tag);
    }
  }
  return invalid;
}

function isCompletedStatus(plugin: RPGEnginePlugin, status: string): boolean {
  const statusChar = String(status ?? '').trim();
  return plugin.settings.completedTaskStatuses.some(done => done.toLowerCase() === statusChar.toLowerCase());
}

function parseTaskLine(plugin: RPGEnginePlugin, file: TFile, lineText: string, lineNumber: number, occurrenceIndex = 0): ParsedTaskLine | null {
  const match = lineText.match(TASK_LINE_REGEX);
  if (!match) return null;

  const indent = Math.floor((match[1] ?? '').replace(/	/g, '    ').length / 2);
  const status = (match[3] ?? ' ').trim();
  const rawText = (match[4] ?? '').trim();
  const cleanText = normaliseTaskText(rawText, plugin);
  const rewards = parseRewards(rawText);
  const difficulty = parseDifficulty(rawText);
  const signature = buildTaskSignature(cleanText, difficulty, rewards.gp, rewards.xp, rewards.shards, indent);
  const id = `${file.path}::L${lineNumber}`;
  const legacyId = `${file.path}::${cleanText}`;

  return {
    id,
    legacyId,
    signature,
    occurrenceIndex,
    isComplete: isCompletedStatus(plugin, status),
    rawText,
    cleanText,
    difficulty,
    rewardGold: rewards.gp,
    rewardXp: rewards.xp,
    rewardShards: rewards.shards,
    line: lineNumber,
    indent,
    status
  };
}


function findMovedTaskMatch(plugin: RPGEnginePlugin, filePath: string, parsed: ParsedTaskLine, consumedIds: Set<string>) {
  const candidates = Object.values(plugin.state.taskData).filter(task => {
    if (consumedIds.has(task.id)) return false;
    if (task.sourcePath !== filePath) return false;
    const taskSignature = task.signature ?? buildTaskSignature(
      task.text,
      task.difficulty,
      task.parsedRewardGold ?? task.rewardGold,
      task.parsedRewardXp ?? task.rewardXp,
      task.parsedRewardShards ?? task.rewardShards,
      0
    );
    return taskSignature === parsed.signature;
  });

  if (candidates.length === 0) return undefined;

  const exactOccurrence = candidates.find(task => (task.occurrenceIndex ?? 0) === parsed.occurrenceIndex);
  if (exactOccurrence) return exactOccurrence;

  return candidates.sort((a, b) => {
    const lineDistanceA = Math.abs((a.line ?? Number.MAX_SAFE_INTEGER) - parsed.line);
    const lineDistanceB = Math.abs((b.line ?? Number.MAX_SAFE_INTEGER) - parsed.line);
    return lineDistanceA - lineDistanceB;
  })[0];
}

export interface TaskSyncResult {
  parsedTaskCount: number;
  appliedCount: number;
  reversedCount: number;
  staleReversedCount: number;
  invalidTags: string[];
  overflowed: boolean;
  hydratedCount: number;
  staleDeletedCount: number;
}

export async function syncTasksFromFile(plugin: RPGEnginePlugin, file: TFile, options?: { quiet?: boolean; hydrateOnly?: boolean }): Promise<TaskSyncResult> {
  if (!plugin.settings.enableTaskParser) return { parsedTaskCount: 0, appliedCount: 0, reversedCount: 0, staleReversedCount: 0, invalidTags: [], overflowed: false, hydratedCount: 0, staleDeletedCount: 0 };

  const content = await plugin.app.vault.cachedRead(file);
  const lines = content.split(/\r?\n/);
  const rawTaskLines = lines.map((lineText, index) => ({ lineText, lineNumber: index + 1 }));
  const signatureCounts = new Map<string, number>();
  const parsedLines: Array<ParsedTaskLine | null> = rawTaskLines.map(({ lineText, lineNumber }) => {
    const preview = parseTaskLine(plugin, file, lineText, lineNumber);
    if (!preview) return null;
    const occurrenceIndex = signatureCounts.get(preview.signature) ?? 0;
    signatureCounts.set(preview.signature, occurrenceIndex + 1);
    return parseTaskLine(plugin, file, lineText, lineNumber, occurrenceIndex);
  });
  const seen = new Set<string>();
  const consumedIds = new Set<string>();
  const invalidTags = new Set<string>();
  let parsedTaskCount = 0;
  let overflowed = false;
  let appliedCount = 0;
  let reversedCount = 0;
  let staleReversedCount = 0;
  let hydratedCount = 0;
  let staleDeletedCount = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const parsed = parsedLines[index];
    if (!parsed) continue;
    parsedTaskCount += 1;
    if (parsedTaskCount > plugin.settings.maxTasksPerFile) {
      overflowed = true;
      break;
    }

    seen.add(parsed.id);
    collectInvalidTags(parsed.rawText, plugin).forEach(tag => invalidTags.add(tag));

    let existing = plugin.state.taskData[parsed.id];
    if (!existing) {
      existing = plugin.state.taskData[parsed.legacyId];
      if (existing && existing.sourcePath === file.path && (existing.line == null || existing.line === parsed.line || existing.text === parsed.cleanText)) {
        delete plugin.state.taskData[existing.id];
        existing.id = parsed.id;
        plugin.state.taskData[parsed.id] = existing;
      }
    }

    if (!existing) {
      const moved = findMovedTaskMatch(plugin, file.path, parsed, consumedIds);
      if (moved) {
        delete plugin.state.taskData[moved.id];
        moved.id = parsed.id;
        moved.line = parsed.line;
        moved.sourcePath = file.path;
        moved.signature = parsed.signature;
        moved.occurrenceIndex = parsed.occurrenceIndex;
        plugin.state.taskData[parsed.id] = moved;
        existing = moved;
      }
    }

    if (!existing) {
      existing = {
        id: parsed.id,
        text: parsed.cleanText,
        difficulty: parsed.difficulty,
        completed: false,
        rewardGold: 0,
        rewardXp: 0,
        rewardShards: 0,
        parsedRewardGold: parsed.rewardGold,
        parsedRewardXp: parsed.rewardXp,
        parsedRewardShards: parsed.rewardShards,
        sourcePath: file.path,
        line: parsed.line,
        signature: parsed.signature,
        occurrenceIndex: parsed.occurrenceIndex,
        applied: false
      };
      plugin.state.taskData[parsed.id] = existing;
    }

    consumedIds.add(existing.id);
    existing.text = parsed.cleanText;
    existing.difficulty = parsed.difficulty;
    existing.parsedRewardGold = parsed.rewardGold;
    existing.parsedRewardXp = parsed.rewardXp;
    existing.parsedRewardShards = parsed.rewardShards;
    existing.sourcePath = file.path;
    existing.line = parsed.line;
    existing.signature = parsed.signature;
    existing.occurrenceIndex = parsed.occurrenceIndex;

    if (options?.hydrateOnly) {
      const didHydrate = existing.applied !== parsed.isComplete || existing.completed !== parsed.isComplete;
      existing.completed = parsed.isComplete;
      existing.applied = parsed.isComplete;
      existing.completedAt = parsed.isComplete ? (existing.completedAt ?? new Date().toISOString()) : undefined;
      if (existing.applied && (existing.rewardGold === 0 && existing.rewardXp === 0 && existing.rewardShards === 0)) {
        existing.rewardGold = parsed.rewardGold;
        existing.rewardXp = parsed.rewardXp;
        existing.rewardShards = parsed.rewardShards;
      }
      if (didHydrate) hydratedCount += 1;
    } else if (parsed.isComplete && !existing.applied) {
      appliedCount += 1;
      await processGameEvent(plugin, {
        type: 'task-completed',
        timestamp: new Date().toISOString(),
        filePath: file.path,
        payload: {
          taskId: parsed.id,
          difficulty: parsed.difficulty,
          rewardGold: parsed.rewardGold,
          rewardXp: parsed.rewardXp,
          rewardShards: parsed.rewardShards,
          text: parsed.cleanText,
          fromParser: true,
          line: parsed.line,
          indent: parsed.indent,
          status: parsed.status
        }
      });
    } else if (!parsed.isComplete && existing.applied) {
      reversedCount += 1;
      await processGameEvent(plugin, {
        type: 'task-uncompleted',
        timestamp: new Date().toISOString(),
        filePath: file.path,
        payload: {
          taskId: parsed.id,
          difficulty: parsed.difficulty,
          rewardGold: parsed.rewardGold,
          rewardXp: parsed.rewardXp,
          rewardShards: parsed.rewardShards,
          text: parsed.cleanText,
          fromParser: true,
          line: parsed.line,
          indent: parsed.indent,
          status: parsed.status
        }
      });
    }
  }

  const staleTasks = Object.values(plugin.state.taskData).filter(task => task.sourcePath === file.path && !seen.has(task.id));
  for (const task of staleTasks) {
    if (options?.hydrateOnly) {
      staleDeletedCount += 1;
      delete plugin.state.taskData[task.id];
      continue;
    }
    if (task.applied) {
      staleReversedCount += 1;
      await processGameEvent(plugin, {
        type: 'task-uncompleted',
        timestamp: new Date().toISOString(),
        filePath: file.path,
        payload: {
          taskId: task.id,
          difficulty: task.difficulty,
          rewardGold: task.rewardGold,
          rewardXp: task.rewardXp,
          rewardShards: task.rewardShards,
          text: task.text,
          fromParser: true,
          line: task.line
        }
      });
    }
    delete plugin.state.taskData[task.id];
  }

  if (overflowed && !options?.quiet) {
    new Notice(`Task parser stopped early in ${file.basename} after ${plugin.settings.maxTasksPerFile} tasks to keep performance sane.`);
  }

  if (invalidTags.size > 0 && !options?.quiet) {
    new Notice(`Task parser ignored invalid tags in ${file.basename}: ${Array.from(invalidTags).slice(0, 4).join(', ')}${invalidTags.size > 4 ? '…' : ''}`);
  }

  return { parsedTaskCount, appliedCount, reversedCount, staleReversedCount, invalidTags: Array.from(invalidTags), overflowed, hydratedCount, staleDeletedCount };
}

export async function syncAllMarkdownTasks(plugin: RPGEnginePlugin, options?: { quiet?: boolean; hydrateOnly?: boolean }) {
  const files = plugin.app.vault.getMarkdownFiles();
  const summary = { parsedTaskCount: 0, appliedCount: 0, reversedCount: 0, staleReversedCount: 0, invalidTags: [] as string[], overflowed: false, hydratedCount: 0, staleDeletedCount: 0 };
  for (const file of files) {
    const result = await syncTasksFromFile(plugin, file, options);
    summary.parsedTaskCount += result.parsedTaskCount;
    summary.appliedCount += result.appliedCount;
    summary.reversedCount += result.reversedCount;
    summary.staleReversedCount += result.staleReversedCount;
    summary.hydratedCount += result.hydratedCount;
    summary.staleDeletedCount += result.staleDeletedCount;
    summary.overflowed = summary.overflowed || result.overflowed;
    summary.invalidTags.push(...result.invalidTags);
  }
  summary.invalidTags = Array.from(new Set(summary.invalidTags));
  return summary;
}
