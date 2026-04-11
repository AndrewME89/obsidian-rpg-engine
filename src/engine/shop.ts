import type RPGEnginePlugin from '../main';
import { InventoryItem, ShopItemDefinition } from '../types';
import { SHOP_ITEMS } from './definitions';
import { addHistory } from './history';
import { scaleShardReward } from './balance';

export function getShopItems(): ShopItemDefinition[] {
  return SHOP_ITEMS;
}

export function addItemToInventory(plugin: RPGEnginePlugin, item: InventoryItem) {
  if (item.itemType === 'equipment' || item.instanceId) {
    plugin.state.economy.inventory.push(item);
    return;
  }
  const existing = plugin.state.economy.inventory.find(i => i.id === item.id && i.itemType !== 'equipment');
  if (existing) {
    existing.quantity += item.quantity;
  } else {
    plugin.state.economy.inventory.push({ ...item, itemType: item.itemType ?? 'consumable' });
  }
}

export function buyItem(plugin: RPGEnginePlugin, itemId: string): { ok: boolean; message: string } {
  const def = SHOP_ITEMS.find(item => item.id === itemId);
  if (!def) return { ok: false, message: 'Item not found.' };
  if (!plugin.settings.enableShop) return { ok: false, message: 'Coin Purse is disabled in settings.' };

  const goldCost = def.costGold ?? 0;
  const shardCost = def.costShards ?? 0;

  if (plugin.state.economy.gold < goldCost || plugin.state.economy.shards < shardCost) {
    return { ok: false, message: 'Not enough currency.' };
  }

  plugin.state.economy.gold -= goldCost;
  plugin.state.economy.shards -= shardCost;
  plugin.state.counters.shopPurchases += 1;

  addItemToInventory(plugin, {
    id: def.id,
    name: def.name,
    description: def.description,
    effect: def.effect,
    magnitude: def.magnitude,
    quantity: 1,
    statKey: def.statKey,
    itemType: 'consumable'
  });

  addHistory(plugin, 'shop', `Bought ${def.name}`, { gold: -goldCost, shards: -shardCost });
  return { ok: true, message: `Bought ${def.name}.` };
}

export function useItem(plugin: RPGEnginePlugin, itemId: string): { ok: boolean; message: string } {
  const item = plugin.state.economy.inventory.find(i => i.id === itemId && i.quantity > 0 && i.itemType !== 'equipment');
  if (!item) return { ok: false, message: 'You do not have that item.' };

  item.quantity -= 1;
  plugin.state.counters.itemsUsed += 1;

  switch (item.effect) {
    case 'xp-boost':
      plugin.state.progression.activeXpBoostPercent += item.magnitude;
      addHistory(plugin, 'item', `Used ${item.name}`, { xpBoost: item.magnitude });
      break;
    case 'streak-shield':
      plugin.state.streaks.streakShieldCharges += item.magnitude;
      addHistory(plugin, 'item', `Used ${item.name}`, { streakShield: item.magnitude });
      break;
    case 'stat-bonus':
      if (item.statKey) {
        plugin.state.stats[item.statKey] += item.magnitude;
        addHistory(plugin, 'item', `Used ${item.name}`, { [item.statKey]: item.magnitude });
      }
      break;
    case 'shard-grant':
      const shards = scaleShardReward(plugin, item.magnitude);
      plugin.state.economy.shards += shards;
      addHistory(plugin, 'item', `Used ${item.name}`, { shards });
      break;
  }

  plugin.state.economy.inventory = plugin.state.economy.inventory.filter(i => i.quantity > 0);
  return { ok: true, message: `Used ${item.name}.` };
}
