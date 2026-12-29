<p align="center"><img src="assets/logo.png" alt="SF Copilot logo" width="128"></p>

# SF Copilot

**A Home Assistant dashboard card for anyone who does the same small things by hand every day: it finds those habits in your history and proposes the matching automations.** Nothing to configure to start (add the card, that is all); the few options are in the **visual editor**, YAML works too.

[![HACS Default](https://img.shields.io/badge/HACS-default-41BDF5.svg)](https://hacs.xyz) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Open in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=khrom06&repository=SF-Copilot&category=dashboard)

**Your home already knows what you want automated: you do it by hand every day.** SF Copilot reads Home Assistant's own history, finds the
things you keep doing yourself — the same light at the same time, the same switch after the same door, the same appliance turned off after
the same delay — and proposes the automation, with the evidence. Nothing real is created before a **dry run** has run for a week.

**It looks at what you do in the Home Assistant app or dashboard.** Wall switches are ignored at first, because Home Assistant cannot say who
pressed them. To count them too, turn on *physical changes* in the card editor.

No cloud, no AI model, no data leaving the house: plain statistics in your browser, on the history Home Assistant already keeps.

<p align="center"><img src="assets/copilot.webp" alt="SF Copilot: three habits found, a dry run, then the automation created after the dry run" width="420"></p>
<p align="center"><sub>Invented house, fake history: not a real home.</sub></p>

```yaml
type: custom:sf-copilot-card
```

That one line is a complete configuration: every option below has a default.

## Installation

### Home Assistant 2026.11 and later: Marketplace

1. Open **Settings → Marketplace** and search for **SF Copilot**.
2. Open it and press **Install**.
3. **Reload your browser** (or close and reopen the app). Home Assistant loads the card for you, and offers the updates in **Settings** like any other.

[![Open in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=khrom06&repository=SF-Copilot&category=dashboard)

<details><summary>It is not in the list?</summary>

In the Marketplace, choose **Add from link** and paste `https://github.com/khrom06/SF-Copilot`, category **Dashboard**. The Marketplace may ask you to connect a (free) GitHub account first.

</details>

### Older versions: HACS

There is no Marketplace before 2026.11: install [HACS](https://hacs.xyz) first, then search for **SF Copilot** there, press **Download** and reload the browser.

<details><summary>By hand, or dashboards in YAML mode</summary>

* **By hand:** download `sf-copilot.js` from the [latest release](https://github.com/khrom06/SF-Copilot/releases/latest), copy it to `/config/www/`, then **Settings → Dashboards → ⋮ → Resources → Add resource**: URL `/local/sf-copilot.js`, type **JavaScript module**. Reload the browser.
* **YAML mode:** the resource is not added for you. Add it yourself:

```yaml
resources:
  - url: /hacsfiles/SF-Copilot/sf-copilot.js
    type: module
```

</details>

### Add the card

Edit a dashboard → **Add card** → search for **SF Copilot**.

Requires Home Assistant with its history and Activity pages (the `recorder` and `logbook` integrations, on by default). To create automations the signed-in user must be an administrator; other users can read the proposals.

**Languages:** English, French, Spanish, German, Dutch, Italian, Portuguese, Polish, Russian, Chinese and Arabic (right to left), like the other SF cards. Any other language shows English. All translations were written by Claude (an AI), not by professional translators, and may contain mistakes: corrections are welcome as issues or pull requests.

**Names:** entities are shown with the name Home Assistant itself shows (`hass.formatEntityName`, Home Assistant 2026.4 and later, so it follows the "device + entity" naming of 2026.11), then the `friendly_name` attribute on older versions, then the readable part of the entity id.

## Why

Home Assistant is getting easier every month (automatic dashboards, the Marketplace, "Triggered by", AI tasks), but writing an automation
still starts from a blank page: you have to know what to automate, and how. Most homes are full of small routines nobody ever turns into
automations, because nobody notices them any more.

SF Copilot starts from the other end: **from what the people in the house actually do**, and only that.

## What it finds

<p align="center"><img src="assets/dark.png" alt="Dark theme" width="340"> &nbsp; <img src="assets/light.png" alt="Light theme" width="340"></p>

*Invented house ("Alex"): the habits above are made-up data, not a real home.*

| Habit | Example | The automation it proposes |
|---|---|---|
| Same time of day | "Desk lamp on around 19:25, on 17 of the last 20 weekdays" | time trigger, weekdays / weekends / every day |
| Follows the sun | "Porch light on 15 min before sunset, every day for 4 weeks" (the clock time drifts, the sun offset does not) | sun trigger with offset |
| After an event | "Hall light on within a minute after the front door opens, 9 times out of 10" (optionally only at certain hours) | state trigger, time window |
| Turned off after a while | "Towel heater turned off by hand 17 times, usually 40 to 50 min after it came on" | state-for trigger |

Every proposal shows **why**: how many times, out of how many occasions, a strip of the days it happened, and a reliability score.

## What it ignores, on purpose

- What is **already automated**: changes made by automations, scripts (even one a person started) and service accounts (Node-RED,
  AppDaemon… run as system users) are not habits.
- Changes that **nobody signed**: a wall switch, but just as often a device that comes back online. To count them, turn on *physical changes* in the
  editor (`physical: true`).
- **Coincidences**: somebody who switches ten lamps at random moments also hits the same half hour now and then. A time or a duration is only
  proposed when chance alone is unlikely to produce it, given how many things are looked at. In simulated homes with no routine at all, about
  one in ten still gets a proposal; more when a lamp is used every evening within the same three to six hours, because numbers alone cannot tell
  this from a habit. Read the number of days, and let the dry run check it.
- Days Home Assistant does not remember. **Out of the box, Home Assistant keeps 10 days, so the card works on 10 days.** That is enough
  for weekday habits; the examples on this page use a longer history. To find weekend
  habits it must keep 21 days or more: this is changed in the file `configuration.yaml` (example below), then restart. The `days` option of the
  card does not change it. More days take more room on the disk.

  ```yaml
  recorder:
    purge_keep_days: 21
  ```
- Things too regular to be a person (to the minute, every day): that is a timer somewhere.
- Things done together in the same second (a group, a scene): one action, not a habit.
- Entities that change all the time (screensavers, chargers polling): left out before the full history is read.

If the house is already well automated, the card says so, with the numbers, instead of inventing proposals.

## Dry run, then for real

The only way to a real automation (the default, and the recommended one):

1. **Proposal.** Nothing is written by looking at it.
2. **Dry run** (one press) creates an automation that only writes in **Activity** (the logbook, in the sidebar) what it would have done. Its start date is stored in the
   automation itself (a line `sf-copilot-trial-since: …` in its description), so it survives a Home Assistant restart.
3. **Observation** for `trial_days` days (default 7, 1 to 30). The card shows since when it has been on trial and when it last "would have
   acted". It is not offered for promotion while it is younger than that, turned off, or has never acted since it started.
4. **Create it for real** = your explicit validation, **two presses** within 4 s. It creates the real automation and removes the trial. What is
   created is **exactly what was tried** (same trigger, same conditions), even if the habit has moved a little since: the card says so.
   Do not edit the dry run. Create the real automation first, then edit it.
5. **Ignore** hides a proposal for you (saved in your Home Assistant user data, so it follows you on every device).

These rules are checked again in the code at the moment of the write (the trial is read back from Home Assistant, not from what the screen
showed), so a stale button, a trial deleted or edited by hand, or a page left open for days cannot skip them. An automation that already
exists under the same id (you edited it by hand) is **never overwritten**: the card says so and writes nothing.

`require_trial: false` brings back a direct "Create the automation" (still two presses). Not recommended: you give up the observation.

Created automations are ordinary ones: they are in Settings → Automations, editable like any other, named `SF Copilot · …`. The card only
ever creates or deletes **its own** automations (ids `sf_copilot_…`; a test fails if the code tries to write anything else).

## What it will never propose by default

Some actions are dangerous to automate from a statistical habit (a door you unlock every evening is not a reason to unlock it by itself).
The engine can still *see* the habit; the safety policy decides what may become an automation:

| Action | Default | Needs in `allow` |
|---|---|---|
| lights, switches, fans, input_booleans on / off | allowed | – |
| lock a door (`lock.lock`) | allowed | – |
| change a thermostat mode | allowed, **flagged "sensitive"** | – |
| close a cover (shutter, blind…) | allowed, **flagged "sensitive"** | – |
| **unlock** a door (`lock.unlock`) | **blocked** | `unlock` |
| **open** a cover (`cover.open_cover`), any kind | **blocked** | `open_cover` |
| open or close a **garage door, a gate or an entrance door** (cover) | **blocked** | `open_cover` (to open) **and** `access` |
| switch on or off what **drives** a garage door, a gate or a door latch (switch, input_boolean) | **blocked** | `access` |

Blocked proposals are not offered; the card tells you how many there are and lists them, so that nothing is hidden. Allowed risky actions
carry a visible ⚠ badge. The policy applies to the dry run too (nothing is "tried" that could not be created).

```yaml
type: custom:sf-copilot-card
allow: [unlock]        # only if you really want it; unknown entries are ignored
```

How a garage door or a gate is recognised: by Home Assistant's `device_class`, or, when there is none, by its **name** or its entity id
("Garage door", "Portail", "Garagentor", "Cancello"…). A switch called "Garage light", "Garage plug" or "Garage pump" is not blocked. A smart
plug that you renamed "Garage door" is. Both ways, opening and closing, are blocked unless you allow it yourself (option `allow: [access]`).

Limit: a motor called "Relay 3", with no class and no telling name, looks like any other switch. **Rename it, or add it to `exclude`.**

## Hours and days

Hours and days are those of your **Home Assistant** (Settings → System → General → time zone), not those of the phone or the computer: the card
gives the same result when you open it from another country.

## Permissions

Only administrators can create automations. Other users can only read the proposals. Home Assistant itself enforces this.

## What the detection can and cannot tell you

- It is **statistics on a history, not knowledge**: "done by hand 17 days out of 20" is a correlation. A habit can have a reason the
  history cannot show (guests, a holiday, a broken sensor). The reliability score is deliberately cautious on few occasions, and the dry run
  exists to check the proposal against real life before it can act.
- A change counts as a human action only when it was made through Home Assistant **by a user linked to a `person` entity**. If no person is
  linked to your account, your actions are classed as automatic and ignored: the card warns about it, and a "Counted: N by people · N
  automatic · N unsigned" line (expandable) says how the changes were classified and why (automation, script, account with no person,
  no context, other). Nothing is reclassified as human to make a result appear.
- It compares each proposal with your existing automations and hides what you already have. It cannot read them all (those written in files, for
  example): **"nothing found" does not mean "no duplicate"**. Look at Settings → Automations before you create one.
- Changes with no context at all (wall switches, but also integrations syncing) are ignored unless `physical: true`.

## Options

Most options are in the **visual editor** (card → ⋮ → Edit): days of history, proposals shown, days of dry run, entities never to propose, "physical" changes, colours and style. `allow` and `require_trial` are **YAML only, on purpose**: they relax the safety rules, so they stay a conscious act (the editor keeps them untouched when they are there, and never loses a key it does not show).

```yaml
type: custom:sf-copilot-card
days: 21            # history analysed, 7 to 60
max: 8              # proposals shown
exclude:            # never proposed (an id that does not exist is reported on the card)
  - light.night_light
physical: false     # true: changes with no context count as manual actions
trial_days: 7       # days a dry run must have run before it can become real, 1 to 30
require_trial: true # false: allow creating without a dry run (not recommended)
allow: []           # unlock, open_cover, access: actions blocked by default (see above)
theme: auto         # see "Colours and style" below
# motion: "off"     # optional: no animation
```

**Colours and style.** Edit the card, open **Colours and style** at the top: dark, light, the colours of Home Assistant or your own two colours, and three styles (Neon, Calm, Glass). Nothing to write.

<p align="center"><img src="assets/anim/styles.gif" alt="The same card in Neon, Calm, Glass and with chosen colours" width="420"></p>

- **All your SF cards at once:** press **Use this look for all my SF cards** (administrators only), then press it again to confirm. SF Cards and the other SF projects follow too, once updated.
- **One card only:** choose what you want and save. What is written on a card always wins.
- **Glass** lets the background of the dashboard show through. It looks best with a background picture. If a tablet gets slow, choose **Calm**.

In YAML, or in your own Home Assistant theme file (a line such as `sf-look: calm`):

| Option | Theme variable | Values |
|---|---|---|
| `theme` | `--sf-theme` | `auto` (follows Home Assistant, what you get if you choose nothing), `dark`, `light`, `ha` (the colours of Home Assistant), `custom` (your colours) |
| `background` | `--sf-background` | with `custom`: `"#rrggbb"` |
| `accent` | `--sf-accent` | `cyan` (default), `amber`, `green`, `pink`, `red` or `"#rrggbb"` |
| `look` | `--sf-look` | neon if you choose nothing, `calm` (no glow, no corner brackets), `glass` |
| `glass` | `--sf-glass` | with `look: glass`: `frosted`, `balanced` (default), `clear` |
| `motion` | `--sf-motion` | `"off"` stops every animation (your device's *reduce motion* setting is followed anyway). Not in the visual editor |

## Uninstall

1. **Settings → Automations & Scenes**: search *SF Copilot*. Delete the dry runs, and the automations you no longer want. The others keep working without the card.
2. Remove the card from your dashboards.
3. **Settings → Marketplace → SF Copilot → ⋮ → Remove** (or the same in HACS), then reload the browser.

## Troubleshooting

* **"Custom element doesn't exist: sf-copilot-card"**: the file is not loaded. Check **Settings → Dashboards → ⋮ → Resources** for an `sf-copilot.js` entry of type *JavaScript module* (the Marketplace / HACS adds it for you, except on YAML-mode dashboards: see above), then hard-refresh the browser. Open the file's URL in a browser tab: it must show JavaScript, not a "404".
* **Still the old version after an update:** hard-refresh (Ctrl+Shift+R). In the mobile app: **Settings → Companion app → Debugging → Reset frontend cache** (the label can vary with the app version). The browser console prints `SF-COPILOT v…` when the file loads, and warns if two copies are loaded.
* **No buttons, only proposals:** your Home Assistant user is not an administrator (or Home Assistant did not say). Creating automations needs an administrator.
* **"No habit regular enough…" or a warning about people:** link each person to their account (**Settings → People**), otherwise nothing you do counts as a human action. The "Counted: …" line explains how the changes were classified.
* **"Entity not found: …"** under the card: an entity id in `exclude` does not exist (typo, renamed or deleted entity), so it is not excluded. Fix it in the visual editor.
* **"Could not read the history":** the recorder or the logbook is off, or Home Assistant is still starting. Press *Retry*.
* Cards come from the community: Home Assistant does not test or support them. Report problems [here](https://github.com/khrom06/SF-Copilot/issues).

## Technical details

<details><summary>Permissions, and how existing automations are compared</summary>

- The card shows buttons only when Home Assistant says `user.is_admin === true`. If that is unknown or malformed, the card is read-only
  (fail closed), and it checks again when you press a button, since rights can change while a page is open.
- **That is a display rule, not a protection.** The real protection is Home Assistant's: `GET`, `POST` and `DELETE` on
  `/api/config/automation/config/…` are `@require_admin` in Home Assistant Core. `./test/server-permissions.sh` checks it against *your*
  server with a non-administrator token (the automated suite cannot: it uses a fake server). It is meant for developers.
- Reading the logbook is available to every user, filtered by what they can see.
- It reads your existing automations (administrators only: that is an admin API) and compares them with each proposal, on what is
  written in them, never by running them:
  **duplicate** (same entity, same action, same trigger: same time within 30 min, same sun event, same state trigger, same delay, at least on the same days) → the
  proposal is hidden, counted and named, and a real creation is refused if one appears during the dry run (disabled ones do not count);
  **overlap** (acts on the same entity another way, or the opposite) → a ⚠ badge with the automation's name;
  **maybe** (a script, scene, template, label or blueprint that names the entity) → a ⚠ badge. Device and area targets,
  and the "Device" actions of the visual editor, are resolved with the registry.
  Limits: at most 400 automations are read; those written in YAML files (`packages/…`, `automations.yaml` entries Home Assistant cannot
  open in its editor) cannot be read, are counted as such, and are only reported as "maybe" when Home Assistant's own search says they
  touch the entity. Templates and scripts are never evaluated. **"Nothing found" is not "no duplicate".** Look at Settings → Automations
  before promoting.

</details>

## Development

```bash
./test/run.sh                  # build check, reliability rules (incl. colour contrast), engine tests in 5 time zones, card tests in headless Chrome
./test/server-permissions.sh   # live: Home Assistant refuses a non-administrator (needs your URL and a non-admin token)
```

`src/10-engine.js` (habit detection) and `src/20-automation.js` (automation builder) are pure functions with no DOM: they are tested in
node on synthetic histories where the right answer is known, including the cases that must give nothing.

## License

MIT. Part of the SF family ([SF Cards](https://github.com/khrom06/SF-Cards)).
