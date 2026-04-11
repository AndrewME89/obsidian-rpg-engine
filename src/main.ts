import { Notice, Plugin, TFile, WorkspaceLeaf } from 'obsidian';
import { DEFAULT_SETTINGS, RPGEngineSettings, RPGEngineSettingTab } from './settings';
import { GameState } from './types';
import { createDefaultGameState } from './state/gameState';
import { migrateState } from './state/migrations';
import { normaliseSettings, normaliseState } from './state/normalise';
import { registerCommands } from './commands/commands';
import { VaultTracker } from './trackers/vaultTracker';
import { DashboardView, DASHBOARD_VIEW_TYPE } from './ui/dashboardView';
import { ShopView, SHOP_VIEW_TYPE } from './ui/shopView';
import { ProfileView, PROFILE_VIEW_TYPE } from './ui/profileView';
import { LogbookView, LOGBOOK_VIEW_TYPE } from './ui/logbookView';
import { CharacterCreationModal } from './ui/characterCreationModal';
import { processGameEvent } from './engine/rulesEngine';
import { expireActiveSpellIfNeeded, restoreSpellSlots, syncSpellSlotsToLevel } from './engine/spells';
import { syncAllMarkdownTasks } from './engine/taskParser';
import { addHistory } from './engine/history';

function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default class RPGEnginePlugin extends Plugin {
  settings!: RPGEngineSettings;
  state!: GameState;
  vaultTracker!: VaultTracker;
  pendingShopFocusSection?: 'wallet' | 'inventory' | 'crafting';
  battleTimer: { endAt?: number; durationMinutes: number; label: string } = { durationMinutes: 25, label: 'Battle' };
  private saveChain: Promise<void> = Promise.resolve();
  private startupSettled = false;

  async onload() {
    await this.loadPluginData();

    this.registerView(DASHBOARD_VIEW_TYPE, (leaf: WorkspaceLeaf) => new DashboardView(leaf, this));
    this.registerView(SHOP_VIEW_TYPE, (leaf: WorkspaceLeaf) => new ShopView(leaf, this));
    this.registerView(PROFILE_VIEW_TYPE, (leaf: WorkspaceLeaf) => new ProfileView(leaf, this));
    this.registerView(LOGBOOK_VIEW_TYPE, (leaf: WorkspaceLeaf) => new LogbookView(leaf, this));

    this.addRibbonIcon('swords', 'Open RPG Dashboard', async () => this.activateView('dashboard'));
    this.addRibbonIcon('coins', 'Open RPG Coin Purse', async () => this.activateView('shop'));
    this.addRibbonIcon('user', 'Open RPG Profile', async () => this.activateView('profile'));

    registerCommands(this);
    this.addSettingTab(new RPGEngineSettingTab(this.app, this));

    this.vaultTracker = new VaultTracker(this);
    this.vaultTracker.register();

    this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.refreshAllViews()));
    this.registerEvent(this.app.workspace.on('file-open', () => this.refreshAllViews()));
    this.registerEvent(this.app.metadataCache.on('resolved', () => this.refreshAllViews()));

    void syncAllMarkdownTasks(this, { quiet: true, hydrateOnly: true })
      .then(async () => {
        await this.savePluginData();
        this.refreshAllViews();
      })
      .catch(error => console.error('[RPG Engine] Initial task sync failed', error));

    window.setTimeout(() => this.refreshAllViews(), 300);
    this.app.workspace.onLayoutReady(() => {
      if (!this.state.profile.setupComplete) {
        window.setTimeout(() => new CharacterCreationModal(this, () => this.refreshAllViews(), true).open(), 250);
      }
    });
    window.setTimeout(() => {
      this.startupSettled = true;
    }, Math.max(1500, this.settings.taskSyncDebounceMs * 3));

    this.registerInterval(window.setInterval(() => {
      const hadActiveSpell = !!this.state.magic.activeSpell;
      const changed = expireActiveSpellIfNeeded(this, true);
      if (changed) {
        void this.savePluginData();
      }
      if (hadActiveSpell || changed) {
        this.refreshAllViews();
      }
    }, 15000));

    this.registerInterval(window.setInterval(() => {
      if (this.battleTimer.endAt) {
        if (Date.now() >= this.battleTimer.endAt) {
          this.battleTimer.endAt = undefined;
          new Notice(`${this.battleTimer.label} complete.`);
        }
        this.refreshAllViews();
      }
    }, 1000));
  }


  isStartupSettled() {
    return this.startupSettled;
  }

  async onunload() {
    // Note: do NOT call detachLeavesOfType here — Obsidian guidelines prohibit
    // plugins from detaching leaves on unload. Obsidian handles leaf cleanup.
    await this.savePluginData();
  }

  async loadPluginData() {
    const data = await this.loadData();
    this.settings = normaliseSettings(Object.assign({}, DEFAULT_SETTINGS, data?.settings ?? {}));
    this.state = normaliseState(data?.state ? migrateState(data.state) : createDefaultGameState(), this.settings);
    this.state.exclusions.excludedFolders = [...this.settings.excludedFolders];
    this.state.exclusions.excludedTags = [...this.settings.excludedTags];
    this.state.customisations.races = [...this.settings.availableRaces];
    this.state.customisations.classes = [...this.settings.availableClasses];
    this.state.customisations.titles = [...this.settings.availableTitles];
    this.state.progression.sessionXp = 0;
    this.state.progression.sessionScrollsEarned = 0;
    syncSpellSlotsToLevel(this);
  }

  async savePluginData() {
    this.settings.availableRaces = [...this.state.customisations.races];
    this.settings.availableClasses = [...this.state.customisations.classes];
    this.settings.availableTitles = [...this.state.customisations.titles];
    normaliseSettings(this.settings);
    normaliseState(this.state, this.settings);
    this.saveChain = this.saveChain.catch(() => undefined).then(() => this.saveData({ settings: this.settings, state: this.state }));
    await this.saveChain;
  }

  refreshAllViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(DASHBOARD_VIEW_TYPE)) {
      try { (leaf.view as DashboardView).render(); } catch (error) { console.error('[RPG Engine] Dashboard render failed', error); }
    }
    for (const leaf of this.app.workspace.getLeavesOfType(SHOP_VIEW_TYPE)) {
      try { (leaf.view as ShopView).render(); } catch (error) { console.error('[RPG Engine] Coin Purse render failed', error); }
    }
    for (const leaf of this.app.workspace.getLeavesOfType(PROFILE_VIEW_TYPE)) {
      try { (leaf.view as ProfileView).render(); } catch (error) { console.error('[RPG Engine] Profile render failed', error); }
    }
    for (const leaf of this.app.workspace.getLeavesOfType(LOGBOOK_VIEW_TYPE)) {
      try { (leaf.view as LogbookView).render(); } catch (error) { console.error('[RPG Engine] Logbook render failed', error); }
    }
  }

  async activateView(kind: 'dashboard' | 'shop' | 'profile' | 'logbook', options?: { section?: 'wallet' | 'inventory' | 'crafting' }) {
    const mapping = {
      dashboard: DASHBOARD_VIEW_TYPE,
      shop: SHOP_VIEW_TYPE,
      profile: PROFILE_VIEW_TYPE,
      logbook: LOGBOOK_VIEW_TYPE
    } as const;

    const viewType = mapping[kind];
    if (kind === 'shop' && options?.section) this.pendingShopFocusSection = options.section;
    let leaf = this.app.workspace.getLeavesOfType(viewType)[0];

    if (!leaf) {
      leaf = this.app.workspace.getRightLeaf(false);
      await leaf.setViewState({ type: viewType, active: true });
    }

    this.app.workspace.revealLeaf(leaf);
    this.refreshAllViews();
  }

  getBattleTimerRemainingMs(): number {
    if (!this.battleTimer.endAt) return 0;
    return Math.max(0, this.battleTimer.endAt - Date.now());
  }

  startBattleTimer(durationMinutes: number, label = 'Battle') {
    const safeMinutes = Math.max(1, Math.min(180, Math.floor(durationMinutes || 25)));
    this.battleTimer.durationMinutes = safeMinutes;
    this.battleTimer.label = label;
    this.battleTimer.endAt = Date.now() + safeMinutes * 60_000;
    this.refreshAllViews();
  }

  stopBattleTimer() {
    this.battleTimer.endAt = undefined;
    this.refreshAllViews();
  }

  async recordDailyCheckin() {
    const today = getTodayDateKey();
    if (this.state.progression.lastDailyCheckInDate === today) {
      new Notice('Daily check-in already recorded today.');
      return;
    }

    await processGameEvent(this, {
      type: 'daily-checkin',
      timestamp: new Date().toISOString()
    });
    this.state.progression.lastDailyCheckInDate = today;
    await this.savePluginData();
    this.refreshAllViews();
    new Notice('Daily check-in recorded.');
  }

  async recordShortRest() {
    const restored = restoreSpellSlots(this, 1);
    if (restored > 0) {
      addHistory(this, 'short-rest', 'Completed a Short Rest', { spellSlots: restored });
    }
    await this.savePluginData();
    this.refreshAllViews();
    new Notice(restored > 0 ? 'Recovered 1 Spell Slot.' : 'Spell Slots already full.');
  }

  async completeManualTask(difficulty: number) {
    await processGameEvent(this, {
      type: 'task-completed',
      timestamp: new Date().toISOString(),
      payload: { difficulty }
    });
    new Notice(`Task complete. Difficulty ${difficulty}.`);
  }

  async recalculateActiveNote() {
    const file = this.app.workspace.getActiveFile();
    if (!(file instanceof TFile) || file.extension !== 'md') {
      new Notice('Open a markdown note first.');
      return;
    }

    await processGameEvent(this, {
      type: 'note-scored',
      timestamp: new Date().toISOString(),
      filePath: file.path
    });
    new Notice(`Recalculated note score for ${file.basename}.`);
  }
}
