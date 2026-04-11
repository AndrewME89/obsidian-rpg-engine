import { Notice } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { buySpellScroll, buySpellScrollWithShards } from '../engine/spells';
import { showSpellbookModal } from '../ui/spellbookModal';
import { syncAllMarkdownTasks } from '../engine/taskParser';
import { showPerkTreeModal } from '../ui/perkTreeModal';

export function registerCommands(plugin: RPGEnginePlugin) {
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
      await syncAllMarkdownTasks(plugin);
      new Notice('Task parser rescan complete.');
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
    callback: async () => showPerkTreeModal(plugin)
  });

  plugin.addCommand({
    id: 'open-spellbook',
    name: 'Open Spellbook',
    callback: async () => showSpellbookModal(plugin)
  });

  plugin.addCommand({
    id: 'buy-spell-scroll',
    name: 'Buy Spell Scroll (Gold)',
    callback: async () => {
      const result = buySpellScroll(plugin);
      new Notice(result.message);
      await plugin.savePluginData();
      plugin.refreshAllViews();
    }
  });

  plugin.addCommand({
    id: 'buy-spell-scroll-with-shards',
    name: 'Buy Spell Scroll (Shards)',
    callback: async () => {
      const result = buySpellScrollWithShards(plugin);
      new Notice(result.message);
      await plugin.savePluginData();
      plugin.refreshAllViews();
    }
  });

  plugin.addCommand({
    id: 'short-rest',
    name: '🪵 Short Rest',
    callback: async () => plugin.recordShortRest()
  });
}
