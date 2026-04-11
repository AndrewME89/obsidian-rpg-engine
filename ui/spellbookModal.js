"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.showSpellbookModal = showSpellbookModal;
const obsidian_1 = require("obsidian");
const spells_1 = require("../engine/spells");
const helpers_1 = require("./helpers");
function showSpellbookModal(plugin) {
    const modal = new obsidian_1.Modal(plugin.app);
    modal.titleEl.setText('Spellbook');
    modal.contentEl.addClass('rpg-engine-view', 'rpg-spellbook-modal');
    const activeDef = (0, spells_1.getActiveSpellDefinition)(plugin);
    const active = modal.contentEl.createDiv({ cls: `rpg-card rpg-spell-hero is-${(0, spells_1.getActiveSpellTone)(plugin)}` });
    active.createEl('h3', { text: 'Active Spell' });
    if (activeDef) {
        const top = active.createDiv({ cls: 'rpg-spell-topline' });
        top.createEl('strong', { text: activeDef.name });
        top.createDiv({ cls: 'rpg-pill', text: (0, spells_1.getSpellModeLabel)(activeDef) });
        active.createEl('p', { text: activeDef.description, cls: 'rpg-muted' });
        const meta = active.createDiv({ cls: 'rpg-spell-meta' });
        meta.createDiv({ cls: 'rpg-pill', text: (0, spells_1.getSpellSlotSummary)(plugin) });
        meta.createDiv({ cls: 'rpg-pill', text: (0, spells_1.getActiveSpellRemaining)(plugin) });
        meta.createDiv({ cls: 'rpg-pill is-muted', text: `Base duration: ${(0, spells_1.getSpellDurationLabel)(activeDef)}` });
        const progress = (0, spells_1.getActiveSpellProgress)(plugin);
        if (typeof progress === 'number') {
            (0, helpers_1.createProgressBar)(active, progress, 100, `${progress}% elapsed`);
        }
        const effectList = active.createDiv({ cls: 'rpg-spell-effects' });
        activeDef.effects.forEach(effect => {
            effectList.createDiv({ cls: 'rpg-pill', text: (0, spells_1.formatSpellEffect)(effect) });
        });
    }
    else {
        active.createEl('p', { text: 'No active spell. Your magical situation is currently extremely normal.' });
        active.createEl('div', { text: (0, spells_1.getSpellSlotSummary)(plugin), cls: 'rpg-muted' });
    }
    const list = modal.contentEl.createDiv({ cls: 'rpg-card' });
    list.createEl('h3', { text: `Known Spells (${plugin.state.economy.spellScrolls} Spell Scrolls · ${(0, spells_1.getSpellSlotSummary)(plugin)})` });
    list.createEl('p', { text: 'Spells still cost Scrolls and Slots. Magic is powerful, but not a free buffet.', cls: 'rpg-muted' });
    const grid = list.createDiv({ cls: 'rpg-spell-grid' });
    (0, spells_1.getSpellDefinitions)(plugin).forEach(spell => {
        const card = grid.createDiv({ cls: 'rpg-spell-card' });
        const header = card.createDiv({ cls: 'rpg-spell-topline' });
        header.createEl('strong', { text: spell.name });
        header.createDiv({ cls: 'rpg-pill is-muted', text: (0, spells_1.getSpellModeLabel)(spell) });
        card.createEl('div', { text: spell.description, cls: 'rpg-muted' });
        const chips = card.createDiv({ cls: 'rpg-spell-meta' });
        chips.createDiv({ cls: 'rpg-pill is-muted', text: `Cost: ${spell.costScrolls} Scroll${spell.costScrolls === 1 ? '' : 's'} · 1 Slot` });
        chips.createDiv({ cls: 'rpg-pill is-muted', text: `Duration: ${(0, spells_1.getSpellDurationLabel)(spell)}` });
        if (activeDef?.id === spell.id) {
            chips.createDiv({ cls: 'rpg-pill', text: 'Currently Active' });
        }
        const effectList = card.createDiv({ cls: 'rpg-spell-effects' });
        spell.effects.forEach(effect => {
            effectList.createDiv({ cls: 'rpg-pill', text: (0, spells_1.formatSpellEffect)(effect) });
        });
        const lacksScrolls = plugin.state.economy.spellScrolls < spell.costScrolls;
        const lacksSlots = plugin.state.magic.spellSlots <= 0;
        const disabledReason = lacksScrolls ? 'Need more Spell Scrolls' : lacksSlots ? 'Need a Spell Slot' : '';
        if (disabledReason) {
            card.createEl('div', { cls: 'rpg-muted', text: disabledReason });
        }
        const btn = card.createEl('button', {
            text: activeDef?.id === spell.id ? 'Refresh Spell' : activeDef ? 'Replace Active Spell' : 'Cast Spell'
        });
        btn.addClass('rpg-action-btn');
        btn.disabled = lacksScrolls || lacksSlots;
        btn.onclick = async () => {
            const result = (0, spells_1.castSpell)(plugin, spell.id);
            new obsidian_1.Notice(result.message);
            if (result.ok) {
                await plugin.savePluginData();
                plugin.refreshAllViews();
                modal.close();
            }
        };
    });
    modal.open();
}
