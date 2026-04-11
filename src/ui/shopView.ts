import { ItemView, Notice, WorkspaceLeaf } from 'obsidian';
import type RPGEnginePlugin from '../main';
import { canCraftRecipe, canUnlockRecipe, craftItem, describeItemEffect, getIngredientDefinitions, getRecipeResultItem, getRecipeUnlockRuleSummary, getRecipes, getIngredientLabel, isRecipeUnlocked, unlockRecipe } from '../engine/crafting';
import { getShardFlowSummary } from '../engine/shards';
import { buyItem, getShopItems, useItem } from '../engine/shop';
import { buySpellScroll, buySpellScrollWithShards, formatSpellEffect, getActiveSpellDefinition, getActiveSpellProgress, getActiveSpellRemaining, getActiveSpellTone, getSpellDefinitions, getSpellDurationLabel, getSpellModeLabel, getSpellSlotSummary } from '../engine/spells';
import { showSpellbookModal } from './spellbookModal';
import { createProgressBar } from './helpers';
import { describeEquipmentEffect, equipItem, getEquippedItems, unequipItem } from '../engine/equipment';

export const SHOP_VIEW_TYPE = 'rpg-shop-view';

export class ShopView extends ItemView {
  constructor(leaf: WorkspaceLeaf, private plugin: RPGEnginePlugin) {
    super(leaf);
  }

  getViewType(): string { return SHOP_VIEW_TYPE; }
  getDisplayText(): string { return 'RPG Coin Purse'; }
  getIcon(): string { return 'coins'; }

  async onOpen() { this.render(); }
  async onClose() {}

  private formatCraftRewards(recipeId: string): string {
    const recipe = getRecipes().find(entry => entry.id === recipeId);
    const rewards = recipe?.craftRewards;
    if (!rewards) return 'No bonus rewards';
    const bits = [
      rewards.xp ? `XP +${rewards.xp}` : '',
      rewards.gold ? `Gold +${rewards.gold}` : '',
      rewards.shards ? `Shards +${rewards.shards}` : ''
    ].filter(Boolean);
    return bits.length > 0 ? bits.join(' • ') : 'No bonus rewards';
  }

