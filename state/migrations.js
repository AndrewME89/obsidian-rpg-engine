"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.migrateState = migrateState;
const gameState_1 = require("./gameState");
function migrateState(raw) {
    const base = (0, gameState_1.createDefaultGameState)();
    if (!raw || typeof raw !== 'object')
        return base;
    const merged = Object.assign({}, base, raw);
    merged.profile = Object.assign({}, base.profile, merged.profile);
    merged.profile.portrait = Object.assign({}, base.profile.portrait, merged.profile.portrait);
    merged.progression = Object.assign({}, base.progression, merged.progression);
    merged.stats = Object.assign({}, base.stats, merged.stats);
    merged.economy = Object.assign({}, base.economy, merged.economy);
    merged.economy.equipped = Object.assign({}, base.economy.equipped, merged.economy.equipped);
    merged.streaks = Object.assign({}, base.streaks, merged.streaks);
    merged.crafting = Object.assign({}, base.crafting, merged.crafting);
    merged.crafting.ingredients = Object.assign({}, base.crafting.ingredients, merged.crafting.ingredients);
    merged.exclusions = Object.assign({}, base.exclusions, merged.exclusions);
    merged.counters = Object.assign({}, base.counters, merged.counters);
    merged.customisations = Object.assign({}, base.customisations, merged.customisations);
    merged.magic = Object.assign({}, base.magic, merged.magic);
    merged.customisations.races = Array.isArray(merged.customisations.races) ? merged.customisations.races : base.customisations.races;
    merged.customisations.classes = Array.isArray(merged.customisations.classes) ? merged.customisations.classes : base.customisations.classes;
    merged.customisations.titles = Array.isArray(merged.customisations.titles) ? merged.customisations.titles : base.customisations.titles;
    merged.customisations.portraits = Array.isArray(merged.customisations.portraits) ? merged.customisations.portraits : base.customisations.portraits;
    merged.magic.knownSpells = Array.isArray(merged.magic.knownSpells) ? merged.magic.knownSpells : base.magic.knownSpells;
    merged.history = Array.isArray(merged.history) ? merged.history : [];
    merged.achievements = Array.isArray(merged.achievements) ? merged.achievements : base.achievements;
    merged.noteScores = merged.noteScores ?? {};
    merged.taskData = merged.taskData ?? {};
    merged.version = 14;
    return merged;
}
