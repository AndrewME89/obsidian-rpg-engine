"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createProgressBar = createProgressBar;
exports.titleCase = titleCase;
exports.getPortraitDetails = getPortraitDetails;
exports.resolvePortraitSrc = resolvePortraitSrc;
exports.resolvePortraitPreviewSrc = resolvePortraitPreviewSrc;
exports.renderPortraitChoiceVisual = renderPortraitChoiceVisual;
exports.validatePortraitSource = validatePortraitSource;
exports.validateDroppedPortraitFile = validateDroppedPortraitFile;
exports.saveDroppedPortraitToVault = saveDroppedPortraitToVault;
exports.renderPortrait = renderPortrait;
const obsidian_1 = require("obsidian");
const definitions_1 = require("../engine/definitions");
const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'];
function createProgressBar(container, current, max, label) {
    if (label) {
        container.createEl('div', { text: label, cls: 'rpg-muted' });
    }
    const wrap = container.createDiv({ cls: 'rpg-progress' });
    const fill = wrap.createDiv({ cls: 'rpg-progress-fill' });
    const width = max <= 0 ? 0 : Math.min(100, Math.round((current / max) * 100));
    fill.style.width = `${width}%`;
}
function titleCase(input) {
    return input.charAt(0).toUpperCase() + input.slice(1);
}
function getPortraitDetails(plugin) {
    const allPortraits = plugin.state.customisations.portraits?.length ? plugin.state.customisations.portraits : definitions_1.PORTRAIT_PRESETS;
    const selected = allPortraits.find(p => p.id === plugin.state.profile.portrait.selectedId) ?? allPortraits[0];
    const customUrl = plugin.state.profile.portrait.customImageUrl.trim();
    const isBuiltIn = ['scribe', 'ranger', 'bard', 'knight', 'rogue'].includes(selected.id);
    const isCustom = customUrl.length > 0 && !isBuiltIn;
    return { selected, customUrl, isCustom, allPortraits };
}
function resolvePortraitSrc(plugin, raw) {
    const value = raw.trim();
    if (!value)
        return null;
    if (/^https?:\/\//i.test(value))
        return value;
    const file = plugin.app.vault.getAbstractFileByPath((0, obsidian_1.normalizePath)(value));
    if (file instanceof obsidian_1.TFile) {
        return plugin.app.vault.adapter.getResourcePath(file.path);
    }
    return null;
}
function resolvePortraitPreviewSrc(plugin, preset) {
    if (preset.id == 'custom-image') {
        return resolvePortraitSrc(plugin, plugin.state.profile.portrait.customImageUrl);
    }
    return preset.imagePath ? resolvePortraitSrc(plugin, preset.imagePath) : null;
}
function renderPortraitChoiceVisual(container, plugin, preset, cls = 'rpg-portrait-option-emoji') {
    const imageSrc = resolvePortraitPreviewSrc(plugin, preset);
    if (imageSrc) {
        const img = container.createEl('img', { cls: `${cls} rpg-portrait-choice-thumb` });
        img.src = imageSrc;
        img.alt = preset.name;
        img.onerror = () => {
            img.remove();
            container.createDiv({ cls, text: preset.emoji ?? '🖼️' });
        };
        return img;
    }
    return container.createDiv({ cls, text: preset.emoji ?? '🖼️' });
}
function validatePortraitSource(plugin, raw) {
    const value = raw.trim();
    if (!value)
        return { ok: false, kind: 'empty', message: 'Add a vault image path or external image URL.' };
    if (/^https?:\/\//i.test(value)) {
        return { ok: true, kind: 'external', message: 'External portrait URL looks valid.', src: value };
    }
    const file = plugin.app.vault.getAbstractFileByPath((0, obsidian_1.normalizePath)(value));
    if (!(file instanceof obsidian_1.TFile)) {
        return { ok: false, kind: 'missing', message: 'Vault image path not found.' };
    }
    const ext = file.extension.toLowerCase();
    if (!IMAGE_EXTENSIONS.includes(ext)) {
        return { ok: false, kind: 'invalid-type', message: `Unsupported portrait file type: .${ext}` };
    }
    return { ok: true, kind: 'vault', message: 'Vault portrait path found.', src: plugin.app.vault.adapter.getResourcePath(file.path) };
}
function sanitisePortraitBaseName(input) {
    const stripped = input.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
    return stripped || 'portrait';
}
async function ensureFolder(plugin, folderPath) {
    const clean = (0, obsidian_1.normalizePath)(folderPath).replace(/^\/+|\/+$/g, '');
    if (!clean)
        return;
    const existing = plugin.app.vault.getAbstractFileByPath(clean);
    if (!existing) {
        await plugin.app.vault.createFolder(clean);
    }
}
function validateDroppedPortraitFile(file) {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!file.type.startsWith('image/') && !IMAGE_EXTENSIONS.includes(ext)) {
        return { ok: false, message: 'Dropped file is not a supported image.' };
    }
    if (!IMAGE_EXTENSIONS.includes(ext)) {
        return { ok: false, message: `Unsupported image type: .${ext || 'unknown'}` };
    }
    if (file.size > 8 * 1024 * 1024) {
        return { ok: false, message: 'Portrait image is too large. Keep it under 8 MB.' };
    }
    return { ok: true, ext };
}
async function saveDroppedPortraitToVault(plugin, file) {
    const validation = validateDroppedPortraitFile(file);
    if (!validation.ok) {
        return { ok: false, message: validation.message };
    }
    const folder = plugin.settings.portraitDropFolder || 'Assets/Portraits';
    await ensureFolder(plugin, folder);
    const ext = validation.ext;
    const base = sanitisePortraitBaseName(file.name);
    let candidate = (0, obsidian_1.normalizePath)(`${folder}/${base}.${ext}`);
    let i = 2;
    while (plugin.app.vault.getAbstractFileByPath(candidate)) {
        candidate = (0, obsidian_1.normalizePath)(`${folder}/${base}-${i}.${ext}`);
        i += 1;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    await plugin.app.vault.createBinary(candidate, bytes);
    const created = plugin.app.vault.getAbstractFileByPath(candidate);
    if (!(created instanceof obsidian_1.TFile)) {
        return { ok: false, message: 'Portrait image was saved, but could not be reloaded from the vault.' };
    }
    return {
        ok: true,
        message: `Portrait imported to ${candidate}.`,
        path: candidate,
        src: plugin.app.vault.adapter.getResourcePath(created.path)
    };
}
function renderPortrait(container, plugin, overrides) {
    const { selected, customUrl, isCustom } = getPortraitDetails(plugin);
    const wrap = container.createDiv({ cls: 'rpg-portrait-card' });
    const directImage = selected.imagePath ? resolvePortraitSrc(plugin, selected.imagePath) : null;
    const source = overrides?.source ?? (isCustom ? customUrl : (selected.imagePath ?? ''));
    const resolvedOverride = source ? resolvePortraitSrc(plugin, source) : null;
    const customImage = isCustom ? resolvePortraitSrc(plugin, customUrl) : null;
    const imageSrc = resolvedOverride ?? customImage ?? directImage;
    const zoom = overrides?.zoom ?? plugin.state.profile.portrait.zoom ?? 100;
    const focusY = overrides?.focusY ?? plugin.state.profile.portrait.focusY ?? 0;
    if (imageSrc) {
        const frame = wrap.createDiv({ cls: 'rpg-portrait-image-frame' });
        const img = frame.createEl('img', { cls: 'rpg-portrait-image' });
        img.src = imageSrc;
        img.alt = plugin.state.profile.name;
        img.style.transform = `scale(${zoom / 100})`;
        img.style.objectPosition = `50% ${50 + focusY}%`;
        img.onerror = () => {
            wrap.empty();
            wrap.createDiv({ cls: 'rpg-portrait-emoji', text: selected.emoji ?? '🖼️' });
            wrap.createEl('div', { cls: 'rpg-muted', text: 'Portrait preview failed. Check the URL or vault path.' });
        };
        if (overrides?.showMeta) {
            wrap.createEl('div', { cls: 'rpg-muted', text: `Zoom ${zoom}% · Focus ${focusY > 0 ? '+' : ''}${focusY}%` });
        }
    }
    else {
        wrap.createDiv({ cls: 'rpg-portrait-emoji', text: selected.emoji ?? '🖼️' });
        wrap.createEl('div', { cls: 'rpg-portrait-name', text: selected.name });
        wrap.createEl('div', { cls: 'rpg-muted', text: selected.subtitle });
    }
    return wrap;
}
