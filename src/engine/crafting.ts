import type RPGEnginePlugin from '../main';
import { CraftRewardMap, IngredientDefinition, InventoryItem, RecipeDefinition, RewardSource } from '../types';
import { INGREDIENTS, RECIPES, SHOP_ITEMS } from './definitions';
import { addItemToInventory } from './shop';
import { addHistory } from './history';
import { applyXp } from './progression';
import { scaleGoldReward, scaleShardReward } from './balance';
import { getPerkRewardBonus } from './perks';
import { getFeatRewardBonus } from './feats';
import { applyEquipmentRewardModifiers } from './equipment';

export function getIngredientDefinitions(): IngredientDefinition[] {
  return INGREDIENTS;
}

export function getRecipes(): RecipeDefinition[] {
  return RECIPES;
}

export function getIngredientLabel(ingredientId: string): string {
  return INGREDIENTS.find(ingredient => ingredient.id === ingredientId)?.name ?? ingredientId;
}

export function getRecipeResultItem(recipeId: string): InventoryItem | undefined {
  const result = SHOP_ITEMS.find(item => item.id === RECIPES.find(recipe => recipe.id === recipeId)?.resultItemId);
  if (!result) return undefined;
  return {
    id: result.id,
    name: result.name,
    description: result.description,
    effect: result.effect,
    magnitude: result.magnitude,
    quantity: 1,
    statKey: result.statKey
  };
}

export function describeItemEffect(item: InventoryItem | undefined): string {
  if (!item) return 'Unknown result effect.';
  switch (item.effect) {
    case 'xp-boost':
      return `Applies a ${item.magnitude}% XP boost.`;
    case 'streak-shield':
      return `Grants ${item.magnitude} Streak Shield charge${item.magnitude === 1 ? '' : 's'}.`;
    case 'stat-bonus':
      return `Grants +${item.magnitude} ${item.statKey ?? 'stat'} when used.`;
    case 'shard-grant':
      return `Grants ${item.magnitude} Shards when used.`;
    default:
      return item.description;
  }
}

type IngredientDropContext = {
  source: RewardSource | 'daily-checkin';
  difficulty?: number;
  score?: number;
};

function addIngredient(plugin: RPGEnginePlugin, ingredientId: string, amount = 1) {
  plugin.state.crafting.ingredients[ingredientId] = (plugin.state.crafting.ingredients[ingredientId] ?? 0) + amount;
}

export function awardIngredientsForEvent(plugin: RPGEnginePlugin, context: IngredientDropContext): Record<string, number> {
  const awarded: Record<string, number> = {};
  const grant = (ingredientId: string, amount = 1) => {
    addIngredient(plugin, ingredientId, amount);
    awarded[ingredientId] = (awarded[ingredientId] ?? 0) + amount;
  };

  switch (context.source) {
    case 'note-created':
      grant('ink', 1);
      if ((plugin.state.counters.notesCreated + plugin.state.counters.notesModified) % 3 === 2) grant('thread', 1);
      break;
    case 'note-modified':
      grant('ink', 1);
      break;
    case 'note-score':
      grant('crystal', (context.score ?? 0) >= plugin.settings.noteScoreShardHighThreshold ? 2 : 1);
      if ((context.score ?? 0) >= plugin.settings.noteScoreShardThreshold) grant('ink', 1);
      break;
    case 'daily-checkin':
      grant('thread', 1);
      if (plugin.state.streaks.daily > 0 && plugin.state.streaks.daily % 7 === 0) grant('ember', 1);
      break;
    case 'task': {
      const difficulty = Math.max(1, Math.min(3, Number(context.difficulty ?? 1)));
      if (difficulty === 1) {
        grant('thread', 1);
      } else if (difficulty === 2) {
        grant('thread', 1);
        grant('crystal', 1);
      } else {
        grant('ember', 1);
        grant('crystal', 1);
        if ((plugin.state.counters.tasksCompleted + 1) % 2 === 0) grant('thread', 1);
      }
      break;
    }
  }

  return awarded;
}

export function isRecipeUnlocked(plugin: RPGEnginePlugin, recipeId: string): boolean {
  return plugin.state.crafting.recipesUnlocked.includes(recipeId);
}

function getRecipeUnlockRuleText(recipe: RecipeDefinition): string {
  const bits = [`Tier ${recipe.tier ?? 1}`, `Level ${recipe.unlockLevel ?? 1}`];
  if (recipe.unlockItemsCrafted) bits.push(`${recipe.unlockItemsCrafted} items crafted`);
  if (recipe.unlockShardsCost) bits.push(`${recipe.unlockShardsCost} Shards`);
  return bits.join(' · ');
}

export function getRecipeUnlockRuleSummary(recipe: RecipeDefinition): string {
  return getRecipeUnlockRuleText(recipe);
}

