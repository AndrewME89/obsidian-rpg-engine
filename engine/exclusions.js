"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isExcluded = isExcluded;
const obsidian_1 = require("obsidian");
async function isExcluded(plugin, filePath) {
    if (!filePath)
        return false;
    if (plugin.settings.excludedFolders.some(folder => filePath === folder || filePath.startsWith(`${folder}/`))) {
        return true;
    }
    const file = plugin.app.vault.getAbstractFileByPath(filePath);
    if (!(file instanceof obsidian_1.TFile))
        return false;
    const cache = plugin.app.metadataCache.getFileCache(file);
    const tags = new Set();
    cache?.tags?.forEach(t => tags.add(t.tag));
    Object.keys(cache?.frontmatter ?? {}).forEach(() => undefined);
    return plugin.settings.excludedTags.some(tag => tags.has(tag));
}
