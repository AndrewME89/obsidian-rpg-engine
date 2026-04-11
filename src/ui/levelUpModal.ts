import { Modal } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { addHistory } from '../engine/history';
import { canChooseFeat, getAvailableFeatsGrouped, getFeatCategoryLabel } from '../engine/feats';

export function showLevelUpModal(plugin: RPGEnginePlugin, levelsGained: number) {
  const modal = new Modal(plugin.app);
  modal.titleEl.setText('Level Up!');
  modal.contentEl.addClass('rpg-levelup-modal');
  modal.contentEl.createEl('h2', { text: `${plugin.state.profile.name} reached Level ${plugin.state.profile.level}` });
  modal.contentEl.createEl('p', { text: `You gained ${levelsGained} level${levelsGained === 1 ? '' : 's'}. Nice. Proper goblin enrichment.` });
  modal.contentEl.createEl('p', { text: `Current XP: ${plugin.state.profile.xp}/${plugin.state.profile.xpToNext}` });
  modal.contentEl.createEl('p', { text: `Feat Points Available: ${plugin.state.profile.featPoints}` });
  modal.contentEl.createEl('p', { text: `Perk Points Available: ${plugin.state.profile.perkPoints}` });
  modal.contentEl.createEl('p', { text: `Spell Slots Refreshed: ${plugin.state.magic.spellSlots}/${plugin.state.magic.spellSlotsMax}` });
  const closeBtn = modal.contentEl.createEl('button', { text: 'Hell Yes' });
  closeBtn.onclick = () => modal.close();
  modal.open();
}

export function showFeatChoiceModal(plugin: RPGEnginePlugin) {
  const grouped = getAvailableFeatsGrouped(plugin);
  const availableCount = Object.values(grouped).flat().filter(feat => !plugin.state.profile.featsChosen.includes(feat.id)).length;
  if (!availableCount || plugin.state.profile.featPoints <= 0) return;

  const modal = new Modal(plugin.app);
  modal.titleEl.setText('Choose a Feat');
  modal.contentEl.addClass('rpg-feat-modal');
  modal.contentEl.createEl('p', { text: `You have ${plugin.state.profile.featPoints} feat point(s). Pick one permanent buff.` });

  for (const [category, feats] of Object.entries(grouped)) {
    const remaining = feats.filter(feat => !plugin.state.profile.featsChosen.includes(feat.id));
    if (!remaining.length) continue;
    modal.contentEl.createEl('h3', { text: getFeatCategoryLabel(category as any) });
    remaining.forEach(feat => {
      const card = modal.contentEl.createDiv({ cls: 'rpg-card' });
      card.createEl('h4', { text: feat.name });
      card.createEl('p', { text: feat.description });
      const meta = card.createEl('p', { cls: 'rpg-muted' });
      const requirements = [`Level ${feat.minLevel}`];
      if (feat.requiredAchievementIds?.length) {
        const names = feat.requiredAchievementIds.map(id => plugin.state.achievements.find(entry => entry.id === id)?.name ?? id);
        requirements.push(...names);
      }
      meta.setText(requirements.join(' · '));
      const check = canChooseFeat(plugin, feat.id);
      if (!check.ok) card.createEl('p', { text: check.reasons.join(' · '), cls: 'rpg-muted' });
      const btn = card.createEl('button', { text: check.ok ? 'Choose Feat' : 'Locked' });
      btn.disabled = !check.ok;
      btn.onclick = async () => {
        plugin.state.profile.featsChosen.push(feat.id);
        plugin.state.profile.featPoints = Math.max(0, plugin.state.profile.featPoints - 1);
        addHistory(plugin, 'feat', `Chose Feat: ${feat.name}`, {});
        await plugin.savePluginData();
        plugin.refreshAllViews();
        modal.close();
        if (plugin.state.profile.featPoints > 0) showFeatChoiceModal(plugin);
      };
    });
  }

  modal.open();
}
