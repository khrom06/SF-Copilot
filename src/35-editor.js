/* ================================================================== EDITOR */
/*
 * Visual editor (getConfigElement), built on Home Assistant's own <ha-form>: history length, proposals shown, dry-run length, entities never
 * to propose, "physical" changes, colours and style. Only these fields are written back; every other key stays exactly as it was. Deliberately NOT in the
 * editor: `allow` (unlocking, opening covers and garage doors) and `require_trial` (skipping the dry run). Those two relax the safety rules,
 * so they stay a conscious act in YAML (see the README); the editor keeps them untouched when they are there.
 */
// Loads Home Assistant's form components (ha-form, ha-entity-picker), which the frontend only loads on demand: creating the Entities card's
// editor makes it load them. Same technique as SF-Cards. Without it the editor could stay empty on a freshly loaded page.
let _sfcpFormReady;
const sfcpLoadHaForm = () => {
  if (!_sfcpFormReady) _sfcpFormReady = (async () => {
    try {
      if (customElements.get("ha-form") && customElements.get("ha-entity-picker")) return;
      const helpers = await window.loadCardHelpers();
      const c = await helpers.createCardElement({ type: "entities", entities: [] });
      await c.constructor.getConfigElement();
    } catch (e) { /* the form appears as soon as Home Assistant has loaded its components */ }
  })();
  return _sfcpFormReady;
};
const SFCP_ED_DEFAULTS = { days: 21, max: 8, trial_days: 7, physical: false };
class SfCopilotEditor extends HTMLElement {
  constructor() { super(); this._cfg = {}; this._hass = null; this._form = null; this._l = null; }
  connectedCallback() { sfcpLoadHaForm(); if (this._sec) this._sec.join(); }
  disconnectedCallback() { if (this._sec) this._sec.leave(); }
  setConfig(c) { this._cfg = { ...c }; this._sync(true); }
  set hass(h) { this._hass = h; this._sync(false); }
  get hass() { return this._hass; }
  _language() { const h = this._hass, l = String((h && ((h.locale && h.locale.language) || h.language)) || "en").slice(0, 2); return l in SFCP_T ? l : "en"; }
  schema() {
    const L = this._language(), num = (name, min, max) => ({ name, selector: { number: { min, max, step: 1, mode: "box" } } });
    return [num("days", 7, 60), num("max", 1, 30), num("trial_days", 1, 30), { name: "exclude", selector: { entity: { multiple: true } } }, { name: "physical", selector: { boolean: {} } }];
  }
  data() { const c = this._cfg, ex = Array.isArray(c.exclude) ? c.exclude : c.exclude ? [c.exclude] : []; return { ...SFCP_ED_DEFAULTS, ...c, exclude: ex.filter((x) => typeof x === "string") }; }
  // A value equal to its default is not written unless it was already in the configuration: the YAML stays as short as the user left it.
  merge(v) {
    const out = { ...this._cfg };
    for (const f of this.schema()) {
      const x = v[f.name], was = f.name in this._cfg;
      if (x === undefined || x === null || x === "" || (Array.isArray(x) && !x.length) || (!was && x === SFCP_ED_DEFAULTS[f.name])) delete out[f.name]; else out[f.name] = x;
    }
    return out;
  }
  _sync(dataChanged) {
    if (!this._form) { this._form = document.createElement("ha-form"); this._form.addEventListener("value-changed", (ev) => this._changed(ev)); this.appendChild(this._form); dataChanged = true; }
    const f = this._form, L = this._language();
    if (this._l !== L) { this._l = L; f.computeLabel = (s) => sfcpTr(L, "ed_" + s.name); f.computeHelper = (s) => ("ed_help_" + s.name in SFCP_T.en ? sfcpTr(L, "ed_help_" + s.name) : ""); f.schema = this.schema(); }
    f.hass = this._hass;
    if (dataChanged) f.data = this.data();
    if (!this._sec) { this._sec = SFLook.section(this.localName.replace(/-editor$/, ""), (o) => this._recolor(o)); this.prepend(this._sec.el); if (this.isConnected) this._sec.join(); }
    this._sec.set(this._cfg, this._hass, L);
  }
  // The colours and the style have their own section (src/01-look.js): only these options change, "" removes one.
  _recolor(o) {
    const c = { ...this._cfg }; for (const [k, v] of Object.entries(o)) if (v) c[k] = v; else delete c[k];
    this._cfg = c; this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: c }, bubbles: true, composed: true }));
  }
  _changed(ev) {
    ev.stopPropagation();
    this._cfg = this.merge((ev.detail && ev.detail.value) || {});
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._cfg }, bubbles: true, composed: true }));
  }
}
if (!customElements.get("sf-copilot-card-editor")) customElements.define("sf-copilot-card-editor", SfCopilotEditor);
SfCopilotCard.sfLook = 1;   // tells the popups of SF-Cards that this card understands the colours and the Glass style
SfCopilotCard.getConfigElement = () => document.createElement("sf-copilot-card-editor");
