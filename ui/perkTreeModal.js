"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.showPerkTreeModal = showPerkTreeModal;
const obsidian_1 = require("obsidian");
const perks_1 = require("../engine/perks");
function showPerkTreeModal(plugin) {
    const modal = new obsidian_1.Modal(plugin.app);
    modal.titleEl.setText('Perk Trees');
    modal.contentEl.addClass('rpg-perk-modal');
    const summary = modal.contentEl.createDiv({ cls: 'rpg-card' });
    summary.createEl('h3', { text: 'Perk Progression' });
    summary.createEl('p', { text: `Perk Points: ${plugin.state.profile.perkPoints} · Unlocked: ${plugin.state.profile.perksUnlocked.length}/${(0, perks_1.getPerkDefinitions)().length}` });
    summary.createEl('p', { text: 'Perks are your branch-based long game. Feats are chunky milestones; perks are the tuning knobs.', cls: 'rpg-muted' });
    for (const category of (0, perks_1.getPerkCategories)()) {
        const section = modal.contentEl.createDiv({ cls: 'rpg-card' });
        section.createEl('h3', { text: category.name });
        section.createEl('p', { text: category.description, cls: 'rpg-muted' });
        const perks = (0, perks_1.getPerkDefinitions)().filter(perk => perk.category === category.id).sort((a, b) => a.tier - b.tier);
        const grid = section.createDiv({ cls: 'rpg-perk-grid' });
        perks.forEach(perk => {
            const unlocked = (0, perks_1.hasPerk)(plugin, perk.id);
            const reasons = (0, perks_1.getPerkUnlockReasons)(plugin, perk);
            const canUnlock = !unlocked && reasons.length === 0;
            const card = grid.createDiv({ cls: `rpg-perk-card ${unlocked ? 'is-unlocked' : canUnlock ? 'is-ready' : 'is-locked'}` });
            const top = card.createDiv({ cls: 'rpg-spell-topline' });
            top.createEl('strong', { text: perk.name });
            top.createDiv({ cls: 'rpg-pill', text: `Tier ${perk.tier}` });
            card.createEl('p', { text: perk.description });
            const meta = card.createDiv({ cls: 'rpg-spell-effects' });
            meta.createDiv({ cls: 'rpg-pill', text: category.name });
            meta.createDiv({ cls: 'rpg-pill', text: `Cost ${perk.costPoints} point${perk.costPoints === 1 ? '' : 's'}` });
            if (perk.costShards)
                meta.createDiv({ cls: 'rpg-pill', text: `${perk.costShards} Shards` });
            meta.createDiv({ cls: 'rpg-pill', text: `Lvl ${perk.unlock.level}+` });
            if (perk.parentId)
                meta.createDiv({ cls: 'rpg-pill', text: `Parent: ${(0, perks_1.getPerkById)(perk.parentId)?.name ?? perk.parentId}` });
            if (perk.unlock.statKey && perk.unlock.statMin)
                meta.createDiv({ cls: 'rpg-pill', text: `${perk.unlock.statKey} ${perk.unlock.statMin}+` });
            if (perk.unlock.counterKey && perk.unlock.counterMin)
                meta.createDiv({ cls: 'rpg-pill', text: `${perk.unlock.counterMin} ${perk.unlock.counterKey}` });
            if (unlocked) {
                card.createEl('div', { cls: 'rpg-status-ok', text: 'Unlocked' });
            }
            else if (canUnlock) {
                const btn = card.createEl('button', { text: 'Unlock Perk' });
                btn.onclick = async () => {
                    const result = (0, perks_1.unlockPerk)(plugin, perk.id);
                    new obsidian_1.Notice(result.message);
                    if (!result.ok)
                        return;
                    await plugin.savePluginData();
                    plugin.refreshAllViews();
                    modal.close();
                    showPerkTreeModal(plugin);
                };
            }
            else {
                const list = card.createEl('ul', { cls: 'rpg-perk-reqs' });
                reasons.forEach(reason => list.createEl('li', { text: reason }));
            }
        });
    }
    modal.open();
}
