import { Modal, Notice, Setting } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { PORTRAIT_PRESETS } from '../engine/definitions';
import { getActivePortraitSource, isSavedCustomPortraitPresetId, renderPortrait, renderPortraitChoiceVisual, saveDroppedPortraitToVault, validatePortraitSource } from './helpers';

export class CharacterCreationModal extends Modal {
  private queuedRerender = false;
  private temp = {
    name: '',
    race: '',
    className: '',
    title: '',
    portrait: {
      selectedId: 'scribe',
      customImageUrl: '',
      zoom: 100,
      focusY: 0
    }
  };

  constructor(
    private plugin: RPGEnginePlugin,
    private onSave?: () => void,
    private firstRun = false
  ) {
    super(plugin.app);
    const activeSource = getActivePortraitSource(plugin);
    this.temp = {
      name: plugin.state.profile.name,
      race: plugin.state.profile.race,
      className: plugin.state.profile.className,
      title: plugin.state.profile.title,
      portrait: {
        selectedId: isSavedCustomPortraitPresetId(plugin.state.profile.portrait.selectedId)
          ? 'custom-image'
          : plugin.state.profile.portrait.selectedId,
        customImageUrl: activeSource || plugin.state.profile.portrait.customImageUrl || '',
        zoom: plugin.state.profile.portrait.zoom,
        focusY: plugin.state.profile.portrait.focusY
      }
    };
  }

  onOpen() {
    this.containerEl.addClass('rpg-character-modal-container');
    this.modalEl.addClass('rpg-character-modal');
    this.display();
  }

  requestDisplay() {
    if (this.queuedRerender) return;
    this.queuedRerender = true;
    window.requestAnimationFrame(() => {
      this.queuedRerender = false;
      this.display();
    });
  }

  private async importDroppedPortrait(file?: File | null) {
    if (!file) return;
    const result = await saveDroppedPortraitToVault(this.plugin, file);
    if (!result.ok) {
      new Notice(result.message);
      return;
    }
    this.temp.portrait.customImageUrl = result.path;
    this.temp.portrait.selectedId = 'custom-image';
    this.requestDisplay();
    new Notice(result.message);
  }

  private async persist() {
    if (!this.temp.name.trim()) {
      new Notice('Give your character a name.');
      return;
    }

    if (this.temp.portrait.selectedId === 'custom-image') {
      const checked = validatePortraitSource(this.plugin, this.temp.portrait.customImageUrl);
      if (!checked.ok) {
        new Notice(checked.message);
        return;
      }
    }

    this.plugin.state.profile.name = this.temp.name.trim();
    this.plugin.state.profile.race = this.temp.race;
    this.plugin.state.profile.className = this.temp.className;
    this.plugin.state.profile.title = this.temp.title;
    this.plugin.state.profile.portrait.selectedId = this.temp.portrait.selectedId;
    this.plugin.state.profile.portrait.customImageUrl = this.temp.portrait.customImageUrl.trim();
    this.plugin.state.profile.portrait.zoom = this.temp.portrait.zoom;
    this.plugin.state.profile.portrait.focusY = this.temp.portrait.focusY;
    this.plugin.state.profile.setupComplete = true;

    await this.plugin.savePluginData();
    this.plugin.refreshAllViews();
    this.onSave?.();
    this.close();
    new Notice(this.firstRun ? 'Character created.' : 'Character updated.');
  }