  render() {
    const c = this.contentEl;
    c.empty();
    c.addClass('rpg-engine-view');
    c.createEl('h2', { text: 'Coin Purse' });

    const grid = c.createDiv({ cls: 'rpg-engine-grid' });
    const wallet = grid.createDiv({ cls: 'rpg-card' });
    wallet.id = 'rpg-wallet-section';
    wallet.createEl('h3', { text: 'Coin Purse' });
    wallet.createEl('p', { text: `Gold: ${this.plugin.state.economy.gold}` });
    wallet.createEl('p', { text: `Shards: ${this.plugin.state.economy.shards}` });
    wallet.createEl('p', { text: `Spell Scrolls: ${this.plugin.state.economy.spellScrolls}` });
    wallet.createEl('p', { text: getSpellSlotSummary(this.plugin) });
    wallet.createEl('p', { text: `Purchases: ${this.plugin.state.counters.shopPurchases}` });

    const shardPanel = grid.createDiv({ cls: 'rpg-card' });
    shardPanel.createEl('h3', { text: 'Shard Flow' });
    shardPanel.createEl('p', { text: 'Shards are the spicy currency now. They should feel rarer than Gold, but not mythical.', cls: 'rpg-muted' });
    const shardList = shardPanel.createEl('ul', { cls: 'rpg-compact-list' });
    getShardFlowSummary(this.plugin).forEach(line => {
      shardList.createEl('li', { text: line });
    });
    shardPanel.createEl('p', { text: 'Current sinks: recipe unlocks, shard-priced shop items, shard-paid spell scrolls, and shard-grant items/spells.', cls: 'rpg-muted' });

    const spellbook = grid.createDiv({ cls: `rpg-card rpg-spell-hero is-${getActiveSpellTone(this.plugin)}` });
    spellbook.createEl('h3', { text: 'Spellbook' });
    const activeSpell = getActiveSpellDefinition(this.plugin);
    if (activeSpell) {
      const top = spellbook.createDiv({ cls: 'rpg-spell-topline' });
      top.createEl('strong', { text: activeSpell.name });
      top.createDiv({ cls: 'rpg-pill', text: getSpellModeLabel(activeSpell) });
      spellbook.createEl('p', { text: activeSpell.description, cls: 'rpg-muted' });
      const meta = spellbook.createDiv({ cls: 'rpg-spell-meta' });
      meta.createDiv({ cls: 'rpg-pill', text: getSpellSlotSummary(this.plugin) });
      meta.createDiv({ cls: 'rpg-pill', text: getActiveSpellRemaining(this.plugin) });
      const progress = getActiveSpellProgress(this.plugin);
      if (typeof progress === 'number') {
        createProgressBar(spellbook, progress, 100, `${progress}% elapsed`);
      }
      const effects = spellbook.createDiv({ cls: 'rpg-spell-effects' });
      activeSpell.effects.forEach(effect => effects.createDiv({ cls: 'rpg-pill', text: formatSpellEffect(effect) }));
    } else {
      spellbook.createEl('p', { text: 'No active spell.' });
      spellbook.createEl('div', { text: getSpellSlotSummary(this.plugin), cls: 'rpg-muted' });
    }
    const castBtn = spellbook.createEl('button', { text: 'Open Spellbook' });
    castBtn.onclick = () => showSpellbookModal(this.plugin);
    const spellList = spellbook.createDiv({ cls: 'rpg-view-list' });
    getSpellDefinitions(this.plugin).forEach(spell => {
      const spellCard = spellList.createDiv({ cls: 'rpg-spell-card' });
      const top = spellCard.createDiv({ cls: 'rpg-spell-topline' });
      top.createEl('strong', { text: spell.name });
      top.createDiv({ cls: 'rpg-pill is-muted', text: getSpellModeLabel(spell) });
      spellCard.createEl('div', { text: spell.description, cls: 'rpg-muted' });
      const meta = spellCard.createDiv({ cls: 'rpg-spell-meta' });
      meta.createDiv({ cls: 'rpg-pill is-muted', text: `Cost: ${spell.costScrolls} Scroll${spell.costScrolls === 1 ? '' : 's'} · 1 Slot` });
      meta.createDiv({ cls: 'rpg-pill is-muted', text: `Duration: ${getSpellDurationLabel(spell)}` });
      const effects = spellCard.createDiv({ cls: 'rpg-spell-effects' });
      spell.effects.forEach(effect => effects.createDiv({ cls: 'rpg-pill', text: formatSpellEffect(effect) }));
    });
    const scrollActions = spellbook.createDiv({ cls: 'rpg-actions' });
    const scrollBtn = scrollActions.createEl('button', { text: `Buy Spell Scroll (${this.plugin.settings.spellScrollGoldCost} Gold)` });
    scrollBtn.onclick = async () => {
      const result = buySpellScroll(this.plugin);
      new Notice(result.message);
      await this.plugin.savePluginData();
      this.plugin.refreshAllViews();
      this.render();
    };
    const shardScrollBtn = scrollActions.createEl('button', { text: `Buy Spell Scroll (${this.plugin.settings.spellScrollShardCost} Shards)` });
    shardScrollBtn.onclick = async () => {
      const result = buySpellScrollWithShards(this.plugin);
      new Notice(result.message);
      await this.plugin.savePluginData();
      this.plugin.refreshAllViews();
      this.render();
    };

    const shop = grid.createDiv({ cls: 'rpg-card' });
    shop.createEl('h3', { text: 'Shop' });
    getShopItems().forEach(item => {
      const row = shop.createDiv({ cls: 'rpg-item-row' });
      const left = row.createDiv();
      left.createEl('strong', { text: item.name });
      left.createEl('div', { text: item.description, cls: 'rpg-muted' });
      left.createEl('div', { text: `Cost: ${item.costGold ?? 0} Gold / ${item.costShards ?? 0} Shards`, cls: 'rpg-muted' });
      const btn = row.createEl('button', { text: 'Buy' });
      btn.onclick = async () => {
        const result = buyItem(this.plugin, item.id);
        new Notice(result.message);
        await this.plugin.savePluginData();
        this.plugin.refreshAllViews();
        this.render();
      };
    });

    const inventory = grid.createDiv({ cls: 'rpg-card' });
    inventory.id = 'rpg-inventory-section';
    inventory.createEl('h3', { text: 'Inventory' });
    const equipped = getEquippedItems(this.plugin);
    const equippedWrap = inventory.createDiv({ cls: 'rpg-equipped-wrap' });
    equippedWrap.createEl('h4', { text: 'Equipped Items' });
    (['tool', 'trinket', 'attire'] as const).forEach(slot => {
      const row = equippedWrap.createDiv({ cls: 'rpg-item-row' });
      const left = row.createDiv();
      const item = equipped[slot];
      left.createEl('strong', { text: `${slot[0].toUpperCase()}${slot.slice(1)}` });
      left.createEl('div', { text: item ? item.name : 'Nothing equipped', cls: 'rpg-muted' });
      if (item?.equipEffects?.length) {
        left.createEl('div', { text: item.equipEffects.map(effect => describeEquipmentEffect(effect)).join(' • '), cls: 'rpg-muted' });
      }
      const btn = row.createEl('button', { text: item ? 'Unequip' : 'Empty' });
      btn.disabled = !item;
      btn.onclick = async () => {
        const result = unequipItem(this.plugin, slot);
        new Notice(result.message);
        await this.plugin.savePluginData();
        this.plugin.refreshAllViews();
        this.render();
      };
    });
    if (this.plugin.state.economy.inventory.length === 0) {
      inventory.createEl('p', { text: 'Inventory is empty. Tragic.' });
    } else {
      this.plugin.state.economy.inventory.forEach(item => {
        const row = inventory.createDiv({ cls: 'rpg-item-row' });
        const left = row.createDiv();
        left.createEl('strong', { text: `${item.name}${item.itemType === 'equipment' ? '' : ` x${item.quantity}`}` });
        left.createEl('div', { text: item.description, cls: 'rpg-muted' });
        if (item.itemType === 'equipment') {
          left.createEl('div', { text: `${(item.rarity ?? 'common').toUpperCase()} · ${item.slot ?? 'gear'}`, cls: 'rpg-muted' });
          if (item.equipEffects?.length) {
            left.createEl('div', { text: item.equipEffects.map(effect => describeEquipmentEffect(effect)).join(' • '), cls: 'rpg-muted' });
          }
          const isEquipped = Object.values(this.plugin.state.economy.equipped).includes(item.instanceId ?? '');
          const btn = row.createEl('button', { text: isEquipped ? 'Equipped' : 'Equip' });
          btn.disabled = isEquipped;
          btn.onclick = async () => {
            const result = equipItem(this.plugin, item.instanceId ?? '');
            new Notice(result.message);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
          };
        } else {
          const btn = row.createEl('button', { text: 'Use' });
          btn.onclick = async () => {
            const result = useItem(this.plugin, item.id);
            new Notice(result.message);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
            this.render();
          };
        }
      });
    }

    const crafting = grid.createDiv({ cls: 'rpg-card rpg-crafting-card' });
    crafting.id = 'rpg-crafting-section';
    crafting.createEl('h3', { text: 'Crafting' });
    crafting.createEl('p', { text: 'Recipes now have unlock gates, clearer requirements, and actual craft rewards. Revolutionary stuff.', cls: 'rpg-muted' });

    const ingredientWrap = crafting.createDiv({ cls: 'rpg-crafting-ingredients' });
    ingredientWrap.createEl('h4', { text: 'Ingredients' });
    const ingredientGrid = ingredientWrap.createDiv({ cls: 'rpg-ingredient-grid' });
    getIngredientDefinitions().forEach(ingredient => {
      const card = ingredientGrid.createDiv({ cls: 'rpg-ingredient-card' });
      card.createEl('strong', { text: ingredient.name });
      card.createEl('div', { text: `x${this.plugin.state.crafting.ingredients[ingredient.id] ?? 0}`, cls: 'rpg-big-label' });
      card.createEl('div', { text: ingredient.description, cls: 'rpg-muted' });
      card.createEl('div', { text: `${ingredient.rarity.toUpperCase()} · ${ingredient.sourceHint}`, cls: 'rpg-muted' });
    });

    const recipeWrap = crafting.createDiv({ cls: 'rpg-crafting-recipes' });
    recipeWrap.createEl('h4', { text: 'Recipes' });
    getRecipes().forEach(recipe => {
      const row = recipeWrap.createDiv({ cls: 'rpg-recipe-card' });
      const header = row.createDiv({ cls: 'rpg-recipe-header' });
      const titleWrap = header.createDiv();
      titleWrap.createEl('strong', { text: recipe.name });
      titleWrap.createEl('div', { text: recipe.description, cls: 'rpg-muted' });
      titleWrap.createEl('div', { text: `${(recipe.category ?? 'tonic').replace('-', ' ').toUpperCase()} · Tier ${recipe.tier ?? 1}`, cls: 'rpg-muted' });

      const statePill = header.createDiv({ cls: `rpg-pill ${isRecipeUnlocked(this.plugin, recipe.id) ? '' : 'is-muted'}` });
      statePill.setText(isRecipeUnlocked(this.plugin, recipe.id) ? 'Unlocked' : 'Locked');

      row.createEl('div', {
        text: `Ingredients: ${Object.entries(recipe.ingredients).map(([k, v]) => `${getIngredientLabel(k)} x${v}`).join(' • ')}`,
        cls: 'rpg-muted'
      });
      row.createEl('div', { text: `Craft bonus: ${this.formatCraftRewards(recipe.id)}`, cls: 'rpg-muted' });
      row.createEl('div', { text: `Unlock rule: ${getRecipeUnlockRuleSummary(recipe)}`, cls: 'rpg-muted' });

      const resultItem = getRecipeResultItem(recipe.id);
      if (resultItem) {
        const preview = row.createDiv({ cls: 'rpg-recipe-preview' });
        preview.createEl('strong', { text: `Result: ${resultItem.name}` });
        preview.createEl('div', { text: resultItem.description, cls: 'rpg-muted' });
        preview.createEl('div', { text: `Effect: ${describeItemEffect(resultItem)}`, cls: 'rpg-muted' });
      }

      const actionRow = row.createDiv({ cls: 'rpg-actions' });
      if (!isRecipeUnlocked(this.plugin, recipe.id)) {
        const unlockCheck = canUnlockRecipe(this.plugin, recipe.id);
        const unlockBtn = actionRow.createEl('button', { text: recipe.unlockShardsCost ? `Unlock (${recipe.unlockShardsCost} Shards)` : 'Unlock' });
        unlockBtn.disabled = !unlockCheck.ok;
        unlockBtn.onclick = async () => {
          const result = unlockRecipe(this.plugin, recipe.id);
          new Notice(result.message);
          await this.plugin.savePluginData();
          this.plugin.refreshAllViews();
          this.render();
        };
        actionRow.createEl('div', { text: unlockCheck.ok ? 'Ready to unlock.' : unlockCheck.message, cls: 'rpg-muted' });
      }

      const craftCheck = canCraftRecipe(this.plugin, recipe);
      const craftBtn = actionRow.createEl('button', { text: 'Craft' });
      craftBtn.disabled = !craftCheck.ok;
      craftBtn.onclick = async () => {
        const result = craftItem(this.plugin, recipe.id);
        new Notice(result.message);
        await this.plugin.savePluginData();
        this.plugin.refreshAllViews();
        this.render();
      };
      actionRow.createEl('div', { text: craftCheck.ok ? 'Ready to craft.' : craftCheck.message, cls: 'rpg-muted' });
    });

    const focusSection = this.plugin.pendingShopFocusSection;
    if (focusSection) {
      const target = focusSection === 'wallet' ? wallet : focusSection === 'inventory' ? inventory : crafting;
      window.setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
      this.plugin.pendingShopFocusSection = undefined;
    }
  }
}
