"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RPGEngineSettingTab = exports.DEFAULT_SETTINGS = void 0;
const obsidian_1 = require("obsidian");
const definitions_1 = require("./engine/definitions");
const normalise_1 = require("./state/normalise");
exports.DEFAULT_SETTINGS = {
    xpPerNoteCreate: 10,
    xpPerNoteModify: 2,
    xpPerTaskUnit: 15,
    goldPerTaskUnit: 10,
    enableStreaks: true,
    enableShop: true,
    enableTaskParser: true,
    excludedFolders: ['Templates', 'Archive'],
    excludedTags: ['#no-xp'],
    availableRaces: [...definitions_1.DEFAULT_RACES],
    availableClasses: [...definitions_1.DEFAULT_CLASSES],
    availableTitles: [...definitions_1.DEFAULT_TITLES],
    shardsPerDailyCheckin: 1,
    shardsPerD2Task: 0,
    shardsPerD3Task: 1,
    noteScoreShardThreshold: 45,
    noteScoreShardHighThreshold: 70,
    globalXpMultiplier: 1,
    globalGoldMultiplier: 1,
    globalShardMultiplier: 1,
    levelUpShardBase: 1,
    spellScrollGoldCost: 250,
    spellScrollShardCost: 4,
    spellScrollXpThreshold: 1000,
    spellSlotMaxCap: 6,
    spellSlotsRestoredPerDailyCheckin: 1,
    maxHistoryEntries: 500,
    taskSyncDebounceMs: 600,
    maxTasksPerFile: 250,
    portraitDropFolder: 'Assets/Portraits',
    completedTaskStatuses: ['x', 'X'],
    stripTasksPluginDates: true,
    stripTasksPluginRecurrence: true,
    stripTasksPluginPriority: true,
    stripDataviewInlineFields: true,
    stripTaskBlockIds: true
};
class RPGEngineSettingTab extends obsidian_1.PluginSettingTab {
    constructor(app, plugin) {
        super(app, plugin);
        this.plugin = plugin;
    }
    display() {
        const { containerEl } = this;
        containerEl.empty();
        containerEl.createEl('h2', { text: 'RPG Engine Settings' });
        new obsidian_1.Setting(containerEl)
            .setName('XP per new note')
            .addText(text => text
            .setValue(String(this.plugin.settings.xpPerNoteCreate))
            .onChange(async (value) => {
            this.plugin.settings.xpPerNoteCreate = Number(value) || exports.DEFAULT_SETTINGS.xpPerNoteCreate;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('XP per modified note')
            .addText(text => text
            .setValue(String(this.plugin.settings.xpPerNoteModify))
            .onChange(async (value) => {
            this.plugin.settings.xpPerNoteModify = Number(value) || exports.DEFAULT_SETTINGS.xpPerNoteModify;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('XP per task difficulty')
            .setDesc(`${definitions_1.DIFFICULTY_HELP[1]} ${definitions_1.DIFFICULTY_HELP[2]} ${definitions_1.DIFFICULTY_HELP[3]}`)
            .addText(text => text
            .setValue(String(this.plugin.settings.xpPerTaskUnit))
            .onChange(async (value) => {
            this.plugin.settings.xpPerTaskUnit = Number(value) || exports.DEFAULT_SETTINGS.xpPerTaskUnit;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Gold per task difficulty')
            .addText(text => text
            .setValue(String(this.plugin.settings.goldPerTaskUnit))
            .onChange(async (value) => {
            this.plugin.settings.goldPerTaskUnit = Number(value) || exports.DEFAULT_SETTINGS.goldPerTaskUnit;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Enable streaks')
            .addToggle(toggle => toggle
            .setValue(this.plugin.settings.enableStreaks)
            .onChange(async (value) => {
            this.plugin.settings.enableStreaks = value;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Enable Coin Purse')
            .addToggle(toggle => toggle
            .setValue(this.plugin.settings.enableShop)
            .onChange(async (value) => {
            this.plugin.settings.enableShop = value;
            await this.plugin.savePluginData();
        }));
        containerEl.createEl('h3', { text: 'Task Integrations' });
        new obsidian_1.Setting(containerEl)
            .setName('Completed task statuses')
            .setDesc('Comma-separated checkbox status characters that count as completed. Useful for Tasks plugin custom done states. Default: x, X')
            .addText(text => text
            .setPlaceholder('x, X')
            .setValue(this.plugin.settings.completedTaskStatuses.join(', '))
            .onChange(async (value) => {
            this.plugin.settings.completedTaskStatuses = value.split(',').map(v => v.trim()).filter(Boolean);
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Strip Tasks plugin date metadata')
            .setDesc('Ignores inline task dates like 📅, ⏳, ✅, ➕, 🛫, and ⛔ when identifying a task.')
            .addToggle(toggle => toggle
            .setValue(this.plugin.settings.stripTasksPluginDates)
            .onChange(async (value) => {
            this.plugin.settings.stripTasksPluginDates = value;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Strip Tasks plugin recurrence metadata')
            .setDesc('Ignores recurrence markers like 🔁 every week and task IDs like 🆔 custom-id when identifying a task.')
            .addToggle(toggle => toggle
            .setValue(this.plugin.settings.stripTasksPluginRecurrence)
            .onChange(async (value) => {
            this.plugin.settings.stripTasksPluginRecurrence = value;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Strip Tasks plugin priority metadata')
            .setDesc('Ignores priority markers like 🔺, ⏫, 🔼, 🔽, and ⏬ when identifying a task.')
            .addToggle(toggle => toggle
            .setValue(this.plugin.settings.stripTasksPluginPriority)
            .onChange(async (value) => {
            this.plugin.settings.stripTasksPluginPriority = value;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Strip Dataview inline fields')
            .setDesc('Ignores inline fields like [priority:: high] inside task text for stable task identity.')
            .addToggle(toggle => toggle
            .setValue(this.plugin.settings.stripDataviewInlineFields)
            .onChange(async (value) => {
            this.plugin.settings.stripDataviewInlineFields = value;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Strip task block IDs')
            .setDesc('Ignores Obsidian block IDs at the end of task lines, such as ^task-id.')
            .addToggle(toggle => toggle
            .setValue(this.plugin.settings.stripTaskBlockIds)
            .onChange(async (value) => {
            this.plugin.settings.stripTaskBlockIds = value;
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Compatibility notes')
            .setDesc('Best current fit: native markdown tasks, Tasks plugin metadata, Dataview inline fields, and block IDs. Rewards still only trigger from statuses listed in Completed task statuses.');
        new obsidian_1.Setting(containerEl)
            .setName('Enable markdown task parser')
            .setDesc('Supports nested markdown tasks, reward tags like [gp:+50] [xp:+20] [shards:+1] [d:2], and reverses rewards when tasks are unticked or removed.')
            .addToggle(toggle => toggle
            .setValue(this.plugin.settings.enableTaskParser)
            .onChange(async (value) => {
            this.plugin.settings.enableTaskParser = value;
            await this.plugin.savePluginData();
        }));
        containerEl.createEl('h3', { text: 'Shard Economy' });
        new obsidian_1.Setting(containerEl)
            .setName('Shards per daily check-in')
            .setDesc('Base shard payout for daily check-ins.')
            .addText(text => text
            .setValue(String(this.plugin.settings.shardsPerDailyCheckin))
            .onChange(async (value) => {
            this.plugin.settings.shardsPerDailyCheckin = Math.max(0, Number(value) || 0);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Shards per D2 task')
            .setDesc('Automatic shard bonus for difficulty 2 tasks.')
            .addText(text => text
            .setValue(String(this.plugin.settings.shardsPerD2Task))
            .onChange(async (value) => {
            this.plugin.settings.shardsPerD2Task = Math.max(0, Number(value) || 0);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Shards per D3 task')
            .setDesc('Automatic shard bonus for difficulty 3 tasks.')
            .addText(text => text
            .setValue(String(this.plugin.settings.shardsPerD3Task))
            .onChange(async (value) => {
            this.plugin.settings.shardsPerD3Task = Math.max(0, Number(value) || 0);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Shard note score threshold')
            .setDesc('Grant 1 shard when a note score meets or beats this threshold.')
            .addText(text => text
            .setValue(String(this.plugin.settings.noteScoreShardThreshold))
            .onChange(async (value) => {
            this.plugin.settings.noteScoreShardThreshold = Math.max(1, Number(value) || exports.DEFAULT_SETTINGS.noteScoreShardThreshold);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('High shard note score threshold')
            .setDesc('Grant 2 shards when a note score meets or beats this threshold.')
            .addText(text => text
            .setValue(String(this.plugin.settings.noteScoreShardHighThreshold))
            .onChange(async (value) => {
            this.plugin.settings.noteScoreShardHighThreshold = Math.max(this.plugin.settings.noteScoreShardThreshold, Number(value) || exports.DEFAULT_SETTINGS.noteScoreShardHighThreshold);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        }));
        containerEl.createEl('h3', { text: 'Balance & Stability' });
        const numberSetting = (name, desc, value, onSave) => new obsidian_1.Setting(containerEl)
            .setName(name)
            .setDesc(desc)
            .addText(text => text
            .setValue(String(value))
            .onChange(async (raw) => {
            await onSave(Number(raw));
        }));
        numberSetting('XP multiplier', 'Scales XP rewards globally. 1 = normal.', this.plugin.settings.globalXpMultiplier, async (value) => {
            this.plugin.settings.globalXpMultiplier = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        });
        numberSetting('Gold multiplier', 'Scales Gold rewards globally. Costs are unchanged.', this.plugin.settings.globalGoldMultiplier, async (value) => {
            this.plugin.settings.globalGoldMultiplier = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        });
        numberSetting('Shard multiplier', 'Scales Shard rewards globally. Costs are unchanged.', this.plugin.settings.globalShardMultiplier, async (value) => {
            this.plugin.settings.globalShardMultiplier = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        });
        numberSetting('Base level-up shards', 'Flat shards granted per level before feat bonuses.', this.plugin.settings.levelUpShardBase, async (value) => {
            this.plugin.settings.levelUpShardBase = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
        });
        numberSetting('Spell Scroll gold cost', 'Gold cost for buying one Spell Scroll.', this.plugin.settings.spellScrollGoldCost, async (value) => {
            this.plugin.settings.spellScrollGoldCost = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        });
        numberSetting('Spell Scroll shard cost', 'Shard cost for buying one Spell Scroll.', this.plugin.settings.spellScrollShardCost, async (value) => {
            this.plugin.settings.spellScrollShardCost = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        });
        numberSetting('Spell Scroll XP threshold', 'Session XP needed to auto-earn a Spell Scroll.', this.plugin.settings.spellScrollXpThreshold, async (value) => {
            this.plugin.settings.spellScrollXpThreshold = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
        });
        numberSetting('History entry cap', 'Older history entries are trimmed past this limit.', this.plugin.settings.maxHistoryEntries, async (value) => {
            this.plugin.settings.maxHistoryEntries = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        });
        numberSetting('Task sync debounce (ms)', 'Wait this long after note edits before rescanning tasks.', this.plugin.settings.taskSyncDebounceMs, async (value) => {
            this.plugin.settings.taskSyncDebounceMs = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
        });
        numberSetting('Max parsed tasks per file', 'Safety cap for very large notes so the parser does not melt.', this.plugin.settings.maxTasksPerFile, async (value) => {
            this.plugin.settings.maxTasksPerFile = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
        });
        new obsidian_1.Setting(containerEl)
            .setName('Portrait drop folder')
            .setDesc('Vault folder used when portrait images are dropped into the profile view.')
            .addText(text => text
            .setPlaceholder('Assets/Portraits')
            .setValue(this.plugin.settings.portraitDropFolder)
            .onChange(async (value) => {
            this.plugin.settings.portraitDropFolder = value;
            (0, normalise_1.normaliseSettings)(this.plugin.settings);
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Excluded folders')
            .setDesc('Comma-separated folder paths.')
            .addTextArea(text => text
            .setValue(this.plugin.settings.excludedFolders.join(', '))
            .onChange(async (value) => {
            this.plugin.settings.excludedFolders = value.split(',').map(v => v.trim()).filter(Boolean);
            this.plugin.state.exclusions.excludedFolders = [...this.plugin.settings.excludedFolders];
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Excluded tags')
            .setDesc('Comma-separated tags like #no-xp.')
            .addTextArea(text => text
            .setValue(this.plugin.settings.excludedTags.join(', '))
            .onChange(async (value) => {
            this.plugin.settings.excludedTags = value.split(',').map(v => v.trim()).filter(Boolean);
            this.plugin.state.exclusions.excludedTags = [...this.plugin.settings.excludedTags];
            await this.plugin.savePluginData();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Available races')
            .setDesc('Comma-separated options shown in the profile editor.')
            .addTextArea(text => text
            .setValue(this.plugin.settings.availableRaces.join(', '))
            .onChange(async (value) => {
            const items = value.split(',').map(v => v.trim()).filter(Boolean);
            this.plugin.settings.availableRaces = items.length ? items : [...exports.DEFAULT_SETTINGS.availableRaces];
            this.plugin.state.customisations.races = [...this.plugin.settings.availableRaces];
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Available classes')
            .setDesc('Comma-separated options shown in the profile editor.')
            .addTextArea(text => text
            .setValue(this.plugin.settings.availableClasses.join(', '))
            .onChange(async (value) => {
            const items = value.split(',').map(v => v.trim()).filter(Boolean);
            this.plugin.settings.availableClasses = items.length ? items : [...exports.DEFAULT_SETTINGS.availableClasses];
            this.plugin.state.customisations.classes = [...this.plugin.settings.availableClasses];
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        }));
        new obsidian_1.Setting(containerEl)
            .setName('Available titles')
            .setDesc('Comma-separated options shown in the profile editor.')
            .addTextArea(text => text
            .setValue(this.plugin.settings.availableTitles.join(', '))
            .onChange(async (value) => {
            const items = value.split(',').map(v => v.trim()).filter(Boolean);
            this.plugin.settings.availableTitles = items.length ? items : [...exports.DEFAULT_SETTINGS.availableTitles];
            this.plugin.state.customisations.titles = [...this.plugin.settings.availableTitles];
            await this.plugin.savePluginData();
            this.plugin.refreshAllViews();
        }));
    }
}
exports.RPGEngineSettingTab = RPGEngineSettingTab;
