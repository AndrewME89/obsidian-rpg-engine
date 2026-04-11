import { ItemView, Modal, Notice, TFile, WorkspaceLeaf } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { createProgressBar, renderPortrait, titleCase } from './helpers';
import { useItem } from '../engine/shop';
import {
  formatSpellEffect,
  getActiveSpellDefinition,
  getActiveSpellProgress,
  getActiveSpellRemaining,
  getActiveSpellTone,
  getSpellModeLabel,
  getSpellSlotSummary,
  restoreSpellSlots,
  syncSpellSlotsToLevel
} from '../engine/spells';
import { showSpellbookModal } from './spellbookModal';
import { showFeatsModal } from './featModal';
import { describeEquipmentEffect, getEffectiveStats, getEquippedItems } from '../engine/equipment';

export const DASHBOARD_VIEW_TYPE = 'rpg-dashboard-view';

class UseItemModal extends Modal {
  constructor(private plugin: RPGEnginePlugin, private onUsed: () => Promise<void>) {
    super(plugin.app);
  }

  onOpen() {
    this.titleEl.setText('Use Item');
    this.contentEl.addClass('rpg-engine-view', 'rpg-use-item-modal');

    const usableItems = this.plugin.state.economy.inventory
      .filter(entry => entry.quantity > 0 && entry.itemType !== 'equipment')
      .sort((a, b) => a.name.localeCompare(b.name));

    if (usableItems.length === 0) {
      this.contentEl.createEl('p', {
        text: 'No usable items in inventory. Grim.',
        cls: 'rpg-muted'
      });
      return;
    }

    this.contentEl.createEl('p', {
      text: 'Choose a consumable to use.',
      cls: 'rpg-muted'
    });

    const list = this.contentEl.createDiv({ cls: 'rpg-use-item-list' });

    usableItems.forEach(item => {
      const row = list.createDiv({ cls: 'rpg-use-item-row' });
      const info = row.createDiv({ cls: 'rpg-use-item-info' });
      info.createEl('strong', { text: item.name });
      const detailBits = [item.description, `Qty: ${item.quantity}`].filter(Boolean);
      info.createEl('div', {
        text: detailBits.join(' • '),
        cls: 'rpg-muted'
      });

      const btn = row.createEl('button', { text: 'Use' });
      btn.addClass('rpg-action-btn');
      btn.onclick = async () => {
        const result = useItem(this.plugin, item.id);
        new Notice(result.message);
        if (!result.ok) return;
        await this.plugin.savePluginData();
        this.plugin.refreshAllViews();
        await this.onUsed();
        this.close();
      };
    });
  }
}


export class DashboardView extends ItemView {
  private lastRoll = 'No rolls yet.';

  constructor(leaf: WorkspaceLeaf, private plugin: RPGEnginePlugin) {
    super(leaf);
  }

  getViewType(): string { return DASHBOARD_VIEW_TYPE; }
  getDisplayText(): string { return 'RPG Dashboard'; }
  getIcon(): string { return 'layout-grid'; }

  async onOpen() { await this.render(); }
  async onClose() {}

