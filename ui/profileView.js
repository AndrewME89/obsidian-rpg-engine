"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProfileView = exports.PROFILE_VIEW_TYPE = void 0;
const obsidian_1 = require("obsidian");
const definitions_1 = require("../engine/definitions");
const helpers_1 = require("./helpers");
const equipment_1 = require("../engine/equipment");
const feats_1 = require("../engine/feats");
exports.PROFILE_VIEW_TYPE = 'rpg-profile-view';
class ProfileView extends obsidian_1.ItemView {
    constructor(leaf, plugin) {
        super(leaf);
        this.plugin = plugin;
    }
    getViewType() { return exports.PROFILE_VIEW_TYPE; }
    getDisplayText() { return 'RPG Profile'; }
    getIcon() { return 'user'; }
    async onOpen() { this.render(); }
    async onClose() { }
    addCustomOption(kind, value) {
        const clean = value.trim();
        if (!clean)
            return;
        const existing = this.plugin.state.customisations[kind];
        if (!existing.some(item => item.toLowerCase() === clean.toLowerCase())) {
            existing.push(clean);
            existing.sort((a, b) => a.localeCompare(b));
        }
        if (kind === 'races')
            this.plugin.state.profile.race = clean;
        if (kind === 'classes')
            this.plugin.state.profile.className = clean;
        if (kind === 'titles')
            this.plugin.state.profile.title = clean;
    }
    render() {
        const c = this.contentEl;
        c.empty();
        c.addClass('rpg-engine-view');
        c.createEl('h2', { text: 'Character Profile' });
        const grid = c.createDiv({ cls: 'rpg-engine-grid' });
        const effectiveStats = (0, equipment_1.getEffectiveStats)(this.plugin);
        const equippedItems = (0, equipment_1.getEquippedItems)(this.plugin);
        const overview = grid.createDiv({ cls: 'rpg-card' });
        const hero = overview.createDiv({ cls: 'rpg-profile-top' });
        (0, helpers_1.renderPortrait)(hero, this.plugin);
        const heroText = hero.createDiv({ cls: 'rpg-profile-summary' });
        heroText.createEl('h3', { text: this.plugin.state.profile.name });
        heroText.createEl('p', { text: `${this.plugin.state.profile.race} ${this.plugin.state.profile.className}` });
        heroText.createEl('p', { text: this.plugin.state.profile.title });
        heroText.createEl('p', { text: `Level ${this.plugin.state.profile.level}` });
        (0, helpers_1.createProgressBar)(heroText, this.plugin.state.profile.xp, this.plugin.state.profile.xpToNext, `${this.plugin.state.profile.xp}/${this.plugin.state.profile.xpToNext} XP`);
        const equipment = grid.createDiv({ cls: 'rpg-card' });
        equipment.createEl('h3', { text: 'Equipped Items' });
        ['tool', 'trinket', 'attire'].forEach(slot => {
            const item = equippedItems[slot];
            const row = equipment.createDiv({ cls: 'rpg-item-row' });
            const left = row.createDiv();
            left.createEl('strong', { text: `${slot[0].toUpperCase()}${slot.slice(1)}` });
            left.createEl('div', { text: item ? item.name : 'Nothing equipped', cls: 'rpg-muted' });
            if (item?.equipEffects?.length) {
                left.createEl('div', { text: item.equipEffects.map(effect => (0, equipment_1.describeEquipmentEffect)(effect)).join(' • '), cls: 'rpg-muted' });
            }
            const btn = row.createEl('button', { text: item ? 'Unequip' : 'Empty' });
            btn.disabled = !item;
            btn.onclick = async () => {
                const result = (0, equipment_1.unequipItem)(this.plugin, slot);
                new obsidian_1.Notice(result.message);
                await this.plugin.savePluginData();
                this.plugin.refreshAllViews();
                this.render();
            };
        });
        const statPreview = equipment.createDiv({ cls: 'rpg-view-list' });
        Object.entries(effectiveStats).forEach(([key, value]) => {
            statPreview.createEl('div', { text: `${(0, helpers_1.titleCase)(key)}: ${value}`, cls: 'rpg-muted' });
        });
        const editor = grid.createDiv({ cls: 'rpg-card' });
        editor.createEl('h3', { text: 'Customise Character' });
        const nameInput = editor.createEl('input', { type: 'text', value: this.plugin.state.profile.name });
        nameInput.addClass('rpg-input');
        nameInput.onchange = async () => {
            this.plugin.state.profile.name = nameInput.value.trim() || this.plugin.state.profile.name;
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
        };
        const selectWithAdd = (label, current, options, onSelect, onAdd) => {
            editor.createEl('label', { text: label, cls: 'rpg-field-label' });
            const row = editor.createDiv({ cls: 'rpg-inline-edit' });
            const select = row.createEl('select');
            select.addClass('rpg-input');
            options.forEach(option => {
                const opt = select.createEl('option', { text: option, value: option });
                opt.selected = option === current;
            });
            select.onchange = async () => onSelect(select.value);
            const custom = row.createEl('input', { type: 'text', placeholder: `Add custom ${label.toLowerCase()}` });
            custom.addClass('rpg-input');
            const btn = row.createEl('button', { text: 'Add' });
            btn.onclick = async () => {
                await onAdd(custom.value);
                custom.value = '';
            };
        };
        selectWithAdd('Race', this.plugin.state.profile.race, this.plugin.state.customisations.races, async (value) => {
            this.plugin.state.profile.race = value;
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
        }, async (value) => {
            this.addCustomOption('races', value);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
        });
        selectWithAdd('Class', this.plugin.state.profile.className, this.plugin.state.customisations.classes, async (value) => {
            this.plugin.state.profile.className = value;
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
        }, async (value) => {
            this.addCustomOption('classes', value);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
        });
        selectWithAdd('Title', this.plugin.state.profile.title, this.plugin.state.customisations.titles, async (value) => {
            this.plugin.state.profile.title = value;
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
        }, async (value) => {
            this.addCustomOption('titles', value);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
        });
        const portrait = grid.createDiv({ cls: 'rpg-card' });
        portrait.createEl('h3', { text: 'Character Art' });
        portrait.createEl('p', { text: 'Pick a preset portrait, use a vault image path, or an external image URL.', cls: 'rpg-muted' });
        const portraitGrid = portrait.createDiv({ cls: 'rpg-portrait-grid' });
        const portraitOptions = this.plugin.state.customisations.portraits?.length ? this.plugin.state.customisations.portraits : definitions_1.PORTRAIT_PRESETS;
        portraitOptions.forEach(preset => {
            const card = portraitGrid.createDiv({ cls: `rpg-portrait-option ${preset.id === this.plugin.state.profile.portrait.selectedId ? 'is-selected' : ''}` });
            (0, helpers_1.renderPortraitChoiceVisual)(card, this.plugin, preset);
            card.createEl('strong', { text: preset.name });
            card.createEl('div', { cls: 'rpg-muted', text: preset.subtitle });
            card.onclick = async () => {
                this.plugin.state.profile.portrait.selectedId = preset.id;
                if (preset.imagePath)
                    this.plugin.state.profile.portrait.customImageUrl = preset.imagePath;
                await this.plugin.savePluginData();
                this.plugin.refreshAllViews();
                this.render();
            };
        });
        portrait.createEl('label', { text: 'Custom image URL or vault image path', cls: 'rpg-field-label' });
        const dropZone = portrait.createDiv({ cls: 'rpg-portrait-dropzone' });
        dropZone.createEl('strong', { text: 'Drop portrait image here' });
        dropZone.createEl('div', { text: `Stored in: ${this.plugin.settings.portraitDropFolder}`, cls: 'rpg-muted' });
        dropZone.createEl('div', { text: 'PNG, JPG, GIF, WEBP, or SVG · up to 8 MB', cls: 'rpg-muted' });
        const pickBtn = dropZone.createEl('button', { text: 'Choose Image File' });
        const hiddenPicker = dropZone.createEl('input', { type: 'file' });
        hiddenPicker.addClass('rpg-hidden-input');
        hiddenPicker.accept = 'image/png,image/jpeg,image/jpg,image/gif,image/webp,image/svg+xml';
        let validation;
        let previewCard;
        let refreshPortraitPreview = () => { };
        const importDroppedPortrait = async (file) => {
            if (!file)
                return;
            const result = await (0, helpers_1.saveDroppedPortraitToVault)(this.plugin, file);
            if (!result.ok) {
                new obsidian_1.Notice(result.message);
                return;
            }
            this.plugin.state.profile.portrait.customImageUrl = result.path;
            this.plugin.state.profile.portrait.selectedId = 'custom-image';
            urlInput.value = result.path;
            refreshPortraitPreview();
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
            new obsidian_1.Notice(result.message);
        };
        pickBtn.onclick = () => hiddenPicker.click();
        hiddenPicker.onchange = async () => {
            const file = hiddenPicker.files?.[0];
            await importDroppedPortrait(file);
            hiddenPicker.value = '';
        };
        const dragOn = () => dropZone.addClass('is-dragging');
        const dragOff = () => dropZone.removeClass('is-dragging');
        dropZone.ondragenter = event => {
            event.preventDefault();
            dragOn();
        };
        dropZone.ondragover = event => {
            event.preventDefault();
            dragOn();
        };
        dropZone.ondragleave = event => {
            event.preventDefault();
            const related = event.relatedTarget;
            if (!(related instanceof Node) || !dropZone.contains(related)) {
                dragOff();
            }
        };
        dropZone.ondrop = async (event) => {
            event.preventDefault();
            dragOff();
            const file = event.dataTransfer?.files?.[0];
            await importDroppedPortrait(file);
        };
        const urlRow = portrait.createDiv({ cls: 'rpg-inline-edit' });
        const urlInput = urlRow.createEl('input', {
            type: 'text',
            value: this.plugin.state.profile.portrait.customImageUrl,
            placeholder: 'https://... or Assets/Portraits/my-character.png'
        });
        urlInput.addClass('rpg-input');
        const savePortraitBtn = urlRow.createEl('button', { text: 'Use Custom Portrait' });
        validation = portrait.createDiv({ cls: 'rpg-muted' });
        previewCard = portrait.createDiv({ cls: 'rpg-portrait-preview-wrap' });
        refreshPortraitPreview = () => {
            const checked = (0, helpers_1.validatePortraitSource)(this.plugin, urlInput.value);
            validation.setText(checked.message);
            validation.toggleClass('is-error', !checked.ok);
            validation.toggleClass('is-success', checked.ok);
            previewCard.empty();
            if (checked.ok) {
                (0, helpers_1.renderPortrait)(previewCard, this.plugin, {
                    source: urlInput.value.trim(),
                    zoom: this.plugin.state.profile.portrait.zoom,
                    focusY: this.plugin.state.profile.portrait.focusY,
                    showMeta: true
                });
            }
        };
        urlInput.oninput = () => refreshPortraitPreview();
        savePortraitBtn.onclick = async () => {
            const checked = (0, helpers_1.validatePortraitSource)(this.plugin, urlInput.value);
            if (!checked.ok) {
                new obsidian_1.Notice(checked.message);
                return;
            }
            const nextPortraitPath = urlInput.value.trim();
            this.plugin.state.profile.portrait.customImageUrl = nextPortraitPath;
            if (this.plugin.state.profile.portrait.selectedId.startsWith('custom-')) {
                const selectedPreset = this.plugin.state.customisations.portraits.find(p => p.id === this.plugin.state.profile.portrait.selectedId);
                if (selectedPreset)
                    selectedPreset.imagePath = nextPortraitPath;
            }
            else {
                this.plugin.state.profile.portrait.selectedId = 'custom-image';
            }
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
            new obsidian_1.Notice('Custom portrait saved.');
        };
        portrait.createEl('label', { text: 'Portrait zoom', cls: 'rpg-field-label' });
        const zoomSetting = new obsidian_1.Setting(portrait)
            .setDesc('Scale the portrait inside the frame for tighter crops or a looser fit.')
            .addSlider(slider => slider
            .setLimits(50, 200, 5)
            .setValue(this.plugin.state.profile.portrait.zoom)
            .setDynamicTooltip()
            .onChange(async (value) => {
            this.plugin.state.profile.portrait.zoom = value;
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            refreshPortraitPreview();
        }));
        zoomSetting.settingEl.addClass('rpg-compact-setting');
        portrait.createEl('label', { text: 'Portrait vertical focus', cls: 'rpg-field-label' });
        const focusSetting = new obsidian_1.Setting(portrait)
            .setDesc('Nudge the portrait up or down inside the frame.')
            .addSlider(slider => slider
            .setLimits(-50, 50, 5)
            .setValue(this.plugin.state.profile.portrait.focusY)
            .setDynamicTooltip()
            .onChange(async (value) => {
            this.plugin.state.profile.portrait.focusY = value;
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            refreshPortraitPreview();
        }));
        focusSetting.settingEl.addClass('rpg-compact-setting');
        const presetActions = portrait.createDiv({ cls: 'rpg-button-row' });
        const savePresetBtn = presetActions.createEl('button', { text: 'Save as Portrait Preset' });
        const resetFrameBtn = presetActions.createEl('button', { text: 'Reset Framing' });
        resetFrameBtn.onclick = async () => {
            this.plugin.state.profile.portrait.zoom = 100;
            this.plugin.state.profile.portrait.focusY = 0;
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
            new obsidian_1.Notice('Portrait framing reset.');
        };
        savePresetBtn.onclick = async () => {
            const path = urlInput.value.trim();
            const checked = (0, helpers_1.validatePortraitSource)(this.plugin, path);
            if (!checked.ok) {
                new obsidian_1.Notice(checked.message);
                return;
            }
            const duplicate = this.plugin.state.customisations.portraits.find(p => (p.imagePath ?? '').trim() === path);
            if (duplicate) {
                this.plugin.state.profile.portrait.selectedId = duplicate.id;
                this.plugin.state.profile.portrait.customImageUrl = path;
                await this.plugin.savePluginData();
                this.plugin.refreshAllViews();
                this.render();
                new obsidian_1.Notice('That portrait preset already exists. Switched to it instead.');
                return;
            }
            const id = `custom-${Date.now()}`;
            this.plugin.state.customisations.portraits.push({
                id,
                name: `Custom Portrait ${this.plugin.state.customisations.portraits.filter(p => p.id.startsWith('custom-')).length + 1}`,
                subtitle: 'Saved custom portrait preset',
                sourceType: /^https?:\/\//i.test(path) ? 'external' : 'vault',
                imagePath: path,
                emoji: '🖼️'
            });
            this.plugin.state.profile.portrait.selectedId = id;
            this.plugin.state.profile.portrait.customImageUrl = path;
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
            new obsidian_1.Notice('Saved custom portrait preset.');
        };
        const selectedCustomPreset = this.plugin.state.customisations.portraits.find(p => p.id === this.plugin.state.profile.portrait.selectedId && p.id.startsWith('custom-'));
        if (selectedCustomPreset) {
            const selectedActions = portrait.createDiv({ cls: 'rpg-selected-preset-actions' });
            selectedActions.createEl('label', { text: 'Selected custom preset', cls: 'rpg-field-label' });
            const renameRow = selectedActions.createDiv({ cls: 'rpg-inline-edit' });
            const renameInput = renameRow.createEl('input', { type: 'text', value: selectedCustomPreset.name, placeholder: 'Rename preset' });
            renameInput.addClass('rpg-input');
            const renameBtn = renameRow.createEl('button', { text: 'Rename Selected Preset' });
            renameBtn.onclick = async () => {
                const next = renameInput.value.trim();
                if (!next) {
                    new obsidian_1.Notice('Enter a name for the portrait preset.');
                    return;
                }
                const clash = this.plugin.state.customisations.portraits.find(p => p.id !== selectedCustomPreset.id && p.name.trim().toLowerCase() === next.toLowerCase());
                if (clash) {
                    new obsidian_1.Notice('A portrait preset with that name already exists.');
                    return;
                }
                selectedCustomPreset.name = next;
                await this.plugin.savePluginData();
                this.plugin.refreshAllViews();
                this.render();
                new obsidian_1.Notice('Portrait preset renamed.');
            };
            const removeBtn = selectedActions.createEl('button', { text: 'Remove Selected Preset' });
            removeBtn.onclick = async () => {
                this.plugin.state.customisations.portraits = this.plugin.state.customisations.portraits.filter(p => p.id !== selectedCustomPreset.id);
                this.plugin.state.profile.portrait.selectedId = 'scribe';
                this.plugin.state.profile.portrait.customImageUrl = '';
                await this.plugin.savePluginData();
                this.plugin.refreshAllViews();
                this.render();
                new obsidian_1.Notice('Selected portrait preset removed.');
            };
        }
        const customPresets = this.plugin.state.customisations.portraits.filter(p => p.id.startsWith('custom-'));
        if (customPresets.length) {
            const manage = portrait.createDiv({ cls: 'rpg-preset-manager' });
            manage.createEl('label', { text: 'Saved custom portrait presets', cls: 'rpg-field-label' });
            customPresets.forEach(preset => {
                const row = manage.createDiv({ cls: `rpg-preset-row ${this.plugin.state.profile.portrait.selectedId === preset.id ? 'is-selected' : ''}` });
                const left = row.createDiv({ cls: 'rpg-preset-meta' });
                (0, helpers_1.renderPortraitChoiceVisual)(left, this.plugin, preset, 'rpg-preset-thumb');
                const labels = left.createDiv();
                labels.createEl('strong', { text: preset.name });
                labels.createEl('div', { text: preset.subtitle, cls: 'rpg-muted' });
                const controls = row.createDiv({ cls: 'rpg-button-row' });
                const renameBtn = controls.createEl('button', { text: 'Rename' });
                const useBtn = controls.createEl('button', { text: 'Use' });
                const delBtn = controls.createEl('button', { text: 'Delete' });
                renameBtn.onclick = async () => {
                    const next = window.prompt('Rename portrait preset', preset.name)?.trim();
                    if (!next)
                        return;
                    const clash = this.plugin.state.customisations.portraits.find(p => p.id !== preset.id && p.name.trim().toLowerCase() === next.toLowerCase());
                    if (clash) {
                        new obsidian_1.Notice('A portrait preset with that name already exists.');
                        return;
                    }
                    preset.name = next;
                    await this.plugin.savePluginData();
                    this.plugin.refreshAllViews();
                    this.render();
                    new obsidian_1.Notice('Portrait preset renamed.');
                };
                useBtn.onclick = async () => {
                    this.plugin.state.profile.portrait.selectedId = preset.id;
                    this.plugin.state.profile.portrait.customImageUrl = preset.imagePath ?? '';
                    urlInput.value = preset.imagePath ?? '';
                    refreshPortraitPreview();
                    await this.plugin.savePluginData();
                    this.plugin.refreshAllViews();
                    this.render();
                };
                delBtn.onclick = async () => {
                    this.plugin.state.customisations.portraits = this.plugin.state.customisations.portraits.filter(p => p.id !== preset.id);
                    if (this.plugin.state.profile.portrait.selectedId === preset.id) {
                        this.plugin.state.profile.portrait.selectedId = 'scribe';
                        this.plugin.state.profile.portrait.customImageUrl = '';
                        urlInput.value = '';
                        refreshPortraitPreview();
                    }
                    await this.plugin.savePluginData();
                    this.plugin.refreshAllViews();
                    this.render();
                    new obsidian_1.Notice('Portrait preset removed.');
                };
            });
        }
        refreshPortraitPreview();
        const feats = grid.createDiv({ cls: 'rpg-card' });
        feats.createEl('h3', { text: 'Feats' });
        feats.createEl('p', { text: `Feat Points Available: ${this.plugin.state.profile.featPoints}` });
        if (!this.plugin.state.profile.featsChosen.length) {
            feats.createEl('p', { text: 'No feats chosen yet.' });
        }
        else {
            const grouped = (0, feats_1.getAvailableFeatsGrouped)(this.plugin);
            for (const [category, entries] of Object.entries(grouped)) {
                const chosen = entries.filter(entry => this.plugin.state.profile.featsChosen.includes(entry.id));
                if (!chosen.length)
                    continue;
                feats.createEl('strong', { text: (0, feats_1.getFeatCategoryLabel)(category) });
                chosen.forEach(feat => {
                    feats.createEl('div', { text: feat.name, cls: 'rpg-tight' });
                    feats.createEl('p', { text: feat.description, cls: 'rpg-muted' });
                });
            }
        }
        const stats = grid.createDiv({ cls: 'rpg-card' });
        stats.createEl('h3', { text: 'Stats' });
        Object.entries(this.plugin.state.stats).forEach(([key, value]) => {
            const effective = effectiveStats[key];
            const row = stats.createDiv({ cls: 'rpg-stat-row' });
            row.createSpan({ text: (0, helpers_1.titleCase)(key) });
            row.createSpan({ text: effective !== value ? `${effective} (${value} base)` : String(value) });
        });
    }
}
exports.ProfileView = ProfileView;
