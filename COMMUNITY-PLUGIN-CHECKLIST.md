# Community Plugin Submission Checklist

## Packaging

- [ ] `manifest.json`, `main.js`, and `styles.css` present in release zip
- [ ] Version in `manifest.json`, `package.json`, `versions.json`, and changelog aligned
- [ ] `minAppVersion` reviewed against APIs actually used

## Functionality

- [ ] Plugin loads cleanly in a fresh vault
- [ ] Plugin upgrades cleanly over a previous save
- [ ] Daily check-in lockout works
- [ ] Task reward apply / untick / re-tick integrity verified
- [ ] Spell slots and Spell Scrolls stay in sync
- [ ] Crafting, equipment, and feat/perk bonuses persist across restart

## Stability

- [ ] Large task note tested
- [ ] Save/load tested after rapid task edits
- [ ] Active spell expiry tested
- [ ] Portrait import and custom image flows tested
- [ ] No debug-only controls left exposed

## Documentation

- [ ] README updated for community install, GitHub prerelease, and development install
- [ ] Compatibility notes reviewed
- [ ] Known limitations listed honestly
- [ ] Changelog entry written for the release

## Submission

- [ ] Repository is public and clean
- [ ] Release tag created
- [ ] Submission PR prepared for Obsidian Community Plugins
- [ ] Support/contact info included where appropriate
