# Compatibility Notes

## Supported environment

RPG Engine is built for Obsidian vaults that primarily use markdown files and standard Community Plugin workflows.

## Confirmed behaviours

- Current Tasks follows the active markdown note
- Task reward reversals on untick are supported
- Task-only checkbox changes do not also grant note-modify XP
- Short Rest and Long Rest write to the Logbook
- Character profile editing is handled through a modal overlay
- Spellbook and Perk Trees are modal dialogs

## Known interaction notes

### Template and automation plugins
If another plugin creates or edits many notes automatically, those note events can generate rewards unless the relevant folders are excluded in RPG Engine settings.

Recommendation:
- put template / scaffolding folders in the plugin's exclusion list

### Large vaults
Initial task hydration scans markdown files and rebuilds task state. In a large vault this may take a little time after startup.

### Battle timer
The battle timer is intentionally lightweight. It is not restored if Obsidian closes while the timer is running.

### Portrait sources
Custom portrait paths are validated against the live field value. Local paths should be valid vault image paths with an image extension.

## Not currently supported as pinned views

These open as modals rather than persistent panes:

- Spellbook
- Perk Trees
- Character creation / edit
