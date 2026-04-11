"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIngredientDefinitions = getIngredientDefinitions;
exports.getRecipes = getRecipes;
exports.getIngredientLabel = getIngredientLabel;
exports.getRecipeResultItem = getRecipeResultItem;
exports.describeItemEffect = describeItemEffect;
exports.awardIngredientsForEvent = awardIngredientsForEvent;
exports.isRecipeUnlocked = isRecipeUnlocked;
exports.getRecipeUnlockRuleSummary = getRecipeUnlockRuleSummary;
exports.canUnlockRecipe = canUnlockRecipe;
exports.unlockRecipe = unlockRecipe;
exports.canCraftRecipe = canCraftRecipe;
exports.craftItem = craftItem;
const definitions_1 = require("./definitions");
const shop_1 = require("./shop");
const history_1 = require("./history");
const progression_1 = require("./progression");
const balance_1 = require("./balance");
const perks_1 = require("./perks");
const feats_1 = require("./feats");
function getIngredientDefinitions() {
    return definitions_1.INGREDIENTS;
}
function getRecipes() {
    return definitions_1.RECIPES;
}
function getIngredientLabel(ingredientId) {
    return definitions_1.INGREDIENTS.find(ingredient => ingredient.id === ingredientId)?.name ?? ingredientId;
}
function getRecipeResultItem(recipeId) {
    const result = definitions_1.SHOP_ITEMS.find(item => item.id === definitions_1.RECIPES.find(recipe => recipe.id === recipeId)?.resultItemId);
    if (!result)
        return undefined;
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
function describeItemEffect(item) {
    if (!item)
        return 'Unknown result effect.';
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
function addIngredient(plugin, ingredientId, amount = 1) {
    plugin.state.crafting.ingredients[ingredientId] = (plugin.state.crafting.ingredients[ingredientId] ?? 0) + amount;
}
function awardIngredientsForEvent(plugin, context) {
    const awarded = {};
    const grant = (ingredientId, amount = 1) => {
        addIngredient(plugin, ingredientId, amount);
        awarded[ingredientId] = (awarded[ingredientId] ?? 0) + amount;
    };
    switch (context.source) {
        case 'note-created':
            grant('ink', 1);
            if ((plugin.state.counters.notesCreated + plugin.state.counters.notesModified) % 3 === 2)
                grant('thread', 1);
            break;
        case 'note-modified':
            grant('ink', 1);
            break;
        case 'note-score':
            grant('crystal', (context.score ?? 0) >= plugin.settings.noteScoreShardHighThreshold ? 2 : 1);
            if ((context.score ?? 0) >= plugin.settings.noteScoreShardThreshold)
                grant('ink', 1);
            break;
        case 'daily-checkin':
            grant('thread', 1);
            if (plugin.state.streaks.daily > 0 && plugin.state.streaks.daily % 7 === 0)
                grant('ember', 1);
            break;
        case 'task': {
            const difficulty = Math.max(1, Math.min(3, Number(context.difficulty ?? 1)));
            if (difficulty === 1) {
                grant('thread', 1);
            }
            else if (difficulty === 2) {
                grant('thread', 1);
                grant('crystal', 1);
            }
            else {
                grant('ember', 1);
                grant('crystal', 1);
                if ((plugin.state.counters.tasksCompleted + 1) % 2 === 0)
                    grant('thread', 1);
            }
            break;
        }
    }
    return awarded;
}
function isRecipeUnlocked(plugin, recipeId) {
    return plugin.state.crafting.recipesUnlocked.includes(recipeId);
}
function getRecipeUnlockRuleText(recipe) {
    const bits = [`Tier ${recipe.tier ?? 1}`, `Level ${recipe.unlockLevel ?? 1}`];
    if (recipe.unlockItemsCrafted)
        bits.push(`${recipe.unlockItemsCrafted} items crafted`);
    if (recipe.unlockShardsCost)
        bits.push(`${recipe.unlockShardsCost} Shards`);
    return bits.join(' · ');
}
function getRecipeUnlockRuleSummary(recipe) {
    return getRecipeUnlockRuleText(recipe);
}
function canUnlockRecipe(plugin, recipeId) {
    const recipe = definitions_1.RECIPES.find(r => r.id === recipeId);
    if (!recipe)
        return { ok: false, message: 'Recipe not found.' };
    if (isRecipeUnlocked(plugin, recipeId))
        return { ok: false, message: 'Recipe is already unlocked.' };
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
function unlockRecipe(plugin, recipeId) {
    const recipe = definitions_1.RECIPES.find(r => r.id === recipeId);
    if (!recipe)
        return { ok: false, message: 'Recipe not found.' };
    const unlockCheck = canUnlockRecipe(plugin, recipeId);
    if (!unlockCheck.ok)
        return unlockCheck;
    const shardCost = recipe.unlockShardsCost ?? 0;
    plugin.state.economy.shards -= shardCost;
    plugin.state.crafting.recipesUnlocked.push(recipeId);
    (0, history_1.addHistory)(plugin, 'craft-unlock', `Unlocked recipe: ${recipe.name}`, { shards: -shardCost });
    return { ok: true, message: `Unlocked ${recipe.name}.` };
}
function canCraftRecipe(plugin, recipe) {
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
function applyCraftRewards(plugin, rewards) {
    const delta = {};
    const baseXp = rewards?.xp ?? 0;
    const baseGold = rewards?.gold ?? 0;
    const baseShards = rewards?.shards ?? 0;
    const perkXp = (0, perks_1.getPerkRewardBonus)(plugin, 'xp', 'crafting');
    const perkGold = (0, perks_1.getPerkRewardBonus)(plugin, 'gold', 'crafting');
    const perkShards = (0, perks_1.getPerkRewardBonus)(plugin, 'shards', 'crafting');
    const featXp = (0, feats_1.getFeatRewardBonus)(plugin, 'xp', 'crafting');
    const featGold = (0, feats_1.getFeatRewardBonus)(plugin, 'gold', 'crafting');
    const featShards = (0, feats_1.getFeatRewardBonus)(plugin, 'shards', 'crafting');
    if (baseXp + perkXp + featXp > 0) {
        const xpApplied = (0, progression_1.applyXp)(plugin, baseXp + perkXp + featXp);
        delta.xp = xpApplied;
    }
    if (baseGold + perkGold + featGold > 0) {
        const gold = (0, balance_1.scaleGoldReward)(plugin, baseGold + perkGold + featGold);
        plugin.state.economy.gold += gold;
        delta.gold = gold;
    }
    if (baseShards + perkShards + featShards > 0) {
        const shards = (0, balance_1.scaleShardReward)(plugin, baseShards + perkShards + featShards);
        plugin.state.economy.shards += shards;
        delta.shards = shards;
    }
    return delta;
}
function craftItem(plugin, recipeId) {
    const recipe = definitions_1.RECIPES.find(r => r.id === recipeId);
    if (!recipe)
        return { ok: false, message: 'Recipe not found.' };
    const craftCheck = canCraftRecipe(plugin, recipe);
    if (!craftCheck.ok)
        return craftCheck;
    const ingredientDelta = {};
    for (const [ingredient, amount] of Object.entries(recipe.ingredients)) {
        plugin.state.crafting.ingredients[ingredient] -= amount;
        ingredientDelta[ingredient] = -amount;
    }
    const result = definitions_1.SHOP_ITEMS.find(item => item.id === recipe.resultItemId);
    if (!result)
        return { ok: false, message: 'Recipe result item missing.' };
    (0, shop_1.addItemToInventory)(plugin, {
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
    (0, history_1.addHistory)(plugin, 'craft', `Crafted ${result.name} via ${recipe.name}`, {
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
