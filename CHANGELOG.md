# Changelog

All notable changes to this plugin are documented here.

## [0.25.0] - 2026-04-10

### Added
- Character creation / edit overlay with name, race, class, background, portrait selection, framing controls, and live preview
- Safer portrait-path status feedback in the character editor
- Reviewer-facing documentation updates for install flows and current limitations

### Fixed
- Task untick now reverses rewards correctly
- Task-only checkbox edits no longer grant note-modify XP on top
- Short Rest and Long Rest now write to the Logbook
- Long Rest restores spell slots correctly
- Current Tasks widget refreshes more reliably and hydrates on restart
- Startup reopen drift on XP / gold / shard state
- Effective stat display now surfaces applied consumable boosts
- Portrait zoom / focus no longer clears the active portrait
- Portrait fallback behaviour is safer than earlier test builds

### Changed
- Character profile flow now assumes one character per vault
- Character editor and some gameplay tools are modal-first rather than persistent panes

## [0.16.0] - 2026-04-09

### Added
- Structured pre-publish test checklist and release-readiness audit
- Compatibility notes and submission checklist documents

### Notes
- Earlier internal milestone history before 0.16.0 was not maintained in a complete public changelog.
- Do not fabricate missing historical entries; backfill only when you can confirm them from commits or release tags.

## [0.1.1] - 2026-04-09

### Changed
- Early setup and packaging cleanup

## [0.1.0] - 2026-04-09

### Added
- Initial plugin scaffold
