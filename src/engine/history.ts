import type RPGEnginePlugin from '../main';
import { trimHistory } from './balance';


export function addHistory(plugin: RPGEnginePlugin, type: string, summary: string, delta?: Record<string, number>) {
  plugin.state.history.unshift({
    id: crypto.randomUUID(),
    type,
    timestamp: new Date().toISOString(),
    summary,
    delta
  });

  plugin.state.history = trimHistory(plugin.state.history, plugin.settings.maxHistoryEntries);
}