  display() {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl('h2', { text: this.firstRun ? 'Create Your Character' : 'Edit Character' });
    contentEl.createEl('p', {
      cls: 'rpg-muted',
      text: this.firstRun
        ? 'Set your character name, identity, and portrait to start the vault adventure.'
        : 'Update your character identity and portrait.'
    });

    const top = contentEl.createDiv({ cls: 'rpg-character-modal-top' });
    top.style.display = 'grid';
    top.style.gridTemplateColumns = 'minmax(0, 1fr) minmax(0, 1fr)';
    top.style.gap = '1rem';
    top.style.alignItems = 'start';

    const previewCol = top.createDiv({ cls: 'rpg-character-modal-preview-col' });
    previewCol.style.display = 'grid';
    previewCol.style.alignContent = 'start';
    previewCol.style.gap = '0.65rem';

    const formCol = top.createDiv({ cls: 'rpg-character-modal-form-col' });
    formCol.style.display = 'grid';
    formCol.style.alignContent = 'start';
    formCol.style.gap = '0.65rem';

    previewCol.createEl('h3', { text: 'Preview' });
    formCol.createEl('h3', { text: 'Details' });

    const summary = previewCol.createDiv({ cls: 'rpg-card rpg-character-preview-card' });
    renderPortrait(summary, this.plugin, {
      source: this.temp.portrait.selectedId === 'custom-image' ? this.temp.portrait.customImageUrl : undefined,
      zoom: this.temp.portrait.zoom,
      focusY: this.temp.portrait.focusY,
      showMeta: true
    });

    const summaryText = summary.createDiv({ cls: 'rpg-profile-summary rpg-character-preview-summary' });
    const previewParts = [
      this.temp.name.trim() || 'Unnamed Adventurer',
      this.temp.race || 'Race',
      this.temp.className || 'Class',
      this.temp.title || 'Background'
    ];
    summaryText.createEl('p', {
      cls: 'rpg-character-preview-inline',
      text: previewParts.join(' | ')
    });

    formCol.createEl('label', { text: 'Name', cls: 'rpg-field-label' });
    const nameInput = formCol.createEl('input', {
      type: 'text',
      value: this.temp.name,
      placeholder: 'Andrew the Checkbox Goblin'
    });
    nameInput.addClass('rpg-input');
    nameInput.oninput = () => { this.temp.name = nameInput.value; };
    nameInput.onchange = () => { this.temp.name = nameInput.value; this.requestDisplay(); };
    nameInput.onblur = () => { this.temp.name = nameInput.value; this.requestDisplay(); };

    const selectRow = formCol.createDiv({ cls: 'rpg-character-modal-grid' });
    selectRow.style.display = 'grid';
    selectRow.style.gridTemplateColumns = 'repeat(3, minmax(0, 1fr))';
    selectRow.style.gap = '0.65rem';

    const makeSelect = (container: HTMLElement, label: string, options: string[], current: string, onChange: (value: string) => void) => {
      const wrap = container.createDiv();
      wrap.createEl('label', { text: label, cls: 'rpg-field-label' });
      const select = wrap.createEl('select');
      select.addClass('rpg-input');
      options.forEach(option => {
        const opt = select.createEl('option', { text: option, value: option });
        opt.selected = option === current;
      });
      select.onchange = () => {
        onChange(select.value);
        this.requestDisplay();
      };
    };

    makeSelect(selectRow, 'Race', this.plugin.state.customisations.races, this.temp.race, value => { this.temp.race = value; });
    makeSelect(selectRow, 'Class', this.plugin.state.customisations.classes, this.temp.className, value => { this.temp.className = value; });
    makeSelect(selectRow, 'Background', this.plugin.state.customisations.titles, this.temp.title, value => { this.temp.title = value; });

    const framingSection = formCol.createDiv({ cls: 'rpg-slider-card' });
    framingSection.style.padding = '0.8rem 0.9rem';
    framingSection.style.display = 'grid';
    framingSection.style.gap = '0.35rem';

    const framingHeading = framingSection.createDiv();
    framingHeading.style.display = 'flex';
    framingHeading.style.alignItems = 'center';
    framingHeading.style.gap = '0.35rem';
    framingHeading.style.marginBottom = '-0.1rem';
    framingHeading.createEl('label', { text: 'Framing', cls: 'rpg-field-label' });
    const framingHelp = framingHeading.createSpan({ text: '?' });
    framingHelp.setAttr('title', 'Adjust zoom and vertical focus for the portrait.');
    framingHelp.setAttr('aria-label', 'Adjust zoom and vertical focus for the portrait.');
    framingHelp.style.cursor = 'help';
    framingHelp.style.display = 'inline-flex';
    framingHelp.style.alignItems = 'center';
    framingHelp.style.justifyContent = 'center';
    framingHelp.style.width = '1rem';
    framingHelp.style.height = '1rem';
    framingHelp.style.border = '1px solid var(--background-modifier-border)';
    framingHelp.style.borderRadius = '999px';
    framingHelp.style.fontSize = '0.75rem';
    framingHelp.style.opacity = '0.9';

    const sliderLabels = framingSection.createDiv();
    sliderLabels.style.display = 'grid';
    sliderLabels.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
    sliderLabels.style.gap = '0.75rem';
    sliderLabels.style.marginTop = '0';
    sliderLabels.createEl('div', { text: 'Zoom', cls: 'rpg-field-label' });
    sliderLabels.createEl('div', { text: 'Focus', cls: 'rpg-field-label' });

    const sliders = framingSection.createDiv({ cls: 'rpg-character-slider-grid' });
    sliders.style.display = 'grid';
    sliders.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
    sliders.style.gap = '0.75rem';
    sliders.style.marginTop = '0';
    sliders.style.alignItems = 'center';

    const zoomWrap = sliders.createDiv({ cls: 'rpg-slider-card' });
    zoomWrap.style.padding = '0.2rem 0.35rem 0';
    const zoomSetting = new Setting(zoomWrap)
      .addSlider(slider => slider
        .setLimits(50, 200, 5)
        .setValue(this.temp.portrait.zoom)
        .onChange(value => {
          this.temp.portrait.zoom = value;
          this.requestDisplay();
        }));
    zoomSetting.settingEl.addClass('rpg-compact-setting');
    zoomSetting.setDesc('');
    zoomSetting.settingEl.querySelector('.setting-item-info')?.remove();
    const zoomControl = zoomSetting.settingEl.querySelector('.setting-item-control') as HTMLElement | null;
    if (zoomControl) {
      zoomControl.style.width = '100%';
      zoomControl.style.justifyContent = 'center';
    }
    const zoomSliderEl = zoomSetting.settingEl.querySelector('input[type="range"]') as HTMLInputElement | null;
    if (zoomSliderEl) zoomSliderEl.style.width = '100%';

    const focusWrap = sliders.createDiv({ cls: 'rpg-slider-card' });
    focusWrap.style.padding = '0.2rem 0.35rem 0';
    const focusSetting = new Setting(focusWrap)
      .addSlider(slider => slider
        .setLimits(-50, 50, 5)
        .setValue(this.temp.portrait.focusY)
        .onChange(value => {
          this.temp.portrait.focusY = value;
          this.requestDisplay();
        }));
    focusSetting.settingEl.addClass('rpg-compact-setting');
    focusSetting.setDesc('');
    focusSetting.settingEl.querySelector('.setting-item-info')?.remove();
    const focusControl = focusSetting.settingEl.querySelector('.setting-item-control') as HTMLElement | null;
    if (focusControl) {
      focusControl.style.width = '100%';
      focusControl.style.justifyContent = 'center';
    }
    const focusSliderEl = focusSetting.settingEl.querySelector('input[type="range"]') as HTMLInputElement | null;
    if (focusSliderEl) focusSliderEl.style.width = '100%';

    const framingActions = framingSection.createDiv({ cls: 'rpg-actions rpg-character-framing-actions' });
    framingActions.style.marginTop = '0';
    const resetBtn = framingActions.createEl('button', { text: 'Reset Framing' });
    resetBtn.onclick = () => {
      this.temp.portrait.zoom = 100;
      this.temp.portrait.focusY = 0;
      this.requestDisplay();
    };

    const customSection = contentEl.createDiv({ cls: 'rpg-character-custom-section' });
    customSection.style.display = 'grid';
    customSection.style.gridTemplateColumns = 'minmax(0, 1fr) minmax(280px, 0.95fr)';
    customSection.style.gap = '0.75rem';
    customSection.style.alignItems = 'start';

    const pathColumn = customSection.createDiv({ cls: 'rpg-character-path-column' });
    pathColumn.style.display = 'grid';
    pathColumn.style.gap = '0.3rem';
    const customHeading = pathColumn.createDiv({ cls: 'rpg-field-label rpg-section-heading rpg-character-custom-heading' });
    customHeading.style.display = 'flex';
    customHeading.style.alignItems = 'center';
    customHeading.style.gap = '0.35rem';
    customHeading.style.marginTop = '0';
    customHeading.createSpan({ text: 'Custom image URL or vault image path' });
    const status = customHeading.createSpan({
      cls: 'rpg-character-path-status',
      text: ''
    });

    const pathRow = pathColumn.createDiv({ cls: 'rpg-inline-edit rpg-inline-edit--two' });
    const pathInput = pathRow.createEl('input', {
      type: 'text',
      value: this.temp.portrait.customImageUrl,
      placeholder: 'https://... or Assets/Portraits/my-character.png'
    });
    pathInput.addClass('rpg-input');

    const updatePathStatus = () => {
      const value = pathInput.value.trim();
      if (!value) {
        status.className = 'rpg-character-path-status';
        status.setText('');
        status.setAttr('aria-label', 'No portrait source entered');
        return;
      }

      const checked = validatePortraitSource(this.plugin, value);
      const isError = !checked.ok;
      status.className = `rpg-character-path-status ${isError ? 'is-error' : 'is-success'}`;
      status.setText(isError ? '✖' : '✔');
      status.setAttr('aria-label', isError ? checked.message : 'Portrait source ready');
    };

    pathInput.oninput = () => {
      this.temp.portrait.customImageUrl = pathInput.value;
      updatePathStatus();
    };
    const useCustomBtn = pathRow.createEl('button', { text: 'Use', cls: 'mod-cta' });
    useCustomBtn.onclick = () => {
      const checked = validatePortraitSource(this.plugin, pathInput.value.trim());
      if (!checked.ok) {
        updatePathStatus();
        new Notice(checked.message);
        return;
      }
      this.temp.portrait.customImageUrl = pathInput.value.trim();
      this.temp.portrait.selectedId = 'custom-image';
      updatePathStatus();
      this.requestDisplay();
    };

    const dropColumn = customSection.createDiv({ cls: 'rpg-character-drop-column' });
    dropColumn.style.display = 'grid';
    dropColumn.style.gap = '0.2rem';
    dropColumn.style.marginTop = '-0.55rem';
    const dropHeading = dropColumn.createDiv({ cls: 'rpg-field-label rpg-section-heading' });
    dropHeading.style.marginTop = '0';
    dropHeading.setText('Drag-and-Drop');

    const dropZone = dropColumn.createDiv({ cls: 'rpg-portrait-dropzone' });
    dropZone.style.minHeight = '0';
    dropZone.style.padding = '0.55rem 0.75rem';
    dropZone.createEl('strong', { text: 'Drop portrait image here' });
    const dropHint = dropZone.createEl('div', { text: 'PNG, JPG, GIF, WEBP, or SVG · up to 8 MB', cls: 'rpg-muted' });
    dropHint.style.marginTop = '0.15rem';
    dropHint.style.marginBottom = '0.15rem';
    const pickBtn = dropZone.createEl('button', { text: 'Choose Image File' });
    pickBtn.style.marginTop = '0.1rem';
    const hiddenPicker = dropZone.createEl('input', { type: 'file' });
    hiddenPicker.addClass('rpg-hidden-input');
    hiddenPicker.accept = 'image/png,image/jpeg,image/jpg,image/gif,image/webp,image/svg+xml';
    pickBtn.onclick = () => hiddenPicker.click();
    hiddenPicker.onchange = async () => {
      const file = hiddenPicker.files?.[0];
      await this.importDroppedPortrait(file);
      hiddenPicker.value = '';
    };
    updatePathStatus();

    const dragOn = () => dropZone.addClass('is-dragging');
    const dragOff = () => dropZone.removeClass('is-dragging');
    dropZone.ondragenter = event => { event.preventDefault(); dragOn(); };
    dropZone.ondragover = event => { event.preventDefault(); dragOn(); };
    dropZone.ondragleave = event => { event.preventDefault(); dragOff(); };
    dropZone.ondrop = async event => {
      event.preventDefault();
      dragOff();
      await this.importDroppedPortrait(event.dataTransfer?.files?.[0]);
    };

    contentEl.createEl('label', { text: 'Portrait Presets', cls: 'rpg-field-label rpg-section-heading' });
    const portraitGrid = contentEl.createDiv({ cls: 'rpg-portrait-grid rpg-character-preset-grid' });
    PORTRAIT_PRESETS.forEach(preset => {
      const card = portraitGrid.createDiv({ cls: `rpg-portrait-option ${preset.id === this.temp.portrait.selectedId ? 'is-selected' : ''}` });
      const presetForRender = preset.id === 'custom-image'
        ? { ...preset, imagePath: this.temp.portrait.selectedId === 'custom-image' ? this.temp.portrait.customImageUrl : undefined }
        : preset;
      renderPortraitChoiceVisual(card, this.plugin, presetForRender);
      card.createEl('strong', { text: preset.name });
      card.createEl('div', { cls: 'rpg-muted', text: preset.subtitle });
      card.onclick = () => {
        this.temp.portrait.selectedId = preset.id;
        this.requestDisplay();
      };
    });

    const footer = contentEl.createDiv({ cls: 'modal-button-container' });
    const cancelBtn = footer.createEl('button', { text: this.firstRun ? 'Skip for now' : 'Cancel' });
    cancelBtn.onclick = () => this.close();
    const saveBtn = footer.createEl('button', { text: this.firstRun ? 'Create Character' : 'Save Changes', cls: 'mod-cta' });
    saveBtn.onclick = async () => this.persist();
  }
}
