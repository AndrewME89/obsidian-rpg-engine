import { ItemView, Notice, WorkspaceLeaf } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { createProgressBar, renderPortrait, titleCase } from './helpers';
import { describeEquipmentEffect, getEffectiveStats, getEquippedItems, getStatBreakdown, unequipItem } from '../engine/equipment';
import { getAvailableFeatsGrouped, getFeatCategoryLabel } from '../engine/feats';
import { CharacterCreationModal } from './characterCreationModal';

export const PROFILE_VIEW_TYPE = 'rpg-profile-view';

export class ProfileView extends ItemView {
  constructor(leaf: WorkspaceLeaf, private plugin: RPGEnginePlugin) {
    super(leaf);
  }

  getViewType(): string { return PROFILE_VIEW_TYPE; }
  getDisplayText(): string { return 'RPG Profile'; }
  getIcon(): string { return 'user'; }

  async onOpen() { this.render(); }

  async onClose() {}

  render() {
    const c = this.contentEl;
    c.empty();
    c.addClass('rpg-engine-view');
    c.createEl('h2', { text: 'Character Profile' });

    const grid = c.createDiv({ cls: 'rpg-engine-grid' });

    const effectiveStats = getEffectiveStats(this.plugin);
    const equippedItems = getEquippedItems(this.plugin);

    const overview = grid.createDiv({ cls: 'rpg-card' });
    const hero = overview.createDiv({ cls: 'rpg-profile-top' });
    renderPortrait(hero, this.plugin);
    const heroText = hero.createDiv({ cls: 'rpg-profile-summary' });
    heroText.createEl('h3', { text: this.plugin.state.profile.name });
    heroText.createEl('p', { text: `${this.plugin.state.profile.race} ${this.plugin.state.profile.className}` });
    heroText.createEl('p', { text: this.plugin.state.profile.title });
    heroText.createEl('p', { text: `Level ${this.plugin.state.profile.level}` });
    createProgressBar(heroText, this.plugin.state.profile.xp, this.plugin.state.profile.xpToNext, `${this.plugin.state.profile.xp}/${this.plugin.state.profile.xpToNext} XP`);
    const actionRow = heroText.createDiv({ cls: 'rpg-profile-actions' });
    const editBtn = actionRow.createEl('button', { text: this.plugin.state.profile.setupComplete ? 'Edit Character' : 'Create Character', cls: 'mod-cta rpg-profile-edit-btn' });
    editBtn.onclick = () => new CharacterCreationModal(this.plugin, () => this.render(), !this.plugin.state.profile.setupComplete).open();

    const details = grid.createDiv({ cls: 'rpg-card' });
    details.createEl('h3', { text: 'Character Details' });
    const detailsList = details.createDiv({ cls: 'rpg-view-list' });
    detailsList.createEl('div', { text: `Name: ${this.plugin.state.profile.name}` });
    detailsList.createEl('div', { text: `Race: ${this.plugin.state.profile.race}` });
    detailsList.createEl('div', { text: `Class: ${this.plugin.state.profile.className}` });
    detailsList.createEl('div', { text: `Background: ${this.plugin.state.profile.title}` });
    detailsList.createEl('div', { text: `Portrait: ${this.plugin.state.profile.portrait.selectedId === 'custom-image' ? 'Custom image' : this.plugin.state.profile.portrait.selectedId}`, cls: 'rpg-muted' });

    const equipment = grid.createDiv({ cls: 'rpg-card' });
    equipment.createEl('h3', { text: 'Equipped Items' });
    (['tool', 'trinket', 'attire'] as const).forEach(slot => {
      const item = equippedItems[slot];
      const row = equipment.createDiv({ cls: 'rpg-item-row' });
      const left = row.createDiv();
      left.createEl('strong', { text: `${slot[0].toUpperCase()}${slot.slice(1)}` });
      left.createEl('div', { text: item ? item.name : 'Nothing equipped', cls: 'rpg-muted' });
      if (item?.equipEffects?.length) {
        left.createEl('div', { text: item.equipEffects.map(effect => describeEquipmentEffect(effect)).join(' • '), cls: 'rpg-muted' });
      }
      const btn = row.createEl('button', { text: item ? 'Unequip' : 'Empty' });
      btn.disabled = !item;
      btn.onclick = async () => {
        const result = unequipItem(this.plugin, slot);
        new Notice(result.message);
        await this.plugin.savePluginData();
        this.plugin.refreshAllViews();
        this.render();
      };
    });

    const stats = grid.createDiv({ cls: 'rpg-card' });
    stats.createEl('h3', { text: 'Effective Stats' });
    stats.createEl('p', { text: 'Breakdown includes base, consumables, feats, equipment, perks, and active spell modifiers.', cls: 'rpg-muted' });
    (Object.keys(effectiveStats) as Array<keyof typeof effectiveStats>).forEach(key => {
      const breakdown = getStatBreakdown(this.plugin, key as any);
      const row = stats.createDiv({ cls: 'rpg-stat-row' });
      row.createSpan({ text: titleCase(String(key)) });
      row.createSpan({ text: String(breakdown.total) });

      const detailParts = [
        `Base ${breakdown.base}`,
        breakdown.consumable ? `Consumables +${breakdown.consumable}` : null,
        breakdown.feat ? `Feats +${breakdown.feat}` : null,
        breakdown.equipment ? `Equipment +${breakdown.equipment}` : null,
        breakdown.perks ? `Perks +${breakdown.perks}` : null,
        breakdown.activeSpell ? `Active Spell +${breakdown.activeSpell}` : null
      ].filter(Boolean);

      stats.createEl('div', { cls: 'rpg-muted rpg-tight', text: detailParts.join(' • ') });
    });

    const feats = grid.createDiv({ cls: 'rpg-card' });
    feats.createEl('h3', { text: 'Feats' });
    feats.createEl('p', { text: `Feat Points Available: ${this.plugin.state.profile.featPoints}` });
    if (!this.plugin.state.profile.featsChosen.length) {
      feats.createEl('p', { text: 'No feats chosen yet.' });
    } else {
      const grouped = getAvailableFeatsGrouped(this.plugin);
      for (const [category, entries] of Object.entries(grouped)) {
        const chosen = entries.filter(entry => this.plugin.state.profile.featsChosen.includes(entry.id));
        if (!chosen.length) continue;
        feats.createEl('strong', { text: getFeatCategoryLabel(category as any) });
        chosen.forEach(feat => {
          feats.createEl('div', { text: feat.name, cls: 'rpg-tight' });
          feats.createEl('p', { text: feat.description, cls: 'rpg-muted' });
        });
      }
    }
  }
}