  private async getCurrentTasks(): Promise<string[]> {
    const file = this.plugin.app.workspace.getActiveFile();
    if (!(file instanceof TFile) || file.extension !== 'md') return [];
    const content = await this.plugin.app.vault.cachedRead(file);
    return content
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => /^[-*+]\s+\[\s\]/.test(line) || /^\d+\.\s+\[\s\]/.test(line))
      .map(line => line.replace(/^([-*+]\s+|\d+\.\s+)\[\s\]\s*/, ''))
      .slice(0, 5);
  }


  private rollDice(formula: string): string {
    const match = formula.match(/^(\d+)d(\d+)([+-]\d+)?$/i);
    if (!match) return 'Use dice like 1d20, 2d6, or 3d8+2.';
    const count = Math.max(1, Math.min(20, Number(match[1])));
    const sides = Math.max(2, Math.min(100, Number(match[2])));
    const mod = match[3] ? Number(match[3]) : 0;
    const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
    const total = rolls.reduce((sum, value) => sum + value, 0) + mod;
    return `${formula}: [${rolls.join(', ')}]${mod ? ` ${mod > 0 ? '+' : '-'} ${Math.abs(mod)}` : ''} = ${total}`;
  }

  async render() {
    const container = this.contentEl;
    container.empty();
    container.addClass('rpg-engine-view');

    container.createEl('h2', { text: 'RPG Dashboard' });

    const portraitCard = container.createDiv({ cls: 'rpg-card' });
    renderPortrait(portraitCard, this.plugin);

    const effectiveStats = getEffectiveStats(this.plugin);
    const equippedItems = getEquippedItems(this.plugin);
    const activeSpell = getActiveSpellDefinition(this.plugin);
    const timerRemainingMs = this.plugin.getBattleTimerRemainingMs();
    const currentTasks = await this.getCurrentTasks();

    const details = container.createDiv({ cls: 'rpg-card' });
    const detailHeader = details.createDiv({ cls: 'rpg-section-header' });
    detailHeader.createEl('h3', { text: 'Player Details' });
    if (activeSpell) {
      const indicator = detailHeader.createSpan({ cls: 'rpg-spell-indicator', text: '✨' });
      indicator.title = `${activeSpell.name}\n${activeSpell.description}\n${getActiveSpellRemaining(this.plugin)}`;
    }
    details.createEl('div', { text: this.plugin.state.profile.name, cls: 'rpg-big-label' });
    details.createEl('div', { text: this.plugin.state.profile.title });
    details.createEl('div', { text: `${this.plugin.state.profile.race} ${this.plugin.state.profile.className}` });
    details.createEl('div', { text: `Level ${this.plugin.state.profile.level}` });
    createProgressBar(details, this.plugin.state.profile.xp, this.plugin.state.profile.xpToNext, `${this.plugin.state.profile.xp}/${this.plugin.state.profile.xpToNext} XP`);
    details.createEl('p', { text: `Gold: ${this.plugin.state.economy.gold} | Shards: ${this.plugin.state.economy.shards} | Spell Scrolls: ${this.plugin.state.economy.spellScrolls}` });
    details.createEl('p', { text: getSpellSlotSummary(this.plugin) });
    details.createEl('p', { text: `Session XP: ${this.plugin.state.progression.sessionXp}` });
    details.createEl('p', { text: `Streak: ${this.plugin.state.streaks.daily} day(s) | Shields: ${this.plugin.state.streaks.streakShieldCharges}` });
    details.createEl('p', { text: `Feat Points: ${this.plugin.state.profile.featPoints} | Feats Chosen: ${this.plugin.state.profile.featsChosen.length}` });

    const actions = container.createDiv({ cls: 'rpg-card' });
    actions.createEl('h3', { text: 'Quick Actions' });

    const addButton = (label: string, action: () => Promise<void> | void) => {
      const btn = actions.createEl('button', { text: label });
      btn.addClass('rpg-action-btn');
      btn.onclick = () => void action();
    };

    addButton('🔥 Long Rest', async () => this.plugin.recordDailyCheckin());
    addButton('🪵 Short Rest', async () => {
      await this.plugin.recordShortRest();
      await this.render();
    });
    addButton('📖 Recalculate Active Note', async () => this.plugin.recalculateActiveNote());
    addButton('🎒 Use Item', async () => {
      const hasUsableItems = this.plugin.state.economy.inventory.some(entry => entry.quantity > 0 && entry.itemType !== 'equipment');
      if (!hasUsableItems) {
        new Notice('No usable items in inventory. Grim.');
        return;
      }
      new UseItemModal(this.plugin, async () => this.render()).open();
    });
    addButton('✨ Cast Spell', async () => showSpellbookModal(this.plugin));
    addButton('🌿 Open Feats', async () => showFeatsModal(this.plugin));
    addButton('🪙 Open Coin Purse', async () => this.plugin.activateView('shop', { section: 'wallet' }));
    addButton('🎒 Open Inventory', async () => this.plugin.activateView('shop', { section: 'inventory' }));
    addButton('🧪 Open Crafting', async () => this.plugin.activateView('shop', { section: 'crafting' }));

    const stats = container.createDiv({ cls: 'rpg-card' });
    stats.createEl('h3', { text: 'Stats' });
    Object.entries(effectiveStats).forEach(([key, value]) => {
      const row = stats.createDiv({ cls: 'rpg-stat-row' });
      row.createSpan({ text: titleCase(key) });
      row.createSpan({ text: String(value) });
    });

    const taskCard = container.createDiv({ cls: 'rpg-card' });
    taskCard.createEl('h3', { text: 'Current Tasks' });
    if (currentTasks.length === 0) {
      taskCard.createEl('p', { text: 'No unchecked tasks found in the active note.', cls: 'rpg-muted' });
    } else {
      const list = taskCard.createEl('ul', { cls: 'rpg-compact-list' });
      currentTasks.forEach(task => list.createEl('li', { text: task }));
    }

    const timerCard = container.createDiv({ cls: 'rpg-card' });
    timerCard.createEl('h3', { text: 'Battle Timer' });
    timerCard.createEl('p', { text: 'A tiny built-in Pomodoro, except with more initiative and less corporate shame.', cls: 'rpg-muted' });
    const timerControls = timerCard.createDiv({ cls: 'rpg-actions' });
    const durationInput = timerControls.createEl('input', { type: 'number', value: String(this.plugin.battleTimer.durationMinutes) });
    durationInput.addClass('rpg-input', 'rpg-small-input');
    durationInput.min = '1';
    durationInput.max = '180';
    durationInput.onchange = () => {
      this.plugin.battleTimer.durationMinutes = Math.max(1, Math.min(180, Number(durationInput.value) || 25));
      durationInput.value = String(this.plugin.battleTimer.durationMinutes);
    };
    const startBtn = timerControls.createEl('button', { text: '⚔️ Roll Initiative!' });
    startBtn.addClass('rpg-action-btn');
    startBtn.onclick = () => {
      this.plugin.startBattleTimer(Number(durationInput.value) || 25, 'Battle');
      void this.render();
    };
    const battleBtn = timerControls.createEl('button', { text: '🔥 Battle!' });
    battleBtn.addClass('rpg-action-btn');
    battleBtn.onclick = () => {
      this.plugin.startBattleTimer(Number(durationInput.value) || 25, 'Battle');
      void this.render();
    };
    const stopBtn = timerControls.createEl('button', { text: '🛑 End Encounter' });
    stopBtn.addClass('rpg-action-btn');
    stopBtn.onclick = () => {
      this.plugin.stopBattleTimer();
      void this.render();
    };
    if (timerRemainingMs > 0) {
      const total = this.plugin.battleTimer.durationMinutes * 60_000;
      const remainingSeconds = Math.ceil(timerRemainingMs / 1000);
      const minutes = Math.floor(remainingSeconds / 60);
      const seconds = remainingSeconds % 60;
      timerCard.createEl('div', { cls: 'rpg-big-label', text: `${minutes}:${String(seconds).padStart(2, '0')}` });
      createProgressBar(timerCard, total - timerRemainingMs, total, `${this.plugin.battleTimer.label} in progress`);
    } else {
      timerCard.createEl('div', { cls: 'rpg-muted', text: 'No active timer.' });
    }

    const diceCard = container.createDiv({ cls: 'rpg-card' });
    diceCard.createEl('h3', { text: 'Dice Roller' });
    const diceControls = diceCard.createDiv({ cls: 'rpg-actions' });
    const formulaInput = diceControls.createEl('input', { type: 'text', value: '1d20', placeholder: '1d20' });
    formulaInput.addClass('rpg-input', 'rpg-small-input');
    const rollBtn = diceControls.createEl('button', { text: '🎲 Roll' });
    rollBtn.addClass('rpg-action-btn');
    rollBtn.onclick = () => {
      this.lastRoll = this.rollDice(formulaInput.value.trim());
      void this.render();
    };
    diceCard.createEl('div', { cls: 'rpg-muted', text: this.lastRoll });

    const equippedCard = container.createDiv({ cls: 'rpg-card' });
    equippedCard.createEl('h3', { text: 'Equipped Items' });
    (['tool', 'trinket', 'attire'] as const).forEach(slot => {
      const item = equippedItems[slot];
      const row = equippedCard.createDiv({ cls: 'rpg-item-row' });
      const left = row.createDiv();
      left.createEl('strong', { text: `${slot[0].toUpperCase()}${slot.slice(1)}` });
      left.createEl('div', { text: item ? item.name : 'Nothing equipped', cls: 'rpg-muted' });
      if (item?.equipEffects?.length) {
        left.createEl('div', { text: item.equipEffects.map(effect => describeEquipmentEffect(effect)).join(' • '), cls: 'rpg-muted' });
      }
    });

    const activeSpellCard = container.createDiv({ cls: `rpg-card rpg-spell-hero is-${getActiveSpellTone(this.plugin)}` });
    activeSpellCard.createEl('h3', { text: 'Active Spell' });
    if (activeSpell) {
      const top = activeSpellCard.createDiv({ cls: 'rpg-spell-topline' });
      top.createEl('strong', { text: activeSpell.name });
      top.createDiv({ cls: 'rpg-pill', text: getSpellModeLabel(activeSpell) });
      activeSpellCard.createEl('p', { text: activeSpell.description, cls: 'rpg-muted' });
      const meta = activeSpellCard.createDiv({ cls: 'rpg-spell-meta' });
      meta.createDiv({ cls: 'rpg-pill', text: getSpellSlotSummary(this.plugin) });
      meta.createDiv({ cls: 'rpg-pill', text: getActiveSpellRemaining(this.plugin) });
      const progress = getActiveSpellProgress(this.plugin);
      if (typeof progress === 'number') {
        createProgressBar(activeSpellCard, progress, 100, `${progress}% elapsed`);
      }
      const effects = activeSpellCard.createDiv({ cls: 'rpg-spell-effects' });
      activeSpell.effects.forEach(effect => {
        effects.createDiv({ cls: 'rpg-pill', text: formatSpellEffect(effect) });
      });
      activeSpellCard.createEl('div', { cls: 'rpg-muted', text: 'Hover the sparkle in Player Details for a quick spell tooltip.' });
    } else {
      activeSpellCard.createEl('p', { text: 'No active spell. Cast one from Quick Actions.' });
      activeSpellCard.createEl('div', { text: getSpellSlotSummary(this.plugin), cls: 'rpg-muted' });
    }

    const achieves = container.createDiv({ cls: 'rpg-card' });
    achieves.createEl('h3', { text: 'Achievements' });
    const unlocked = this.plugin.state.achievements.filter(a => a.unlocked).length;
    achieves.createEl('p', { text: `${unlocked}/${this.plugin.state.achievements.length} unlocked` });
    this.plugin.state.achievements.forEach(a => {
      const block = achieves.createDiv();
      block.createEl('div', { text: a.name });
      createProgressBar(block, a.progress, a.target, `${a.progress}/${a.target}`);
    });
  }
}
