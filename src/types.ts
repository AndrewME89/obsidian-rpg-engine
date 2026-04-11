export type StatKey = 'focus' | 'knowledge' | 'discipline' | 'creativity' | 'resilience';
export type CurrencyKey = 'gold' | 'shards' | 'spellScrolls';
export type RewardSource = 'note-created' | 'note-modified' | 'task' | 'daily-checkin' | 'note-score' | 'shop' | 'item' | 'crafting' | 'spell-cast' | 'loot-drop' | 'equipment';
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic';
export type EquipmentSlot = 'tool' | 'trinket' | 'attire';
export type EquipmentEffectType = 'stat-flat' | 'gold-percent' | 'xp-percent' | 'shard-flat' | 'spell-slot-restore';

export interface EquipmentEffect {
  type: EquipmentEffectType;
  value: number;
  statKey?: StatKey;
  source?: RewardSource | 'daily-checkin';
  difficultyMin?: number;
}

export interface EquipmentDefinition {
  id: string;
  name: string;
  description: string;
  slot: EquipmentSlot;
  rarity: ItemRarity;
  effects: EquipmentEffect[];
}

export interface PortraitPresetDefinition {
  id: string;
  name: string;
  emoji?: string;
  subtitle: string;
  imagePath?: string;
  sourceType?: 'preset' | 'vault' | 'external';
}

export interface PortraitState {
  selectedId: string;
  customImageUrl: string;
  zoom: number;
  focusY: number;
}

export interface ProfileState {
  name: string;
  title: string;
  className: string;
  race: string;
  setupComplete?: boolean;
  level: number;
  xp: number;
  xpToNext: number;
  portrait: PortraitState;
  featPoints: number;
  featsChosen: string[];
  perkPoints: number;
  perksUnlocked: string[];
}

export interface StatsState {
  focus: number;
  knowledge: number;
  discipline: number;
  creativity: number;
  resilience: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  effect: 'xp-boost' | 'streak-shield' | 'stat-bonus' | 'shard-grant';
  magnitude: number;
  quantity: number;
  statKey?: StatKey;
  itemType?: 'consumable' | 'equipment';
  rarity?: ItemRarity;
  slot?: EquipmentSlot;
  instanceId?: string;
  equipEffects?: EquipmentEffect[];
}

export interface EconomyState {
  gold: number;
  shards: number;
  spellScrolls: number;
  boosterPoints: number;
  inventory: InventoryItem[];
  equipped: Partial<Record<EquipmentSlot, string>>;
}

export interface AchievementState {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
  progress: number;
  target: number;
}

export interface StreakState {
  daily: number;
  weekly: number;
  lastActiveDate?: string;
  streakShieldCharges: number;
}

export interface HistoryEntry {
  id: string;
  type: string;
  timestamp: string;
  summary: string;
  delta?: Record<string, number>;
}

export interface NoteScore {
  filePath: string;
  lengthScore: number;
  linkScore: number;
  metadataScore: number;
  revisionScore: number;
  headingScore: number;
  taskScore: number;
  totalScore: number;
  updatedAt: string;
}

export interface TaskRewardMap {
  gp?: number;
  xp?: number;
  shards?: number;
}

export interface TaskRecord {
  id: string;
  text: string;
  difficulty: number;
  completed: boolean;
  completedAt?: string;
  rewardGold: number;
  rewardXp: number;
  rewardShards: number;
  parsedRewardGold?: number;
  parsedRewardXp?: number;
  parsedRewardShards?: number;
  sourcePath?: string;
  line?: number;
  signature?: string;
  occurrenceIndex?: number;
  applied: boolean;
}

export interface CraftingState {
  ingredients: Record<string, number>;
  recipesUnlocked: string[];
}

export type RecipeCategory = 'tonic' | 'ward' | 'manual' | 'crystal' | 'test-bench';

export interface ExclusionRules {
  excludedFolders: string[];
  excludedTags: string[];
}

