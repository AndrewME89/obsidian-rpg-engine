import { normalizePath, TFile } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { PORTRAIT_PRESETS } from '../engine/definitions';

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'];

export function isCustomImageSlot(id: string) {
  return id === 'custom-image';
}

export function isSavedCustomPortraitPresetId(id: string) {
  return id.startsWith('custom-') && id !== 'custom-image';
}

export function createProgressBar(container: HTMLElement, current: number, max: number, label?: string) {
  if (label) {
    container.createEl('div', { text: label, cls: 'rpg-muted' });
  }
  const wrap = container.createDiv({ cls: 'rpg-progress' });
  const fill = wrap.createDiv({ cls: 'rpg-progress-fill' });
  const width = max <= 0 ? 0 : Math.min(100, Math.round((current / max) * 100));
  fill.style.width = `${width}%`;
}

export function titleCase(input: string) {
  return input.charAt(0).toUpperCase() + input.slice(1);
}

export function getPortraitDetails(plugin: RPGEnginePlugin) {
  const allPortraits = plugin.state.customisations.portraits?.length ? plugin.state.customisations.portraits : PORTRAIT_PRESETS;
  const selected = allPortraits.find(p => p.id === plugin.state.profile.portrait.selectedId) ?? allPortraits[0];
  const customUrl = plugin.state.profile.portrait.customImageUrl.trim();
  const isCustomPreset = isSavedCustomPortraitPresetId(selected.id);
  const isCustomImage = isCustomImageSlot(selected.id);
  const isCustom = isCustomPreset || isCustomImage;
  return { selected, customUrl, isCustom, isCustomPreset, isCustomImage, allPortraits };
}

export function resolvePortraitSrc(plugin: RPGEnginePlugin, raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const file = plugin.app.vault.getAbstractFileByPath(normalizePath(value));
  if (file instanceof TFile) {
    return plugin.app.vault.adapter.getResourcePath(file.path);
  }
  return null;
}



export function resolvePortraitPreviewSrc(plugin: RPGEnginePlugin, preset: { id: string; imagePath?: string; }): string | null {
  if (preset.id === 'custom-image') {
    const shouldPreviewActiveCustomImage = plugin.state.profile.portrait.selectedId === 'custom-image';
    return shouldPreviewActiveCustomImage
      ? resolvePortraitSrc(plugin, plugin.state.profile.portrait.customImageUrl)
      : null;
  }
  return preset.imagePath ? resolvePortraitSrc(plugin, preset.imagePath) : null;
}

