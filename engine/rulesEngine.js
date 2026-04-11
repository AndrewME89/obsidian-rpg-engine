"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processGameEvent = processGameEvent;
const obsidian_1 = require("obsidian");
const history_1 = require("./history");
const progression_1 = require("./progression");
const achievements_1 = require("./achievements");
const streaks_1 = require("./streaks");
const scoring_1 = require("./scoring");
const exclusions_1 = require("./exclusions");
const crafting_1 = require("./crafting");
const levelUpModal_1 = require("../ui/levelUpModal");
const perks_1 = require("./perks");
const perkTreeModal_1 = require("../ui/perkTreeModal");
const spells_1 = require("./spells");
const shards_1 = require("./shards");
const balance_1 = require("./balance");
const feats_1 = require("./feats");
const equipment_1 = require("./equipment");
async function processGameEvent(plugin, event) {
    if (await (0, exclusions_1.isExcluded)(plugin, event.filePath))
        return;
    (0, spells_1.expireActiveSpellIfNeeded)(plugin, true);
    switch (event.type) {
        case 'note-created': {
            const perkXp = (0, perks_1.getPerkRewardBonus)(plugin, 'xp', 'note-created');
            const featXp = (0, feats_1.getFeatRewardBonus)(plugin, 'xp', 'note-created');
            const gearBonuses = (0, equipment_1.applyEquipmentRewardModifiers)(plugin, { xp: plugin.settings.xpPerNoteCreate + perkXp + featXp, gold: 3 }, { source: 'note-created' });
            const bonuses = (0, spells_1.applySpellRewardBonuses)(plugin, gearBonuses, { source: 'note-created' });
            const xp = (0, progression_1.applyXp)(plugin, bonuses.xp ?? plugin.settings.xpPerNoteCreate);
            const gold = (0, balance_1.scaleGoldReward)(plugin, bonuses.gold ?? 3);
            plugin.state.economy.gold += gold;
            plugin.state.stats.creativity += 1;
            plugin.state.counters.notesCreated += 1;
            (0, history_1.addHistory)(plugin, event.type, 'Created a Note', { xp, gold, creativity: 1 });
            const ingredientDelta = (0, crafting_1.awardIngredientsForEvent)(plugin, { source: 'note-created' });
            (0, history_1.addHistory)(plugin, 'ingredient-drop', 'Gathered crafting ingredients from note creation', ingredientDelta);
            break;
        }
        case 'note-modified': {
            const perkXp = (0, perks_1.getPerkRewardBonus)(plugin, 'xp', 'note-modified');
            const featXp = (0, feats_1.getFeatRewardBonus)(plugin, 'xp', 'note-modified');
            const gearBonuses = (0, equipment_1.applyEquipmentRewardModifiers)(plugin, { xp: plugin.settings.xpPerNoteModify + perkXp + featXp }, { source: 'note-modified' });
            const bonuses = (0, spells_1.applySpellRewardBonuses)(plugin, gearBonuses, { source: 'note-modified' });
            const xp = (0, progression_1.applyXp)(plugin, bonuses.xp ?? plugin.settings.xpPerNoteModify + perkXp + featXp);
            plugin.state.stats.knowledge += 1;
            plugin.state.counters.notesModified += 1;
            (0, history_1.addHistory)(plugin, event.type, 'Modified a Note', { xp, knowledge: 1 });
            const ingredientDelta = (0, crafting_1.awardIngredientsForEvent)(plugin, { source: 'note-modified' });
            (0, history_1.addHistory)(plugin, 'ingredient-drop', 'Gathered crafting ingredients from note edits', ingredientDelta);
            break;
        }
        case 'daily-checkin': {
            const baseShards = (0, shards_1.getDailyCheckinShardBonus)(plugin);
            const restoredSlots = (0, spells_1.restoreSpellSlots)(plugin, plugin.settings.spellSlotsRestoredPerDailyCheckin + (0, equipment_1.getEquipmentSpellSlotRestoreBonus)(plugin, 'daily-checkin'));
            const perkXp = (0, perks_1.getPerkRewardBonus)(plugin, 'xp', 'daily-checkin');
            const featXp = (0, feats_1.getFeatRewardBonus)(plugin, 'xp', 'daily-checkin');
            const featGold = (0, feats_1.getFeatRewardBonus)(plugin, 'gold', 'daily-checkin');
            const gearBonuses = (0, equipment_1.applyEquipmentRewardModifiers)(plugin, { xp: 8 + perkXp + featXp, gold: 5 + featGold, shards: baseShards }, { source: 'daily-checkin' });
            const bonuses = (0, spells_1.applySpellRewardBonuses)(plugin, gearBonuses, { source: 'daily-checkin' });
            const xp = (0, progression_1.applyXp)(plugin, bonuses.xp ?? 8);
            const gold = (0, balance_1.scaleGoldReward)(plugin, bonuses.gold ?? 5);
            const shards = (0, balance_1.scaleShardReward)(plugin, bonuses.shards ?? baseShards);
            plugin.state.economy.gold += gold;
            plugin.state.economy.shards += shards;
            plugin.state.counters.dailyCheckIns += 1;
            (0, history_1.addHistory)(plugin, event.type, 'Recorded a Daily Check-In', { xp, gold, shards, ...(restoredSlots > 0 ? { spellSlots: restoredSlots } : {}) });
            const ingredientDelta = (0, crafting_1.awardIngredientsForEvent)(plugin, { source: 'daily-checkin' });
            if (Object.keys(ingredientDelta).length > 0)
                (0, history_1.addHistory)(plugin, 'ingredient-drop', 'Gathered crafting ingredients from resting', ingredientDelta);
            break;
        }
        case 'task-completed': {
            const difficulty = Number(event.payload?.difficulty ?? 1);
            const taskId = String(event.payload?.taskId ?? crypto.randomUUID());
            const explicitGold = Number(event.payload?.rewardGold ?? difficulty * plugin.settings.goldPerTaskUnit);
            const explicitXp = Number(event.payload?.rewardXp ?? difficulty * plugin.settings.xpPerTaskUnit);
            const explicitShards = Number(event.payload?.rewardShards ?? 0);
            const automaticShards = (0, shards_1.getTaskShardBonus)(plugin, difficulty);
            const taskText = String(event.payload?.text ?? `Task Difficulty ${difficulty}`);
            const bonusGold = (0, feats_1.getFeatRewardBonus)(plugin, 'gold', 'task');
            const extraDiscipline = (0, feats_1.getFeatDisciplineTaskBonus)(plugin);
            const perkGold = (0, perks_1.getPerkRewardBonus)(plugin, 'gold', 'task', difficulty);
            const perkShards = (0, perks_1.getPerkRewardBonus)(plugin, 'shards', 'task', difficulty);
            const baseGold = explicitGold + bonusGold + perkGold;
            const baseShards = explicitShards + automaticShards + perkShards;
            const gearBonuses = (0, equipment_1.applyEquipmentRewardModifiers)(plugin, { xp: explicitXp, gold: baseGold, shards: baseShards }, { source: 'task', difficulty });
            const bonuses = (0, spells_1.applySpellRewardBonuses)(plugin, gearBonuses, { source: 'task', difficulty });
            const xp = (0, progression_1.applyXp)(plugin, bonuses.xp ?? explicitXp);
            const gold = (0, balance_1.scaleGoldReward)(plugin, bonuses.gold ?? baseGold);
            const shards = (0, balance_1.scaleShardReward)(plugin, bonuses.shards ?? baseShards);
            plugin.state.economy.gold += gold;
            plugin.state.economy.shards += shards;
            plugin.state.stats.discipline += difficulty + extraDiscipline;
            plugin.state.counters.tasksCompleted += 1;
            const record = plugin.state.taskData[taskId] ?? {
                id: taskId,
                text: taskText,
                difficulty,
                completed: false,
                rewardGold: 0,
                rewardXp: 0,
                rewardShards: 0,
                parsedRewardGold: explicitGold,
                parsedRewardXp: explicitXp,
                parsedRewardShards: explicitShards,
                applied: false
            };
            record.completed = true;
            record.applied = true;
            record.completedAt = new Date().toISOString();
            record.text = taskText;
            record.difficulty = difficulty;
            record.rewardGold = gold;
            record.rewardXp = xp;
            record.rewardShards = shards;
            record.parsedRewardGold = explicitGold;
            record.parsedRewardXp = explicitXp;
            record.parsedRewardShards = explicitShards;
            plugin.state.taskData[taskId] = record;
            (0, history_1.addHistory)(plugin, event.type, `Completed Task: ${taskText}`, { xp, gold, shards, discipline: difficulty + extraDiscipline });
            const ingredientDelta = (0, crafting_1.awardIngredientsForEvent)(plugin, { source: 'task', difficulty });
            (0, history_1.addHistory)(plugin, 'ingredient-drop', `Gathered crafting ingredients from a D${difficulty} task`, ingredientDelta);
            if (difficulty >= 3) {
                const drop = (0, equipment_1.tryAwardD3Loot)(plugin);
                if (drop)
                    new obsidian_1.Notice(`Loot drop: ${drop.name} (${drop.rarity ?? 'common'}).`);
            }
            break;
        }
        case 'task-uncompleted': {
            const taskId = String(event.payload?.taskId ?? 'task');
            const task = plugin.state.taskData[taskId];
            if (task?.applied) {
                const gold = Math.max(0, task.rewardGold ?? 0);
                const shards = Math.max(0, task.rewardShards ?? 0);
                const xp = Math.max(0, task.rewardXp ?? 0);
                const disciplineLoss = Math.max(0, Number(task.difficulty ?? event.payload?.difficulty ?? 1)) + (0, feats_1.getFeatDisciplineTaskBonus)(plugin);
                plugin.state.economy.gold = Math.max(0, plugin.state.economy.gold - gold);
                plugin.state.economy.shards = Math.max(0, plugin.state.economy.shards - shards);
                (0, progression_1.removeXp)(plugin, xp);
                plugin.state.stats.discipline = Math.max(1, plugin.state.stats.discipline - disciplineLoss);
                plugin.state.counters.tasksCompleted = Math.max(0, plugin.state.counters.tasksCompleted - 1);
                task.applied = false;
                task.completed = false;
                task.completedAt = undefined;
                (0, history_1.addHistory)(plugin, event.type, `Reversed Task Rewards: ${task.text}`, { gold: -gold, shards: -shards, xp: -xp, discipline: -disciplineLoss });
            }
            break;
        }
        case 'note-scored': {
            if (event.filePath) {
                const file = plugin.app.vault.getFileByPath(event.filePath);
                if (file) {
                    const score = await (0, scoring_1.calculateAndStoreNoteScore)(plugin, file);
                    const baseShards = (0, shards_1.getNoteScoreShardBonus)(plugin, score.totalScore);
                    const perkShards = (0, perks_1.getPerkRewardBonus)(plugin, 'shards', 'note-score');
                    const featXp = (0, feats_1.getFeatRewardBonus)(plugin, 'xp', 'note-score');
                    const gearBonuses = (0, equipment_1.applyEquipmentRewardModifiers)(plugin, { xp: Math.max(1, Math.floor(score.totalScore / 10)) + featXp, shards: baseShards + perkShards }, { source: 'note-score' });
                    const bonuses = (0, spells_1.applySpellRewardBonuses)(plugin, gearBonuses, { source: 'note-score' });
                    const xp = (0, progression_1.applyXp)(plugin, bonuses.xp ?? Math.max(1, Math.floor(score.totalScore / 10)));
                    const shards = (0, balance_1.scaleShardReward)(plugin, bonuses.shards ?? baseShards);
                    plugin.state.economy.shards += shards;
                    (0, history_1.addHistory)(plugin, event.type, `Scored ${file.basename}`, { xp, shards, score: score.totalScore });
                    const ingredientDelta = (0, crafting_1.awardIngredientsForEvent)(plugin, { source: 'note-score', score: score.totalScore });
                    if (Object.keys(ingredientDelta).length > 0)
                        (0, history_1.addHistory)(plugin, 'ingredient-drop', `Gathered crafting ingredients from scoring ${file.basename}`, ingredientDelta);
                }
            }
            break;
        }
    }
    (0, streaks_1.updateStreaks)(plugin);
    (0, spells_1.syncSpellSlotsToLevel)(plugin);
    const levels = (0, progression_1.checkLevelUp)(plugin);
    if (levels > 0) {
        (0, history_1.addHistory)(plugin, 'level-up', `Levelled Up ${levels} time(s)`, { level: levels, shards: levels * (plugin.settings.levelUpShardBase + (0, feats_1.getFeatLevelUpShardBonus)(plugin)), spellSlots: plugin.state.magic.spellSlotsMax });
        (0, levelUpModal_1.showLevelUpModal)(plugin, levels);
        if (plugin.state.profile.featPoints > 0) {
            (0, levelUpModal_1.showFeatChoiceModal)(plugin);
        }
        if (plugin.state.profile.perkPoints > 0) {
            (0, perkTreeModal_1.showPerkTreeModal)(plugin);
        }
        new obsidian_1.Notice(`Level up! You are now level ${plugin.state.profile.level}.`, 7000);
    }
    (0, achievements_1.checkAchievements)(plugin);
    plugin.refreshAllViews();
    await plugin.savePluginData();
}
