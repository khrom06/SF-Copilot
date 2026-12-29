# Changelog

Earlier versions (0.1.x, 0.2.0): see the [releases](https://github.com/khrom06/SF-Copilot/releases) and the git history.

## [Unreleased]

## [0.5.0] - 2026-12-29
**Choose the colours and the style of the card, or of all your SF cards at once.**

### What you need to do
Nothing. If you had chosen nothing, your card looks the same as before.

### Added
- **Colours and style**, a new section at the top of the visual editor: dark, light, the colours of Home Assistant, or your own two colours. It replaces the "Theme" field.
- **Glass style**: the background of the dashboard shows through the card, with three levels of transparency.
- **One button for all your SF cards**, those of SF Cards and of the other SF projects included (once updated). It can be undone.

### Changed
- If you already chose a look for all your cards in SF Cards, this project now follows it. To keep a card as it was, choose its own colours and style.
- The file is bigger (about 48 KB more): it now contains the colours and the Glass style.

## [0.4.0] - 2026-12-22
**Fewer false habits, exactly the automation you tried, and now in eleven languages.**

**What you need to do:** nothing. Dry runs in progress go on, with their start date. Some proposals may disappear: they were probably chance, not habits.

### Added
- **Eleven languages**: Spanish, German, Dutch, Italian, Portuguese, Polish, Russian, Chinese and Arabic join English and French. They were translated by an AI: corrections are welcome.
- `look: calm`, `accent` and `motion: "off"`, as in SF Cards. Your Home Assistant theme file can set them for all the SF cards at once (see the README).

### Fixed
- **Keyboard: "Create it for real" and "Create the automation" could not be confirmed.** The focus was lost when the button became "Confirm?". It now stays there.
- **With an empty history, the card said that "the house is already well automated".** It now says what it found, without guessing.
- **The automation created is now exactly the one you tried**, even if your habit has changed a little since. A dry run edited by hand is refused.
- **Fewer false habits.** The card used to propose things you did at random times, or switched off after a random time. This is now rare, but it can still happen with a lamp used every evening. Check the number of days shown, and let the dry run confirm.
- **Nothing was found with Home Assistant's default history (10 days).** The days it does not remember counted as days without the habit.
- **A gate or a garage door driven by a plain switch or a smart plug is recognised by its name** ("Garage door", "Portail1"…) and blocked, like a cover without a device class. Network and USB ports are not mistaken for gates, nor a "Garage light" or a "Garage plug", whatever their id.
- **Two habits of the same lamp stay apart** (6:55 on weekdays, 8:20 at the weekend): creating, trying or ignoring one no longer hides the other.
- A dry run stays attached to its proposal when the habit moves by up to half an hour. Before, it could lose its *Stop* and *Create* buttons.
- A device with a strange name could cause a wrong message during the dry run (its name was read as a template).
- A shutter or a lock used from the app now counts as an action by a person.
- The same action is proposed once, with its best explanation, instead of up to four times.
- A configuration changed while the card was reading the history was ignored.
- The number of days shown is the number of days Home Assistant really remembers; the line that explains how the actions were counted uses plain words and the same number as the title.
- README: installation first, uninstall, technical details at the end.
- Hours and days follow Home Assistant's time zone, not the browser's.
- Automations started by a sensor no longer start when that sensor only comes back online.
- Existing automations: "Device" actions of the visual editor are recognised; a weekday and a weekend automation together count as "every day"; one that only runs at the weekend no longer hides a weekday proposal; disabled triggers and actions are not counted.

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