export interface CountersState {
  notesCreated: number;
  notesModified: number;
  tasksCompleted: number;
  dailyCheckIns: number;
  itemsCrafted: number;
  itemsUsed: number;
  shopPurchases: number;
  spellsCast: number;
}

export interface ProgressionState {
  activeXpBoostPercent: number;
  lastRewardAt?: string;
  lastDailyCheckInDate?: string;
  sessionXp: number;
  sessionScrollsEarned: number;
}

export interface CustomisationOptions {
  races: string[];
  classes: string[];
  titles: string[];
  portraits: PortraitPresetDefinition[];
}

export type FeatCategory = 'mind' | 'momentum' | 'arcana' | 'craft';
export type FeatEffectType = 'reward-flat' | 'stat-flat' | 'levelup-shard-flat' | 'discipline-task-flat' | 'spell-scroll-threshold-percent' | 'spell-slot-max-flat';

export interface FeatEffectDefinition {
  type: FeatEffectType;
  currency?: 'xp' | 'gold' | 'shards';
  amount?: number;
  statKey?: StatKey;
  source?: RewardSource;
  percent?: number;
}

export interface FeatDefinition {
  id: string;
  name: string;
  category: FeatCategory;
  description: string;
  minLevel: number;
  requiredAchievementIds?: string[];
  effects: FeatEffectDefinition[];
}

export type SpellEffectType = 'gp-flat' | 'gp-percent' | 'xp-flat' | 'shard-flat' | 'streak-shield';
export type SpellCondition = 'all' | 'note-modified' | 'task' | 'd2plus' | 'd3' | 'daily-checkin' | 'note-score';

export interface SpellEffect {
  type: SpellEffectType;
  value: number;
  condition: SpellCondition;
}

export interface SpellDefinition {
  id: string;
  name: string;
  description: string;
  costScrolls: number;
  durationMinutes?: number;
  durationActions?: number;
  effects: SpellEffect[];
}

export interface ActiveSpell {
  spellId: string;
  castAt: string;
  expiresAt?: string;
  remainingActions?: number;
}

export interface MagicState {
  knownSpells: string[];
  activeSpell?: ActiveSpell;
  spellSlots: number;
  spellSlotsMax: number;
}

export interface GameState {
  version: number;
  profile: ProfileState;
  progression: ProgressionState;
  stats: StatsState;
  economy: EconomyState;
  achievements: AchievementState[];
  streaks: StreakState;
  history: HistoryEntry[];
  crafting: CraftingState;
  noteScores: Record<string, NoteScore>;
  taskData: Record<string, TaskRecord>;
  exclusions: ExclusionRules;
  counters: CountersState;
  customisations: CustomisationOptions;
  magic: MagicState;
}

export interface GameEvent {
  type:
    | 'note-created'
    | 'note-modified'
    | 'task-completed'
    | 'task-uncompleted'
    | 'daily-checkin'
    | 'item-bought'
    | 'item-used'
    | 'note-scored';
  timestamp: string;
  filePath?: string;
  payload?: Record<string, unknown>;
}

export interface ShopItemDefinition {
  id: string;
  name: string;
  description: string;
  costGold?: number;
  costShards?: number;
  effect: InventoryItem['effect'];
  magnitude: number;
  statKey?: StatKey;
}

export interface IngredientDefinition {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'uncommon' | 'rare';
  sourceHint: string;
}

export interface CraftRewardMap {
  xp?: number;
  gold?: number;
  shards?: number;
}

export interface RecipeDefinition {
  id: string;
  name: string;
  description: string;
  ingredients: Record<string, number>;
  resultItemId: string;
  category?: RecipeCategory;
  tier?: 1 | 2 | 3 | 4;
  unlockLevel?: number;
  unlockShardsCost?: number;
  unlockItemsCrafted?: number;
  craftRewards?: CraftRewardMap;
}
