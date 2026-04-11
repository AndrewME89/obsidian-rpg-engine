"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateAndStoreNoteScore = calculateAndStoreNoteScore;
const history_1 = require("./history");
async function calculateAndStoreNoteScore(plugin, file) {
    const content = await plugin.app.vault.cachedRead(file);
    const cache = plugin.app.metadataCache.getFileCache(file);
    const headings = cache?.headings?.length ?? 0;
    const tasks = (content.match(/^- \[[x ]\] /gim) ?? []).length;
    const outlinks = cache?.links?.length ?? 0;
    const inlinks = plugin.app.metadataCache.getBacklinksForFile(file)?.data.size ?? 0;
    const hasFrontmatter = Boolean(cache?.frontmatter);
    const prior = plugin.state.noteScores[file.path];
    const revisions = (prior?.revisionScore ?? 0) / 3 + 1;
    const lengthScore = Math.min(30, Math.floor(content.length / 200));
    const linkScore = Math.min(25, inlinks * 3 + outlinks * 2);
    const metadataScore = hasFrontmatter ? 15 : 0;
    const revisionScore = Math.min(15, Math.floor(revisions) * 3);
    const headingScore = Math.min(10, headings * 2);
    const taskScore = Math.min(5, tasks);
    const score = {
        filePath: file.path,
        lengthScore,
        linkScore,
        metadataScore,
        revisionScore,
        headingScore,
        taskScore,
        totalScore: lengthScore + linkScore + metadataScore + revisionScore + headingScore + taskScore,
        updatedAt: new Date().toISOString()
    };
    plugin.state.noteScores[file.path] = score;
    (0, history_1.addHistory)(plugin, 'score', `Recalculated note score for ${file.basename}`, { score: score.totalScore });
    return score;
}
