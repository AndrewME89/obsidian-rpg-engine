import { GameState } from '../types';
import { ACHIEVEMENTS, DEFAULT_CLASSES, DEFAULT_RACES, DEFAULT_TITLES, PORTRAIT_PRESETS, SPELLS } from '../engine/definitions';
import { xpToNextLevel } from '../engine/progression';

export function createDefaultGameState(): GameState {
  return {
    version: 14,
    profile: {
      name: 'Andrew',
      title: 'Vault Adventurer',
      className: 'Archivist',
      race: 'Human',
      level: 1,
      xp: 0,
      xpToNext: xpToNextLevel(1),
      portrait: {
        selectedId: 'scribe',
        customImageUrl: '',
        zoom: 100,
        focusY: 0
      },
      featPoints: 0,
      featsChosen: [],
      perkPoints: 0,
      perksUnlocked: []
    },
    progression: {
      activeXpBoostPercent: 0,
      lastDailyCheckInDate: undefined,
      sessionXp: 0,
      sessionScrollsEarned: 0
    },
    stats: {
      focus: 1,
      knowledge: 1,
      discipline: 1,
      creativity: 1,
      resilience: 1
    },
    economy: {
      gold: 0,
      shards: 0,
      spellScrolls: 0,
      boosterPoints: 0,
      inventory: [],
      equipped: {}
    },
    achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false, progress: 0 })),
    streaks: {
      daily: 0,
      weekly: 0,
      streakShieldCharges: 0
    },
    history: [],
    crafting: {
      ingredients: {
        ink: 0,
        thread: 0,
        crystal: 0,
        ember: 0
      },
      recipesUnlocked: ['scribe-tonic', 'streak-ward']
    },
    noteScores: {},
    taskData: {},
    exclusions: {
      excludedFolders: ['Templates', 'Archive'],
      excludedTags: ['#no-xp']
    },
    counters: {
      notesCreated: 0,
      notesModified: 0,
      tasksCompleted: 0,
      dailyCheckIns: 0,
      itemsCrafted: 0,
      itemsUsed: 0,
      shopPurchases: 0,
      spellsCast: 0
    },
    customisations: {
      races: [...DEFAULT_RACES],
      classes: [...DEFAULT_CLASSES],
      titles: [...DEFAULT_TITLES],
      portraits: PORTRAIT_PRESETS.map(p => ({ ...p }))
    },
    magic: {
      knownSpells: SPELLS.map(spell => spell.id),
      activeSpell: undefined,
      spellSlots: 1,
      spellSlotsMax: 1
    }
  };
}
