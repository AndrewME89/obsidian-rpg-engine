import { TFile } from 'obsidian';
import type RPGEnginePlugin from '../main';

export async function isExcluded(plugin: RPGEnginePlugin, filePath?: string): Promise<boolean> {
  if (!filePath) return false;

  if (plugin.settings.excludedFolders.some(folder => filePath === folder || filePath.startsWith(`${folder}/`))) {
    return true;
  }

  const file = plugin.app.vault.getAbstractFileByPath(filePath);
  if (!(file instanceof TFile)) return false;

  const cache = plugin.app.metadataCache.getFileCache(file);
  const tags = new Set<string>();
  cache?.tags?.forEach(t => tags.add(t.tag));
  Object.keys(cache?.frontmatter ?? {}).forEach(() => undefined);

  return plugin.settings.excludedTags.some(tag => tags.has(tag));
}