export function canUnlockRecipe(plugin: RPGEnginePlugin, recipeId: string): { ok: boolean; message: string } {
  const recipe = RECIPES.find(r => r.id === recipeId);
  if (!recipe) return { ok: false, message: 'Recipe not found.' };
  if (isRecipeUnlocked(plugin, recipeId)) return { ok: false, message: 'Recipe is already unlocked.' };

  const unlockLevel = recipe.unlockLevel ?? 1;
  const unlockShardsCost = recipe.unlockShardsCost ?? 0;
  const unlockItemsCrafted = recipe.unlockItemsCrafted ?? 0;

  if (plugin.state.profile.level < unlockLevel) {
    return { ok: false, message: `Requires level ${unlockLevel}.` };
  }
  if (plugin.state.counters.itemsCrafted < unlockItemsCrafted) {
    return { ok: false, message: `Requires ${unlockItemsCrafted} crafted item${unlockItemsCrafted === 1 ? '' : 's'}.` };
  }
  if (plugin.state.economy.shards < unlockShardsCost) {
    return { ok: false, message: `Requires ${unlockShardsCost} Shards.` };
  }

  return { ok: true, message: `Ready to unlock ${recipe.name}.` };
}

export function unlockRecipe(plugin: RPGEnginePlugin, recipeId: string): { ok: boolean; message: string } {
  const recipe = RECIPES.find(r => r.id === recipeId);
  if (!recipe) return { ok: false, message: 'Recipe not found.' };

  const unlockCheck = canUnlockRecipe(plugin, recipeId);
  if (!unlockCheck.ok) return unlockCheck;

  const shardCost = recipe.unlockShardsCost ?? 0;
  plugin.state.economy.shards -= shardCost;
  plugin.state.crafting.recipesUnlocked.push(recipeId);
  addHistory(plugin, 'craft-unlock', `Unlocked recipe: ${recipe.name}`, { shards: -shardCost });
  return { ok: true, message: `Unlocked ${recipe.name}.` };
}

export function canCraftRecipe(plugin: RPGEnginePlugin, recipe: RecipeDefinition): { ok: boolean; message: string } {
  if (!isRecipeUnlocked(plugin, recipe.id)) {
    return { ok: false, message: 'Recipe is locked.' };
  }

  for (const [ingredient, amount] of Object.entries(recipe.ingredients)) {
    if ((plugin.state.crafting.ingredients[ingredient] ?? 0) < amount) {
      return { ok: false, message: `Not enough ${getIngredientLabel(ingredient)}.` };
    }
  }

  return { ok: true, message: `Ready to craft ${recipe.name}.` };
}

function applyCraftRewards(plugin: RPGEnginePlugin, rewards: CraftRewardMap | undefined): Record<string, number> {
  const delta: Record<string, number> = {};
  const baseXp = rewards?.xp ?? 0;
  const baseGold = rewards?.gold ?? 0;
  const baseShards = rewards?.shards ?? 0;
  const perkXp = getPerkRewardBonus(plugin, 'xp', 'crafting');
  const perkGold = getPerkRewardBonus(plugin, 'gold', 'crafting');
  const perkShards = getPerkRewardBonus(plugin, 'shards', 'crafting');
  const featXp = getFeatRewardBonus(plugin, 'xp', 'crafting');
  const featGold = getFeatRewardBonus(plugin, 'gold', 'crafting');
  const featShards = getFeatRewardBonus(plugin, 'shards', 'crafting');

  if (baseXp + perkXp + featXp > 0) {
    const xpApplied = applyXp(plugin, baseXp + perkXp + featXp);
    delta.xp = xpApplied;
  }
  if (baseGold + perkGold + featGold > 0) {
    const gold = scaleGoldReward(plugin, baseGold + perkGold + featGold);
    plugin.state.economy.gold += gold;
    delta.gold = gold;
  }
  if (baseShards + perkShards + featShards > 0) {
    const shards = scaleShardReward(plugin, baseShards + perkShards + featShards);
    plugin.state.economy.shards += shards;
    delta.shards = shards;
  }

  return delta;
}

export function craftItem(plugin: RPGEnginePlugin, recipeId: string): { ok: boolean; message: string } {
  const recipe = RECIPES.find(r => r.id === recipeId);
  if (!recipe) return { ok: false, message: 'Recipe not found.' };

  const craftCheck = canCraftRecipe(plugin, recipe);
  if (!craftCheck.ok) return craftCheck;

  const ingredientDelta: Record<string, number> = {};
  for (const [ingredient, amount] of Object.entries(recipe.ingredients)) {
    plugin.state.crafting.ingredients[ingredient] -= amount;
    ingredientDelta[ingredient] = -amount;
  }

  const result = SHOP_ITEMS.find(item => item.id === recipe.resultItemId);
  if (!result) return { ok: false, message: 'Recipe result item missing.' };

  addItemToInventory(plugin, {
    id: result.id,
    name: result.name,
    description: result.description,
    effect: result.effect,
    magnitude: result.magnitude,
    quantity: 1,
    statKey: result.statKey
  });

  const rewardDelta = applyCraftRewards(plugin, recipe.craftRewards);
  plugin.state.counters.itemsCrafted += 1;
  addHistory(plugin, 'craft', `Crafted ${result.name} via ${recipe.name}`, {
    ...ingredientDelta,
    itemCrafted: 1,
    ...rewardDelta
  });

  const rewardBits = [
    rewardDelta.xp ? `+${rewardDelta.xp} XP` : '',
    rewardDelta.gold ? `+${rewardDelta.gold} Gold` : '',
    rewardDelta.shards ? `+${rewardDelta.shards} Shards` : ''
  ].filter(Boolean).join(', ');

  return { ok: true, message: rewardBits ? `Crafted ${result.name}. ${rewardBits}.` : `Crafted ${result.name}.` };
}
