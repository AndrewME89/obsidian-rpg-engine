"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LogbookView = exports.LOGBOOK_VIEW_TYPE = void 0;
const obsidian_1 = require("obsidian");
exports.LOGBOOK_VIEW_TYPE = 'rpg-logbook-view';
class LogbookView extends obsidian_1.ItemView {
    constructor(leaf, plugin) {
        super(leaf);
        this.plugin = plugin;
    }
    getViewType() { return exports.LOGBOOK_VIEW_TYPE; }
    getDisplayText() { return 'RPG Logbook'; }
    getIcon() { return 'book-open'; }
    async onOpen() { this.render(); }
    async onClose() { }
    render() {
        const c = this.contentEl;
        c.empty();
        c.addClass('rpg-engine-view');
        c.createEl('h2', { text: 'Logbook' });
        const summary = c.createDiv({ cls: 'rpg-card' });
        summary.createEl('h3', { text: 'Career Summary' });
        summary.createEl('p', { text: `${this.plugin.state.profile.name}, ${this.plugin.state.profile.title}` });
        summary.createEl('p', { text: `${this.plugin.state.profile.race} ${this.plugin.state.profile.className} | Level ${this.plugin.state.profile.level}` });
        summary.createEl('p', { text: `Notes: ${this.plugin.state.counters.notesCreated} created / ${this.plugin.state.counters.notesModified} modified` });
        summary.createEl('p', { text: `Tasks: ${this.plugin.state.counters.tasksCompleted} | Items crafted: ${this.plugin.state.counters.itemsCrafted} | Items used: ${this.plugin.state.counters.itemsUsed}` });
        const wrap = c.createDiv({ cls: 'rpg-card' });
        this.plugin.state.history.forEach(entry => {
            const row = wrap.createDiv({ cls: 'rpg-history-row' });
            const left = row.createDiv();
            left.createEl('strong', { text: entry.summary });
            left.createEl('div', { text: entry.type, cls: 'rpg-muted' });
            row.createSpan({ text: new Date(entry.timestamp).toLocaleString() });
        });
    }
}
exports.LogbookView = LogbookView;
