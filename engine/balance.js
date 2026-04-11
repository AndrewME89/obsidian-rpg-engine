"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.clampNumber = clampNumber;
exports.scaleGoldReward = scaleGoldReward;
exports.scaleShardReward = scaleShardReward;
exports.trimHistory = trimHistory;
function clampNumber(value, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric))
        return fallback;
    return Math.min(max, Math.max(min, numeric));
}
function scaleGoldReward(plugin, amount) {
    return Math.max(0, Math.round(amount * plugin.settings.globalGoldMultiplier));
}
function scaleShardReward(plugin, amount) {
    return Math.max(0, Math.round(amount * plugin.settings.globalShardMultiplier));
}
function trimHistory(items, max) {
    return items.slice(0, Math.max(10, max));
}
