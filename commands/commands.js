"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerCommands = registerCommands;
const obsidian_1 = require("obsidian");
const spells_1 = require("../engine/spells");
const spellbookModal_1 = require("../ui/spellbookModal");
const taskParser_1 = require("../engine/taskParser");
const perkTreeModal_1 = require("../ui/perkTreeModal");
function registerCommands(plugin) {
    plugin.addCommand({
        id: 'open-rpg-dashboard',
        name: 'Open RPG Dashboard',
        callback: async () => plugin.activateView('dashboard')
    });
    plugin.addCommand({
        id: 'open-rpg-shop',
        name: 'Open RPG Coin Purse',
        callback: async () => plugin.activateView('shop', { section: 'wallet' })
    });
    plugin.addCommand({
        id: 'open-rpg-profile',
        name: 'Open RPG Profile',
        callback: async () => plugin.activateView('profile')
    });
    plugin.addCommand({
        id: 'open-rpg-logbook',
        name: 'Open RPG Logbook',
        callback: async () => plugin.activateView('logbook')
    });
    plugin.addCommand({
        id: 'long-rest',
        name: '🔥 Long Rest',
        callback: async () => plugin.recordDailyCheckin()
    });
    [1, 2, 3].forEach(difficulty => {
        plugin.addCommand({
            id: `complete-task-d${difficulty}`,
            name: `Complete Task (Difficulty ${difficulty})`,
            callback: async () => plugin.completeManualTask(difficulty)
        });
    });
    plugin.addCommand({
        id: 'rescan-all-markdown-tasks',
        name: 'Rescan All Markdown Tasks',
        callback: async () => {
            await (0, taskParser_1.syncAllMarkdownTasks)(plugin);
            new obsidian_1.Notice('Task parser rescan complete.');
            await plugin.savePluginData();
            plugin.refreshAllViews();
        }
    });
    plugin.addCommand({
        id: 'recalc-active-note-score',
        name: 'Recalculate Active Note Score',
        callback: async () => plugin.recalculateActiveNote()
    });
    plugin.addCommand({
        id: 'open-perk-trees',
        name: 'Open Perk Trees',
        callback: async () => (0, perkTreeModal_1.showPerkTreeModal)(plugin)
    });
    plugin.addCommand({
        id: 'open-spellbook',
        name: 'Open Spellbook',
        callback: async () => (0, spellbookModal_1.showSpellbookModal)(plugin)
    });
    plugin.addCommand({
        id: 'buy-spell-scroll',
        name: 'Buy Spell Scroll (Gold)',
        callback: async () => {
            const result = (0, spells_1.buySpellScroll)(plugin);
            new obsidian_1.Notice(result.message);
            await plugin.savePluginData();
            plugin.refreshAllViews();
        }
    });
    plugin.addCommand({
        id: 'buy-spell-scroll-with-shards',
        name: 'Buy Spell Scroll (Shards)',
        callback: async () => {
            const result = (0, spells_1.buySpellScrollWithShards)(plugin);
            new obsidian_1.Notice(result.message);
            await plugin.savePluginData();
            plugin.refreshAllViews();
        }
    });
    plugin.addCommand({
        id: 'short-rest',
        name: '🪵 Short Rest',
        callback: async () => {
            const restored = (0, spells_1.restoreSpellSlots)(plugin, 1);
            new obsidian_1.Notice(restored > 0 ? 'Recovered 1 Spell Slot.' : 'Spell Slots already full.');
            await plugin.savePluginData();
            plugin.refreshAllViews();
        }
    });
}
