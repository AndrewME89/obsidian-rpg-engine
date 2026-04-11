"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTaskShardBonus = getTaskShardBonus;
exports.getDailyCheckinShardBonus = getDailyCheckinShardBonus;
exports.getNoteScoreShardBonus = getNoteScoreShardBonus;
exports.getShardFlowSummary = getShardFlowSummary;
exports.awardShardMilestone = awardShardMilestone;
const history_1 = require("./history");
function getTaskShardBonus(plugin, difficulty) {
    if (difficulty >= 3)
        return plugin.settings.shardsPerD3Task;
    if (difficulty >= 2)
        return plugin.settings.shardsPerD2Task;
    return 0;
}
function getDailyCheckinShardBonus(plugin) {
    return plugin.settings.shardsPerDailyCheckin;
}
function getNoteScoreShardBonus(plugin, score) {
    if (score >= plugin.settings.noteScoreShardHighThreshold)
        return 2;
    if (score >= plugin.settings.noteScoreShardThreshold)
        return 1;
    return 0;
}
function getShardFlowSummary(plugin) {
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
function awardShardMilestone(plugin, amount, summary) {
    if (amount <= 0)
        return 0;
    plugin.state.economy.shards += amount;
    (0, history_1.addHistory)(plugin, 'shard', summary, { shards: amount });
    return amount;
}
