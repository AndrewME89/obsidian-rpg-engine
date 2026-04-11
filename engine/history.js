"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addHistory = addHistory;
const balance_1 = require("./balance");
function addHistory(plugin, type, summary, delta) {
    plugin.state.history.unshift({
        id: crypto.randomUUID(),
        type,
        timestamp: new Date().toISOString(),
        summary,
        delta
    });
    plugin.state.history = (0, balance_1.trimHistory)(plugin.state.history, plugin.settings.maxHistoryEntries);
}
