"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VaultTracker = void 0;
const obsidian_1 = require("obsidian");
const rulesEngine_1 = require("../engine/rulesEngine");
const taskParser_1 = require("../engine/taskParser");
class VaultTracker {
    constructor(plugin) {
        this.plugin = plugin;
        this.modifyTimers = new Map();
    }
    register() {
        this.plugin.registerEvent(this.plugin.app.vault.on('create', async (file) => {
            if (!(file instanceof obsidian_1.TFile) || file.extension !== 'md')
                return;
            await (0, rulesEngine_1.processGameEvent)(this.plugin, {
                type: 'note-created',
                timestamp: new Date().toISOString(),
                filePath: file.path
            });
        }));
        this.plugin.registerEvent(this.plugin.app.vault.on('modify', async (file) => {
            if (!(file instanceof obsidian_1.TFile) || file.extension !== 'md')
                return;
            const existing = this.modifyTimers.get(file.path);
            if (existing)
                window.clearTimeout(existing);
            const timer = window.setTimeout(async () => {
                this.modifyTimers.delete(file.path);
                await (0, taskParser_1.syncTasksFromFile)(this.plugin, file, { quiet: true });
                await (0, rulesEngine_1.processGameEvent)(this.plugin, {
                    type: 'note-modified',
                    timestamp: new Date().toISOString(),
                    filePath: file.path
                });
            }, this.plugin.settings.taskSyncDebounceMs);
            this.modifyTimers.set(file.path, timer);
        }));
    }
}
exports.VaultTracker = VaultTracker;
