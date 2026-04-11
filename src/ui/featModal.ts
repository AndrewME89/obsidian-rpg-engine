import { Modal, Notice } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { addHistory } from '../engine/history';
import { canChooseFeat, getAvailableFeatsGrouped, getFeatCategoryLabel, hasFeat } from '../engine/feats';

export function showFeatsModal(plugin: RPGEnginePlugin) {
  const modal = new Modal(plugin.app);
  modal.titleEl.setText('Feats');
  modal.contentEl.addClass('rpg-feat-modal');

  const summary = modal.contentEl.createDiv({ cls: 'rpg-card' });
  summary.createEl('h3', { text: 'Feat Progression' });
  summary.createEl('p', { text: `Feat Points: ${plugin.state.profile.featPoints} · Chosen: ${plugin.state.profile.featsChosen.length}` });
  summary.createEl('p', {
    text: 'Feats are your permanent upgrades. Former perk unlocks now live here too, so this is your one-stop power menu.',
    cls: 'rpg-muted'
  });

  const grouped = getAvailableFeatsGrouped(plugin);

  for (const [category, feats] of Object.entries(grouped)) {
    const section = modal.contentEl.createDiv({ cls: 'rpg-card' });
    section.createEl('h3', { text: getFeatCategoryLabel(category as any) });

    const grid = section.createDiv({ cls: 'rpg-perk-grid' });

    feats.forEach(feat => {
      const chosen = hasFeat(plugin, feat.id);
      const check = canChooseFeat(plugin, feat.id);
      const canChoose = !chosen && check.ok;
      const card = grid.createDiv({ cls: `rpg-perk-card ${chosen ? 'is-unlocked' : canChoose ? 'is-ready' : 'is-locked'}` });
      const top = card.createDiv({ cls: 'rpg-spell-topline' });
      top.createEl('strong', { text: feat.name });
      top.createDiv({ cls: 'rpg-pill', text: `Lvl ${feat.minLevel}+` });
      card.createEl('p', { text: feat.description });

      const meta = card.createDiv({ cls: 'rpg-spell-effects' });
      meta.createDiv({ cls: 'rpg-pill', text: getFeatCategoryLabel(feat.category) });
      meta.createDiv({ cls: 'rpg-pill', text: 'Cost 1 point' });
      if (feat.requiredAchievementIds?.length) {
        feat.requiredAchievementIds.forEach(id => {
          const achievementName = plugin.state.achievements.find(entry => entry.id === id)?.name ?? id;
          meta.createDiv({ cls: 'rpg-pill', text: achievementName });
        });
      }

      if (chosen) {
        card.createEl('div', { cls: 'rpg-status-ok', text: 'Chosen' });
      } else if (canChoose) {
        const btn = card.createEl('button', { text: 'Choose Feat' });
        btn.onclick = async () => {
          plugin.state.profile.featsChosen.push(feat.id);
          plugin.state.profile.featPoints = Math.max(0, plugin.state.profile.featPoints - 1);
          addHistory(plugin, 'feat', `Chose Feat: ${feat.name}`, {});
          new Notice(`Feat chosen: ${feat.name}`);
          await plugin.savePluginData();
          plugin.refreshAllViews();
          modal.close();
          showFeatsModal(plugin);
        };
      } else {
        const list = card.createEl('ul', { cls: 'rpg-perk-reqs' });
        check.reasons.forEach(reason => list.createEl('li', { text: reason }));
      }
    });
  }

  modal.open();
}