export function renderPortraitChoiceVisual(container: HTMLElement, plugin: RPGEnginePlugin, preset: { id: string; name: string; imagePath?: string; emoji?: string; }, cls = 'rpg-portrait-option-emoji') {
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


export function getActivePortraitSource(plugin: RPGEnginePlugin): string {
  const details = getPortraitDetails(plugin);
  if (details.isCustomPreset) {
    return details.selected.imagePath?.trim() || details.customUrl;
  }
  if (details.isCustomImage) return details.customUrl;
  if (details.selected.imagePath) return details.selected.imagePath;
  return '';
}

export function applyPortraitFallback(plugin: RPGEnginePlugin) {
  const allPortraits = plugin.state.customisations.portraits?.length ? plugin.state.customisations.portraits : PORTRAIT_PRESETS;
  const remainingCustomPresets = allPortraits.filter(p => isSavedCustomPortraitPresetId(p.id) && !!p.imagePath?.trim());
  const validCustomPreset = remainingCustomPresets.find(p => !!resolvePortraitSrc(plugin, p.imagePath ?? ''));
  if (validCustomPreset) {
    plugin.state.profile.portrait.selectedId = validCustomPreset.id;
    plugin.state.profile.portrait.customImageUrl = validCustomPreset.imagePath?.trim() ?? '';
    return plugin.state.profile.portrait.customImageUrl;
  }

  const currentCustomImage = plugin.state.profile.portrait.customImageUrl.trim();
  if (currentCustomImage && resolvePortraitSrc(plugin, currentCustomImage)) {
    plugin.state.profile.portrait.selectedId = 'custom-image';
    plugin.state.profile.portrait.customImageUrl = currentCustomImage;
    return currentCustomImage;
  }

  const defaultPreset = allPortraits.find(p => p.id === 'scribe') ?? PORTRAIT_PRESETS.find(p => p.id === 'scribe') ?? allPortraits[0] ?? PORTRAIT_PRESETS[0];
  plugin.state.profile.portrait.selectedId = defaultPreset?.id ?? 'scribe';
  plugin.state.profile.portrait.customImageUrl = '';
  return defaultPreset?.imagePath?.trim?.() || '';
}

export function validatePortraitSource(plugin: RPGEnginePlugin, raw: string) {
  const value = raw.trim();
  if (!value) return { ok: false, kind: 'empty' as const, message: 'Add a vault image path or external image URL.' };
  if (/^https?:\/\//i.test(value)) {
    return { ok: true, kind: 'external' as const, message: 'External portrait URL looks valid.', src: value };
  }
  const file = plugin.app.vault.getAbstractFileByPath(normalizePath(value));
  if (!(file instanceof TFile)) {
    return { ok: false, kind: 'missing' as const, message: 'Vault image path not found.' };
  }
  const ext = file.extension.toLowerCase();
  if (!IMAGE_EXTENSIONS.includes(ext)) {
    return { ok: false, kind: 'invalid-type' as const, message: `Unsupported portrait file type: .${ext}` };
  }
  return { ok: true, kind: 'vault' as const, message: 'Vault portrait path found.', src: plugin.app.vault.adapter.getResourcePath(file.path) };
}

function sanitisePortraitBaseName(input: string): string {
  const stripped = input.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
  return stripped || 'portrait';
}

async function ensureFolder(plugin: RPGEnginePlugin, folderPath: string) {
  const clean = normalizePath(folderPath).replace(/^\/+|\/+$/g, '');
  if (!clean) return;
  const existing = plugin.app.vault.getAbstractFileByPath(clean);
  if (!existing) {
    await plugin.app.vault.createFolder(clean);
  }
}

export function validateDroppedPortraitFile(file: File) {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!file.type.startsWith('image/') && !IMAGE_EXTENSIONS.includes(ext)) {
    return { ok: false as const, message: 'Dropped file is not a supported image.' };
  }
  if (!IMAGE_EXTENSIONS.includes(ext)) {
    return { ok: false as const, message: `Unsupported image type: .${ext || 'unknown'}` };
  }
  if (file.size > 8 * 1024 * 1024) {
    return { ok: false as const, message: 'Portrait image is too large. Keep it under 8 MB.' };
  }
  return { ok: true as const, ext };
}

export async function saveDroppedPortraitToVault(plugin: RPGEnginePlugin, file: File) {
  const validation = validateDroppedPortraitFile(file);
  if (!validation.ok) {
    return { ok: false as const, message: validation.message };
  }

  const folder = plugin.settings.portraitDropFolder || 'Assets/Portraits';
  await ensureFolder(plugin, folder);

  const ext = validation.ext;
  const base = sanitisePortraitBaseName(file.name);
  let candidate = normalizePath(`${folder}/${base}.${ext}`);
  let i = 2;
  while (plugin.app.vault.getAbstractFileByPath(candidate)) {
    candidate = normalizePath(`${folder}/${base}-${i}.${ext}`);
    i += 1;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  await plugin.app.vault.createBinary(candidate, bytes);
  const created = plugin.app.vault.getAbstractFileByPath(candidate);
  if (!(created instanceof TFile)) {
    return { ok: false as const, message: 'Portrait image was saved, but could not be reloaded from the vault.' };
  }

  return {
    ok: true as const,
    message: `Portrait imported to ${candidate}.`,
    path: candidate,
    src: plugin.app.vault.adapter.getResourcePath(created.path)
  };
}

export function renderPortrait(container: HTMLElement, plugin: RPGEnginePlugin, overrides?: { source?: string; zoom?: number; focusY?: number; showMeta?: boolean; }) {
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
  } else {
    wrap.createDiv({ cls: 'rpg-portrait-emoji', text: selected.emoji ?? '🖼️' });
    wrap.createEl('div', { cls: 'rpg-portrait-name', text: selected.name });
    wrap.createEl('div', { cls: 'rpg-muted', text: selected.subtitle });
  }

  return wrap;
}
