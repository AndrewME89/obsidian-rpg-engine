import { Notice } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { GameEvent } from '../types';
import { addHistory } from './history';
import { checkLevelUp, applyXp, removeXp } from './progression';
import { checkAchievements } from './achievements';
import { updateStreaks } from './streaks';
import { calculateAndStoreNoteScore } from './scoring';
import { isExcluded } from './exclusions';
import { awardIngredientsForEvent } from './crafting';
import { showFeatChoiceModal, showLevelUpModal } from '../ui/levelUpModal';
import { getPerkRewardBonus } from './perks';
import { showPerkTreeModal } from '../ui/perkTreeModal';
import { applySpellRewardBonuses, expireActiveSpellIfNeeded, restoreSpellSlots, syncSpellSlotsToLevel } from './spells';
import { getDailyCheckinShardBonus, getNoteScoreShardBonus, getTaskShardBonus } from './shards';
import { scaleGoldReward, scaleShardReward } from './balance';
import { getFeatDisciplineTaskBonus, getFeatLevelUpShardBonus, getFeatRewardBonus } from './feats';
import { applyEquipmentRewardModifiers, getEquipmentSpellSlotRestoreBonus, tryAwardD3Loot } from './equipment';

export async function processGameEvent(plugin: RPGEnginePlugin, event: GameEvent) {
  if (await isExcluded(plugin, event.filePath)) return;
  expireActiveSpellIfNeeded(plugin, true);

  switch (event.type) {
    case 'note-created': {
      const perkXp = getPerkRewardBonus(plugin, 'xp', 'note-created');
      const featXp = getFeatRewardBonus(plugin, 'xp', 'note-created');
      const gearBonuses = applyEquipmentRewardModifiers(plugin, { xp: plugin.settings.xpPerNoteCreate + perkXp + featXp, gold: 3 }, { source: 'note-created' });
      const bonuses = applySpellRewardBonuses(plugin, gearBonuses, { source: 'note-created' });
      const xp = applyXp(plugin, bonuses.xp ?? plugin.settings.xpPerNoteCreate);
      const gold = scaleGoldReward(plugin, bonuses.gold ?? 3);
      plugin.state.economy.gold += gold;
      plugin.state.stats.creativity += 1;
      plugin.state.counters.notesCreated += 1;
      addHistory(plugin, event.type, 'Created a Note', { xp, gold, creativity: 1 });
      const ingredientDelta = awardIngredientsForEvent(plugin, { source: 'note-created' });
      addHistory(plugin, 'ingredient-drop', 'Gathered crafting ingredients from note creation', ingredientDelta);
      break;
    }
    case 'note-modified': {
      const perkXp = getPerkRewardBonus(plugin, 'xp', 'note-modified');
      const featXp = getFeatRewardBonus(plugin, 'xp', 'note-modified');
      const gearBonuses = applyEquipmentRewardModifiers(plugin, { xp: plugin.settings.xpPerNoteModify + perkXp + featXp }, { source: 'note-modified' });
      const bonuses = applySpellRewardBonuses(plugin, gearBonuses, { source: 'note-modified' });
      const xp = applyXp(plugin, bonuses.xp ?? plugin.settings.xpPerNoteModify + perkXp + featXp);
      plugin.state.stats.knowledge += 1;
      plugin.state.counters.notesModified += 1;
      addHistory(plugin, event.type, 'Modified a Note', { xp, knowledge: 1 });
      const ingredientDelta = awardIngredientsForEvent(plugin, { source: 'note-modified' });
      addHistory(plugin, 'ingredient-drop', 'Gathered crafting ingredients from note edits', ingredientDelta);
      break;
    }
    case 'daily-checkin': {
      const baseShards = getDailyCheckinShardBonus(plugin);
      const { restored: restoredSlots } = syncSpellSlotsToLevel(plugin, { refill: true });
      const perkXp = getPerkRewardBonus(plugin, 'xp', 'daily-checkin');
      const featXp = getFeatRewardBonus(plugin, 'xp', 'daily-checkin');
      const featGold = getFeatRewardBonus(plugin, 'gold', 'daily-checkin');
      const gearBonuses = applyEquipmentRewardModifiers(plugin, { xp: 8 + perkXp + featXp, gold: 5 + featGold, shards: baseShards }, { source: 'daily-checkin' });
      const bonuses = applySpellRewardBonuses(plugin, gearBonuses, { source: 'daily-checkin' });
      const xp = applyXp(plugin, bonuses.xp ?? 8);
      const gold = scaleGoldReward(plugin, bonuses.gold ?? 5);
      const shards = scaleShardReward(plugin, bonuses.shards ?? baseShards);
      plugin.state.economy.gold += gold;
      plugin.state.economy.shards += shards;
      plugin.state.counters.dailyCheckIns += 1;
      addHistory(plugin, 'long-rest', 'Completed a Long Rest', { xp, gold, shards, ...(restoredSlots > 0 ? { spellSlots: restoredSlots } : {}) });
      const ingredientDelta = awardIngredientsForEvent(plugin, { source: 'daily-checkin' });
      if (Object.keys(ingredientDelta).length > 0) addHistory(plugin, 'ingredient-drop', 'Gathered crafting ingredients from resting', ingredientDelta);
      break;
    }
    case 'task-completed': {
      const difficulty = Number(event.payload?.difficulty ?? 1);
      const taskId = String(event.payload?.taskId ?? crypto.randomUUID());
      const explicitGold = Number(event.payload?.rewardGold ?? difficulty * plugin.settings.goldPerTaskUnit);
      const explicitXp = Number(event.payload?.rewardXp ?? difficulty * plugin.settings.xpPerTaskUnit);
      const explicitShards = Number(event.payload?.rewardShards ?? 0);
      const automaticShards = getTaskShardBonus(plugin, difficulty);
      const taskText = String(event.payload?.text ?? `Task Difficulty ${difficulty}`);
      const bonusGold = getFeatRewardBonus(plugin, 'gold', 'task');
      const extraDiscipline = getFeatDisciplineTaskBonus(plugin);
      const perkGold = getPerkRewardBonus(plugin, 'gold', 'task', difficulty);
      const perkShards = getPerkRewardBonus(plugin, 'shards', 'task', difficulty);
      const baseGold = explicitGold + bonusGold + perkGold;
      const baseShards = explicitShards + automaticShards + perkShards;
      const gearBonuses = applyEquipmentRewardModifiers(plugin, { xp: explicitXp, gold: baseGold, shards: baseShards }, { source: 'task', difficulty });
      const bonuses = applySpellRewardBonuses(plugin, gearBonuses, { source: 'task', difficulty });
      const xp = applyXp(plugin, bonuses.xp ?? explicitXp);
      const gold = scaleGoldReward(plugin, bonuses.gold ?? baseGold);
      const shards = scaleShardReward(plugin, bonuses.shards ?? baseShards);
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
        signature: undefined,
        occurrenceIndex: undefined,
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
      addHistory(plugin, event.type, `Completed Task: ${taskText}`, { xp, gold, shards, discipline: difficulty + extraDiscipline });
      const ingredientDelta = awardIngredientsForEvent(plugin, { source: 'task', difficulty });
      addHistory(plugin, 'ingredient-drop', `Gathered crafting ingredients from a D${difficulty} task`, ingredientDelta);
      if (difficulty >= 3) {
        const drop = tryAwardD3Loot(plugin);
        if (drop) new Notice(`Loot drop: ${drop.name} (${drop.rarity ?? 'common'}).`);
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
        const disciplineLoss = Math.max(0, Number(task.difficulty ?? event.payload?.difficulty ?? 1)) + getFeatDisciplineTaskBonus(plugin);
        plugin.state.economy.gold = Math.max(0, plugin.state.economy.gold - gold);
        plugin.state.economy.shards = Math.max(0, plugin.state.economy.shards - shards);
        removeXp(plugin, xp);
        plugin.state.stats.discipline = Math.max(1, plugin.state.stats.discipline - disciplineLoss);
        plugin.state.counters.tasksCompleted = Math.max(0, plugin.state.counters.tasksCompleted - 1);
        task.applied = false;
        task.completed = false;
        task.completedAt = undefined;
        addHistory(plugin, event.type, `Reversed Task Rewards: ${task.text}`, { gold: -gold, shards: -shards, xp: -xp, discipline: -disciplineLoss });
      }
      break;
    }
    case 'note-scored': {
      if (event.filePath) {
        const file = plugin.app.vault.getFileByPath(event.filePath);
        if (file) {
          const score = await calculateAndStoreNoteScore(plugin, file);
          const baseShards = getNoteScoreShardBonus(plugin, score.totalScore);
          const perkShards = getPerkRewardBonus(plugin, 'shards', 'note-score');
          const featXp = getFeatRewardBonus(plugin, 'xp', 'note-score');
          const gearBonuses = applyEquipmentRewardModifiers(plugin, { xp: Math.max(1, Math.floor(score.totalScore / 10)) + featXp, shards: baseShards + perkShards }, { source: 'note-score' });
          const bonuses = applySpellRewardBonuses(plugin, gearBonuses, { source: 'note-score' });
          const xp = applyXp(plugin, bonuses.xp ?? Math.max(1, Math.floor(score.totalScore / 10)));
          const shards = scaleShardReward(plugin, bonuses.shards ?? baseShards);
          plugin.state.economy.shards += shards;
          addHistory(plugin, event.type, `Scored ${file.basename}`, { xp, shards, score: score.totalScore });
          const ingredientDelta = awardIngredientsForEvent(plugin, { source: 'note-score', score: score.totalScore });
          if (Object.keys(ingredientDelta).length > 0) addHistory(plugin, 'ingredient-drop', `Gathered crafting ingredients from scoring ${file.basename}`, ingredientDelta);
        }
      }
      break;
    }
  }

  updateStreaks(plugin);
  syncSpellSlotsToLevel(plugin);
  const levels = checkLevelUp(plugin);
  if (levels > 0) {
    addHistory(plugin, 'level-up', `Levelled Up ${levels} time(s)`, { level: levels, shards: levels * (plugin.settings.levelUpShardBase + getFeatLevelUpShardBonus(plugin)), spellSlots: plugin.state.magic.spellSlotsMax });
    showLevelUpModal(plugin, levels);
    if (plugin.state.profile.featPoints > 0) {
      showFeatChoiceModal(plugin);
    }
    if (plugin.state.profile.perkPoints > 0) {
      showPerkTreeModal(plugin);
    }
    new Notice(`Level up! You are now level ${plugin.state.profile.level}.`, 7000);
  }
  checkAchievements(plugin);
  plugin.refreshAllViews();
  await plugin.savePluginData();
}
