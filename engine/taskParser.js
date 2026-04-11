"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.syncTasksFromFile = syncTasksFromFile;
exports.syncAllMarkdownTasks = syncAllMarkdownTasks;
const obsidian_1 = require("obsidian");
const rulesEngine_1 = require("./rulesEngine");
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
function normaliseTaskText(text, plugin) {
    let output = text;
    output = output.replace(REWARD_TAG_REGEX, '');
    output = output.replace(DIFFICULTY_TAG_REGEX, '');
    if (plugin.settings.stripTasksPluginDates) {
        for (const regex of TASKS_PLUGIN_DATE_REGEXES)
            output = output.replace(regex, '');
    }
    if (plugin.settings.stripTasksPluginRecurrence) {
        for (const regex of TASKS_PLUGIN_RECURRENCE_REGEXES)
            output = output.replace(regex, '');
    }
    if (plugin.settings.stripTasksPluginPriority) {
        for (const regex of TASKS_PLUGIN_PRIORITY_REGEXES)
            output = output.replace(regex, '');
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
function parseRewards(text) {
    const totals = { gp: 0, xp: 0, shards: 0 };
    for (const match of text.matchAll(REWARD_TAG_REGEX)) {
        const rawKey = (match[1] ?? '').toLowerCase();
        const value = Number(match[2] ?? 0) || 0;
        const key = rawKey === 'gold' ? 'gp' : rawKey === 'shard' ? 'shards' : rawKey;
        totals[key] += value;
    }
    return totals;
}
function parseDifficulty(text) {
    let difficulty = 1;
    for (const match of text.matchAll(DIFFICULTY_TAG_REGEX)) {
        difficulty = Number(match[2] ?? difficulty) || difficulty;
    }
    return Math.max(1, Math.min(3, difficulty));
}
function collectInvalidTags(text, plugin) {
    const invalid = [];
    for (const [, content] of text.matchAll(ANY_BRACKET_TAG_REGEX)) {
        const tag = String(content ?? '').trim();
        if (!tag)
            continue;
        if (/^(gp|gold|xp|shards|shard)\s*:\s*[+-]?\d+$/i.test(tag))
            continue;
        if (/^(d|diff|difficulty)\s*:\s*\d+$/i.test(tag))
            continue;
        if (plugin.settings.stripDataviewInlineFields && /^[A-Za-z0-9_\- ]+::.+$/i.test(tag))
            continue;
        if (/^.{0,32}$/.test(tag) && /^[a-z0-9_-]+(?::[^\]]+)?$/i.test(tag)) {
            invalid.push(tag);
        }
    }
    return invalid;
}
function isCompletedStatus(plugin, status) {
    const statusChar = String(status ?? '').trim();
    return plugin.settings.completedTaskStatuses.some(done => done.toLowerCase() === statusChar.toLowerCase());
}
function parseTaskLine(plugin, file, lineText, lineNumber) {
    const match = lineText.match(TASK_LINE_REGEX);
    if (!match)
        return null;
    const indent = Math.floor((match[1] ?? '').replace(/\t/g, '    ').length / 2);
    const status = (match[3] ?? ' ').trim();
    const rawText = (match[4] ?? '').trim();
    const cleanText = normaliseTaskText(rawText, plugin);
    const rewards = parseRewards(rawText);
    const difficulty = parseDifficulty(rawText);
    const id = `${file.path}::L${lineNumber}`;
    const legacyId = `${file.path}::${cleanText}`;
    return {
        id,
        legacyId,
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
function findMovedTaskMatch(plugin, filePath, parsed, consumedIds) {
    return Object.values(plugin.state.taskData).find(task => {
        if (consumedIds.has(task.id))
            return false;
        if (task.sourcePath !== filePath)
            return false;
        if (!task.applied)
            return false;
        return task.text === parsed.cleanText
            && task.difficulty === parsed.difficulty
            && (task.parsedRewardGold ?? task.rewardGold) === parsed.rewardGold
            && (task.parsedRewardXp ?? task.rewardXp) === parsed.rewardXp
            && (task.parsedRewardShards ?? task.rewardShards) === parsed.rewardShards;
    });
}
async function syncTasksFromFile(plugin, file, options) {
    if (!plugin.settings.enableTaskParser)
        return;
    const content = await plugin.app.vault.cachedRead(file);
    const lines = content.split(/\r?\n/);
    const seen = new Set();
    const consumedIds = new Set();
    const invalidTags = new Set();
    let parsedTaskCount = 0;
    let overflowed = false;
    for (let index = 0; index < lines.length; index += 1) {
        const parsed = parseTaskLine(plugin, file, lines[index], index + 1);
        if (!parsed)
            continue;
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
        if (parsed.isComplete && !existing.applied) {
            await (0, rulesEngine_1.processGameEvent)(plugin, {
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
        }
        else if (!parsed.isComplete && existing.applied) {
            await (0, rulesEngine_1.processGameEvent)(plugin, {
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
        if (task.applied) {
            await (0, rulesEngine_1.processGameEvent)(plugin, {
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
        new obsidian_1.Notice(`Task parser stopped early in ${file.basename} after ${plugin.settings.maxTasksPerFile} tasks to keep performance sane.`);
    }
    if (invalidTags.size > 0 && !options?.quiet) {
        new obsidian_1.Notice(`Task parser ignored invalid tags in ${file.basename}: ${Array.from(invalidTags).slice(0, 4).join(', ')}${invalidTags.size > 4 ? '…' : ''}`);
    }
}
async function syncAllMarkdownTasks(plugin, options) {
    const files = plugin.app.vault.getMarkdownFiles();
    for (const file of files) {
        await syncTasksFromFile(plugin, file, options);
    }
}
