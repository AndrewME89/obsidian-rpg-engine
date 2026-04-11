"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EQUIPMENT_DEFINITIONS = void 0;
exports.getEquipmentDefinitions = getEquipmentDefinitions;
exports.createEquipmentDrop = createEquipmentDrop;
exports.tryAwardD3Loot = tryAwardD3Loot;
exports.getEquipmentByInstance = getEquipmentByInstance;
exports.getEquippedItems = getEquippedItems;
exports.equipItem = equipItem;
exports.unequipItem = unequipItem;
exports.describeEquipmentEffect = describeEquipmentEffect;
exports.getEffectiveStatValue = getEffectiveStatValue;
exports.getEffectiveStats = getEffectiveStats;
exports.applyEquipmentRewardModifiers = applyEquipmentRewardModifiers;
exports.getEquipmentSpellSlotRestoreBonus = getEquipmentSpellSlotRestoreBonus;
const history_1 = require("./history");
const feats_1 = require("./feats");
exports.EQUIPMENT_DEFINITIONS = [
    {
        id: 'quill-of-focus',
        name: 'Quill of Focus',
        slot: 'tool',
        rarity: 'common',
        description: 'An unnervingly precise quill that sharpens attention.',
        effects: [{ type: 'stat-flat', statKey: 'focus', value: 1 }]
    },
    {
        id: 'scribe-wraps',
        name: 'Scribe Wraps',
        slot: 'attire',
        rarity: 'common',
        description: 'Comfortable wraps for long vault sessions.',
        effects: [{ type: 'stat-flat', statKey: 'knowledge', value: 1 }]
    },
    {
        id: 'amulet-of-the-gilded-hand',
        name: 'Amulet of the Gilded Hand',
        slot: 'trinket',
        rarity: 'uncommon',
        description: 'A warm coin-shaped charm that improves gold yields.',
        effects: [{ type: 'gold-percent', value: 10, source: 'task' }]
    },
    {
        id: 'lens-of-clarity',
        name: 'Lens of Clarity',
        slot: 'trinket',
        rarity: 'uncommon',
        description: 'A polished lens that rewards deeper scoring runs.',
        effects: [{ type: 'xp-percent', value: 10, source: 'note-score' }]
    },
    {
        id: 'boots-of-the-short-rest',
        name: 'Boots of the Short Rest',
        slot: 'attire',
        rarity: 'rare',
        description: 'Comfortable boots that make resting slightly magical.',
        effects: [{ type: 'spell-slot-restore', value: 1, source: 'daily-checkin' }]
    },
    {
        id: 'crystal-fob',
        name: 'Crystal Fob',
        slot: 'tool',
        rarity: 'rare',
        description: 'A humming fob that shakes an extra shard loose from harder wins.',
        effects: [{ type: 'shard-flat', value: 1, source: 'task', difficultyMin: 3 }]
    },
    {
        id: 'gauntlet-of-grit',
        name: 'Gauntlet of Grit',
        slot: 'tool',
        rarity: 'uncommon',
        description: 'Reinforces follow-through when the task is a pain in the arse.',
        effects: [{ type: 'stat-flat', statKey: 'discipline', value: 1 }]
    }
];
const RARITY_WEIGHTS = { common: 60, uncommon: 30, rare: 10 };
function chooseWeighted(entries) {
    const total = entries.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
    if (total <= 0)
        return null;
    let roll = Math.random() * total;
    for (const entry of entries) {
        roll -= Math.max(0, entry.weight);
        if (roll <= 0)
            return entry.item;
    }
    return entries[entries.length - 1]?.item ?? null;
}
function getEquipmentDefinitions() {
    return exports.EQUIPMENT_DEFINITIONS;
}
function createEquipmentDrop() {
    const rarity = chooseWeighted([
        { item: 'common', weight: RARITY_WEIGHTS.common },
        { item: 'uncommon', weight: RARITY_WEIGHTS.uncommon },
        { item: 'rare', weight: RARITY_WEIGHTS.rare }
    ]);
    if (!rarity)
        return null;
    const pool = exports.EQUIPMENT_DEFINITIONS.filter(def => def.rarity === rarity);
    const def = pool[Math.floor(Math.random() * pool.length)];
    if (!def)
        return null;
    return {
        id: def.id,
        instanceId: crypto.randomUUID(),
        name: def.name,
        description: def.description,
        effect: 'stat-bonus',
        magnitude: 0,
        quantity: 1,
        itemType: 'equipment',
        rarity: def.rarity,
        slot: def.slot,
        equipEffects: def.effects.map(effect => ({ ...effect }))
    };
}
function tryAwardD3Loot(plugin) {
    if (Math.random() > 0.35)
        return null;
    const drop = createEquipmentDrop();
    if (!drop)
        return null;
    plugin.state.economy.inventory.push(drop);
    (0, history_1.addHistory)(plugin, 'loot-drop', `Found ${drop.name}`, { loot: 1 });
    return drop;
}
function getEquipmentByInstance(plugin, instanceId) {
    return plugin.state.economy.inventory.find(item => item.instanceId === instanceId && item.itemType === 'equipment');
}
function getEquippedItems(plugin) {
    return {
        tool: plugin.state.economy.equipped.tool ? getEquipmentByInstance(plugin, plugin.state.economy.equipped.tool) : undefined,
        trinket: plugin.state.economy.equipped.trinket ? getEquipmentByInstance(plugin, plugin.state.economy.equipped.trinket) : undefined,
        attire: plugin.state.economy.equipped.attire ? getEquipmentByInstance(plugin, plugin.state.economy.equipped.attire) : undefined
    };
}
function equipItem(plugin, instanceId) {
    const item = getEquipmentByInstance(plugin, instanceId);
    if (!item || item.itemType !== 'equipment' || !item.slot)
        return { ok: false, message: 'That item cannot be equipped.' };
    plugin.state.economy.equipped[item.slot] = instanceId;
    (0, history_1.addHistory)(plugin, 'equipment', `Equipped ${item.name}`, { equipment: 1 });
    return { ok: true, message: `Equipped ${item.name}.` };
}
function unequipItem(plugin, slot) {
    const instanceId = plugin.state.economy.equipped[slot];
    if (!instanceId)
        return { ok: false, message: `No ${slot} item equipped.` };
    const item = getEquipmentByInstance(plugin, instanceId);
    delete plugin.state.economy.equipped[slot];
    (0, history_1.addHistory)(plugin, 'equipment', `Unequipped ${item?.name ?? slot}`, { equipment: -1 });
    return { ok: true, message: `Unequipped ${item?.name ?? slot}.` };
}
function describeEquipmentEffect(effect) {
    switch (effect.type) {
        case 'stat-flat':
            return `+${effect.value} ${effect.statKey}`;
        case 'gold-percent':
            return `+${effect.value}% Gold${effect.source ? ` on ${effect.source}` : ''}`;
        case 'xp-percent':
            return `+${effect.value}% XP${effect.source ? ` on ${effect.source}` : ''}`;
        case 'shard-flat':
            return `+${effect.value} Shard${effect.value === 1 ? '' : 's'}${effect.source ? ` on ${effect.source}` : ''}${effect.difficultyMin ? ` D${effect.difficultyMin}+` : ''}`;
        case 'spell-slot-restore':
            return `+${effect.value} spell slot on ${effect.source === 'daily-checkin' ? 'Long Rest' : effect.source}`;
        default:
            return 'Unknown effect';
    }
}
function eachEquippedEffect(plugin, callback) {
    Object.values(getEquippedItems(plugin)).forEach(item => item?.equipEffects?.forEach(callback));
}
function getEffectiveStatValue(plugin, statKey) {
    let total = plugin.state.stats[statKey] + (0, feats_1.getFeatStatBonus)(plugin, statKey);
    eachEquippedEffect(plugin, effect => {
        if (effect.type === 'stat-flat' && effect.statKey === statKey)
            total += effect.value;
    });
    return total;
}
function getEffectiveStats(plugin) {
    return {
        focus: getEffectiveStatValue(plugin, 'focus'),
        knowledge: getEffectiveStatValue(plugin, 'knowledge'),
        discipline: getEffectiveStatValue(plugin, 'discipline'),
        creativity: getEffectiveStatValue(plugin, 'creativity'),
        resilience: getEffectiveStatValue(plugin, 'resilience')
    };
}
function applyEquipmentRewardModifiers(plugin, rewards, context) {
    const next = { ...rewards };
    eachEquippedEffect(plugin, effect => {
        if (effect.source && effect.source !== context.source)
            return;
        if ((effect.difficultyMin ?? 0) > (context.difficulty ?? 0))
            return;
        if (effect.type === 'gold-percent' && typeof next.gold === 'number' && next.gold > 0) {
            next.gold += Math.round(next.gold * (effect.value / 100));
        }
        if (effect.type === 'xp-percent' && typeof next.xp === 'number' && next.xp > 0) {
            next.xp += Math.round(next.xp * (effect.value / 100));
        }
        if (effect.type === 'shard-flat' && typeof next.shards === 'number') {
            next.shards += effect.value;
        }
    });
    return next;
}
function getEquipmentSpellSlotRestoreBonus(plugin, source) {
    let total = 0;
    eachEquippedEffect(plugin, effect => {
        if (effect.type === 'spell-slot-restore' && (!effect.source || effect.source === source))
            total += effect.value;
    });
    return total;
}
