"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkAchievements = checkAchievements;
const history_1 = require("./history");
function checkAchievements(plugin) {
    for (const achievement of plugin.state.achievements) {
        let progress = 0;
        switch (achievement.id) {
            case 'first-note':
            case 'ten-notes':
                progress = plugin.state.counters.notesCreated;
                break;
            case 'task-runner':
                progress = plugin.state.counters.tasksCompleted;
                break;
            case 'week-streak':
                progress = plugin.state.streaks.daily;
                break;
            case 'craft-one':
                progress = plugin.state.counters.itemsCrafted;
                break;
            case 'use-one':
                progress = plugin.state.counters.itemsUsed;
                break;
            case 'spell-slinger':
                progress = plugin.state.counters.spellsCast;
                break;
        }
        achievement.progress = Math.min(progress, achievement.target);
        if (!achievement.unlocked && progress >= achievement.target) {
            achievement.unlocked = true;
            achievement.unlockedAt = new Date().toISOString();
            plugin.state.economy.shards += 1;
            (0, history_1.addHistory)(plugin, 'achievement', `Unlocked achievement: ${achievement.name}`, { shards: 1 });
        }
    }
}
