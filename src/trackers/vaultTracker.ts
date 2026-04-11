import { TFile } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { processGameEvent } from '../engine/rulesEngine';
import { syncTasksFromFile } from '../engine/taskParser';

export class VaultTracker {
  private modifyTimers = new Map<string, number>();

  constructor(private plugin: RPGEnginePlugin) {}

  register() {
    this.plugin.registerEvent(
      this.plugin.app.vault.on('create', async (file) => {
        if (!(file instanceof TFile) || file.extension !== 'md') return;
        if (!this.plugin.isStartupSettled()) return;
        if (!this.plugin.isStartupSettled()) return;
        await processGameEvent(this.plugin, {
          type: 'note-created',
          timestamp: new Date().toISOString(),
          filePath: file.path
        });
      })
    );

    this.plugin.registerEvent(
      this.plugin.app.vault.on('modify', async (file) => {
        if (!(file instanceof TFile) || file.extension !== 'md') return;
        const existing = this.modifyTimers.get(file.path);
        if (existing) window.clearTimeout(existing);
        const timer = window.setTimeout(async () => {
          this.modifyTimers.delete(file.path);
          const syncResult = await syncTasksFromFile(this.plugin, file, { quiet: true });
          const taskStateChanged = (syncResult.appliedCount + syncResult.reversedCount + syncResult.staleReversedCount) > 0;
          if (!taskStateChanged) {
            await processGameEvent(this.plugin, {
              type: 'note-modified',
              timestamp: new Date().toISOString(),
              filePath: file.path
            });
          }
        }, this.plugin.settings.taskSyncDebounceMs);
        this.modifyTimers.set(file.path, timer);
      })
    );
  }
}
