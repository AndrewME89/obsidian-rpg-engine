"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateStreaks = updateStreaks;
const history_1 = require("./history");
const balance_1 = require("./balance");
function updateStreaks(plugin) {
    if (!plugin.settings.enableStreaks)
        return;
    const today = new Date();
    const current = today.toISOString().slice(0, 10);
    const last = plugin.state.streaks.lastActiveDate;
    if (!last) {
        plugin.state.streaks.daily = 1;
        plugin.state.streaks.weekly = 1;
        plugin.state.streaks.lastActiveDate = current;
        return;
    }
    if (last === current)
        return;
    const diffMs = new Date(current).getTime() - new Date(last).getTime();
    const diffDays = Math.round(diffMs / 86400000);
    if (diffDays === 1) {
        plugin.state.streaks.daily += 1;
        if (plugin.state.streaks.daily % 7 === 0) {
            const shards = (0, balance_1.scaleShardReward)(plugin, 2);
            plugin.state.economy.shards += shards;
            (0, history_1.addHistory)(plugin, 'streak', `Reached a ${plugin.state.streaks.daily}-day streak`, { shards, streak: 1 });
        }
    }
    else if (diffDays > 1) {
        if (plugin.state.streaks.streakShieldCharges > 0) {
            plugin.state.streaks.streakShieldCharges -= 1;
            (0, history_1.addHistory)(plugin, 'streak', 'A streak shield prevented a total collapse.', { streakShield: -1 });
        }
        else {
            plugin.state.streaks.daily = 1;
        }
    }
    plugin.state.streaks.weekly = Math.max(1, Math.ceil(plugin.state.streaks.daily / 7));
    plugin.state.streaks.lastActiveDate = current;
}
