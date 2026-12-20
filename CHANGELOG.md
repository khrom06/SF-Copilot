# Changelog

Earlier versions (0.1.x, 0.2.0): see the [releases](https://github.com/khrom06/SF-Copilot/releases) and the git history.

## [Unreleased]

## [0.3.0] - 2026-12-20
### Added
- **Visual editor for the card** (`getConfigElement`), built on Home Assistant's own `ha-form`: days of history, proposals shown, days of dry run, entities never to propose, "physical" changes, theme. Labels and help texts in English and French. Only these fields are written back: every other key is kept, and a value equal to its default is not written unless it was already in the configuration. `allow` and `require_trial` are deliberately left out of the editor (they relax the safety rules, so they stay a conscious act in YAML) and are never touched by it.
- **A typo in `exclude` is now visible:** an entity id of the list that does not exist is reported under the card ("Entity not found: light.x"), because it would otherwise be proposed anyway.
- README: Marketplace first (Home Assistant 2026.11+), HACS as an alternative (the repository is in the HACS default catalogue, so no custom repository is needed), a one-sentence description, a troubleshooting section, and a note on the languages (English and French, written by Claude).

### Changed
- The editor loads Home Assistant's form components (`ha-form`, `ha-entity-picker`) on demand, so it is not empty on a freshly loaded page. The name of an existing automation falls back to its own `alias` when Home Assistant gives none, before the readable entity id.
- README: the "Live demo" badge and the link to the demo page are removed (the page returned a 404).
- **Entity names follow Home Assistant 2026.11.** The default name became "device + entity" and `friendly_name` is planned for deprecation, so the card now asks `hass.formatEntityName(stateObj)` first (Home Assistant 2026.4+, the function the built-in cards use), then falls back to `friendly_name`, then to the readable part of the entity id. The same helper names the existing automations listed in the duplicate and overlap warnings.
- **Touch and reading:** every button and "show the automation" / "detection" toggle is at least 44 px tall; the smallest texts (10 to 11.5 px) are now 12 px; text contrast is at least 4.5:1 in both themes (the dark red, the light cyan and the light amber are slightly adjusted).
- The card picker stub is now `{}`: the card needs no entity and every option has a default, so the one-line configuration `type: custom:sf-copilot-card` is complete.

### Tests
- `test/lint.js` checks the colour tokens against the three background stops in both themes (4.5:1), and the text of the filled buttons against their fill. The render tests cover names with and without `formatEntityName` (including a failing or empty one), the `exclude` report, the editor (value in, config out, safety keys untouched) and the 44 px / 12 px rules.
