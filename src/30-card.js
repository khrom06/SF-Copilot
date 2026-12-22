/* ==================================================================== CARD */
/*
 * custom:sf-copilot-card — reads the logbook, finds the habits (10-engine.js) and proposes automations with their evidence.
 * Nothing is created without a person asking, and a real automation only ever comes after a dry run: "Dry run" creates an automation that
 * only writes in the logbook what it would have done; once it has run for `trial_days` days AND has acted at least once, "Create it for
 * real" (two presses) replaces it by the real one. Both are ordinary automations, visible and editable in Settings → Automations.
 * Unlocking, opening covers and garage / gate / door covers are never proposed unless `allow` says so (see sfcpRisk in 20-automation.js).
 * Only a user whose is_admin is exactly true gets buttons; the server (Home Assistant) is what really refuses the others.
 *
 * type: custom:sf-copilot-card
 * days: 21                 # history analysed (7 to 60)
 * exclude: [light.x]       # entities never proposed
 * physical: false          # true: changes with no context at all (wall switches…) count as manual actions
 * trial_days: 7            # how long a dry run must have run before it can become real (1 to 30)
 * require_trial: true      # false: lets "Create" skip the dry run (not recommended)
 * allow: []                # [unlock, open_cover, access]: actions that are blocked by default
 * max: 8                   # proposals shown
 * theme: dark | light | auto
 * look: calm, accent: amber | green | pink | red | "#rrggbb", motion: "off"   # as in the other SF cards; also read from the theme (--sf-look…)
 */
const SFCP_SEL = /^[a-z0-9_]+\.[a-z0-9_]+$/;
const SFCP_OWN = /^sf_copilot_(trial_)?[a-z0-9]+$/;
const SFCP_CTX_CLASSES = ["door", "window", "opening", "garage_door", "motion", "occupancy", "presence"];
class SfCopilotCard extends HTMLElement {
  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("sf-copilot-card: config required");
    const n = (v, d, lo, hi) => { const x = Number(v); return isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d; };
    this._config = { days: n(config.days, 21, 7, 60), max: n(config.max, 8, 1, 30), physical: config.physical === true, trial_days: n(config.trial_days, 7, 1, 30), require_trial: config.require_trial !== false,
      allow: (Array.isArray(config.allow) ? config.allow : []).filter((x) => SFCP_ALLOW.includes(x)), theme: ["dark", "light"].includes(config.theme) ? config.theme : "", look: config.look, accent: config.accent, motion: config.motion,
      exclude: (Array.isArray(config.exclude) ? config.exclude : config.exclude ? [config.exclude] : []).filter((x) => typeof x === "string" && SFCP_SEL.test(x)),
      excludeAsked: (Array.isArray(config.exclude) ? config.exclude : config.exclude ? [config.exclude] : []).filter((x) => typeof x === "string" && x.trim()).slice(0, 50) };   // as written, to say when an entity of the list does not exist
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    this._res = null; this._err = null; this._render();
    if (this._hass && this.isConnected) this._scan();
  }
  set hass(h) {
    const first = !this._hass; this._hass = h;
    if (first && this._config && this.isConnected) this._scan();
    if (first && !this._ignored) this._loadIgnored();
    // only re-render when what is shown can change (automations created or triggered, language, theme), not on every state change
    const sig = this._sig();
    if (sig !== this._lastSig) { this._lastSig = sig; this._render(); this._loadSince(); }
  }
  get hass() { return this._hass; }
  connectedCallback() { this._css = null; if (this._hass && this._config && !this._res && !this._busy) this._scan(); this._render(); }
  disconnectedCallback() { if (this._armT) { clearTimeout(this._armT); this._armT = null; } this._armed = null; }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 12, rows: "auto", min_columns: 6 }; }
  // Every option has a default and the card needs no entity: the one-line configuration `type: custom:sf-copilot-card` is complete, so the stub adds nothing.
  static getStubConfig() { return {}; }

  get _lang() { const h = this._hass, l = String((h && ((h.locale && h.locale.language) || h.language)) || "en").slice(0, 2); return l in SFCP_T ? l : "en"; }
  _t(k, v) { return sfcpTr(this._lang, k, v); }
  _esc(v) { return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  // Display name of an entity. Home Assistant 2026.11 changed the default name to "device + entity" and plans to deprecate `friendly_name`, so the
  // frontend is asked first: hass.formatEntityName(stateObj) (2026.4+, the function the built-in cards use; with no `name` argument it returns the
  // default name they show). Older frontends: friendly_name, then the object id of the entity ("desk_lamp" -> "desk lamp").
  // `alias` (optional): the name to use when Home Assistant gives none (an automation's own alias), before the readable entity id.
  _name(id, alias) {
    const h = this._hass, s = h && h.states && h.states[id];
    if (s && typeof h.formatEntityName === "function") { try { const n = h.formatEntityName(s); if (typeof n === "string" && n.trim()) return n.trim(); } catch (e) { /* unexpected frontend: fall back */ } }
    const f = s && s.attributes && s.attributes.friendly_name;
    return typeof f === "string" && f.trim() ? f.trim() : typeof alias === "string" && alias.trim() ? alias.trim() : String(id).split(".").pop().replace(/_/g, " ");
  }
  // Look shared with SF-Cards: the card's own option wins, then the variable of the Home Assistant theme (--sf-theme, --sf-look, --sf-accent, --sf-motion).
  _opt(k) {
    const own = this._config[k]; if (own !== undefined && own !== null && own !== "") return String(own).trim().toLowerCase();
    const th = this._hass && this._hass.themes;
    if (!this._css || this._css.th !== th) {   // read once per theme: getComputedStyle on every state change would be slow
      if (!this.isConnected) return ""; const cs = getComputedStyle(this.parentElement || this), o = { th };
      for (const n of ["theme", "look", "accent", "motion"]) o[n] = cs.getPropertyValue("--sf-" + n).trim().replace(/['"]/g, "").toLowerCase(); this._css = o;
    }
    return this._css[k] || "";
  }
  _dress() {
    const acc = this._opt("accent"), hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(acc), at = { theme: this._theme(), dir: this._lang === "ar" ? "rtl" : "ltr", look: this._opt("look") === "calm" ? "calm" : "", accent: ["amber", "green", "pink", "red"].includes(acc) ? acc : "", motion: ["off", "false", "none"].includes(this._opt("motion")) ? "off" : "" };
    for (const [k, v] of Object.entries(at)) if (v) { if (this.getAttribute(k) !== v) this.setAttribute(k, v); } else this.removeAttribute(k);
    if (hex) { this.style.setProperty("--c", acc); this.style.setProperty("--c-rgb", (hex[1].length === 3 ? [...hex[1]].map((x) => x + x) : hex[1].match(/../g)).map((x) => parseInt(x, 16)).join(" ")); } else { this.style.removeProperty("--c"); this.style.removeProperty("--c-rgb"); }
  }
  _theme() { const t = this._opt("theme"); return t === "light" ? "light" : t === "dark" ? "dark" : this._hass && this._hass.themes && this._hass.themes.darkMode === false ? "light" : "dark"; }
  // Automations already made from a proposal: their ids carry the proposal id.
  _made() {
    const out = {}; if (!this._hass) return out;
    for (const [eid, s] of Object.entries(this._hass.states)) {
      if (!eid.startsWith("automation.")) continue; const m = /^sf_copilot_(trial_)?([a-z0-9]+)$/.exec(String(s.attributes.id || "")); if (!m) continue;
      (out[m[2]] = out[m[2]] || {})[m[1] ? "trial" : "real"] = { entity: eid, id: s.attributes.id, last: s.attributes.last_triggered, since: s.last_changed, state: s.state };
    }
    return out;
  }
  _sig() { if (!this._hass) return ""; const m = this._made(); return [this._lang, this._theme(), this._opt("look"), this._opt("accent"), this._opt("motion"), this._admin(), !!this._hass.user, JSON.stringify(m)].join("|"); }

  // Fail closed: only an explicit is_admin === true is an administrator. (This only decides what the card SHOWS: Home Assistant itself
  // refuses config/automation/config to non-administrators, @require_admin on GET, POST and DELETE.)
  _admin() { const u = this._hass && this._hass.user; return !!u && u.is_admin === true; }
  _policy() { const h = this._hass; return { allow: this._config.allow, dc: (id) => { const s = h && h.states && h.states[id]; return s && s.attributes ? s.attributes.device_class : undefined; }, name: (id) => this._name(id) }; }
  // The automations made from proposal `p`: by its id, or by one it had before the habit moved. A neighbour counts only when its hour and its days
  // fit (read from the automation itself): the 6:55 lamp of the weekdays is not the 8:20 lamp of the weekend. Never one that belongs to another proposal.
  _near(p, ok) { const others = new Set(((this._res && this._res.proposals) || []).map((x) => x.id)); return (p.near || []).find((n) => !others.has(n) && ok(n)); }
  _mine(p, made) {
    made = made || this._made(); if (made[p.id]) return made[p.id];
    const k = this._near(p, (n) => made[n] && (made[n].trial ? sfcpSameHabit(p, sfcpHabitOf((this._tried || {})[n])) : sfcpSameHabit(p, sfcpHabitOf((this._real || {})[n]), true))); return k ? made[k] : {};
  }
  _isIgnored(p) { const ign = this._ignored || new Set(); return ign.has(p.id) || !!this._near(p, (n) => ign.has(n) && sfcpSameHabit(p, (this._about || {})[n])); }
  // Hour and days behind every id the card knows (dry runs, created automations, refusals).
  _known() { const out = { ...(this._about || {}) }; for (const l of [this._real, this._tried]) for (const [id, c] of Object.entries(l || {})) { const i = sfcpHabitOf(c); if (i) out[id] = i; } return out; }
  _trialKey(m) { return String(m.trial.id).replace("sf_copilot_trial_", ""); }

  // ---------------------------------------------------------------- data
  async _ws(msg) { return this._hass.callWS(msg); }
  async _scan() {
    if (this._busy || !this._hass || !this._hass.callWS) return;
    const asked = this._config; this._busy = true; this._err = null; this._autos = null; this._cov = null; this._step = this._t("loading"); this._render();
    try {
      const h = this._hass, ex = new Set(this._config.exclude), reg = h.entities || {}, now = Date.now(), t0 = now - this._config.days * SFCP_DAY;
      const visible = (id) => !ex.has(id) && !(reg[id] && (reg[id].hidden || reg[id].entity_category));
      const act = Object.keys(h.states).filter((id) => SFCP_STATES[sfcpDomain(id)] && visible(id));
      const ctx = Object.keys(h.states).filter((id) => visible(id) && (sfcpDomain(id) === "person" || (sfcpDomain(id) === "binary_sensor" && SFCP_CTX_CLASSES.includes(h.states[id].attributes.device_class))));
      const humans = new Set(Object.values(h.states).filter((s) => s.entity_id.startsWith("person.") && s.attributes.user_id).map((s) => s.attributes.user_id));
      const log = async (ids, from) => { const out = []; for (let i = 0; i < ids.length; i += 60) { const r = await this._ws({ type: "logbook/get_events", start_time: new Date(from).toISOString(), end_time: new Date(now).toISOString(), entity_ids: ids.slice(i, i + 60) }); if (Array.isArray(r)) out.push(...r); } return out; };
      // 1. two days of everything, to leave out the entities that change all the time (screensavers, chargers polling…): never habits,
      //    and they would make the full request heavy
      const rate = {}; for (const x of await log([...act, ...ctx], now - 2 * SFCP_DAY)) if (x && x.entity_id) rate[x.entity_id] = (rate[x.entity_id] || 0) + 1;
      const keepA = act.filter((id) => (rate[id] || 0) / 2 <= 40), keepC = ctx.filter((id) => (rate[id] || 0) / 2 <= 150);
      this._step = this._t("loading2", { n: keepA.length + keepC.length }); this._render();
      // 2. the whole period for the rest
      const all = await log([...keepA, ...keepC], t0), ctxSet = new Set(keepC), events = [], contexts = [];
      // how the changes were classified, and why: what people see when "nothing is found" because nobody is linked to a person
      const diag = { humans: humans.size, me: !!(h.user && humans.has(h.user.id)), cause: { human: 0, auto: 0, physical: 0 }, why: {}, unlinked: new Set() };
      for (const x of all) {
        if (!x || typeof x.entity_id !== "string" || typeof x.state !== "string" || !isFinite(x.when)) continue;
        const t = x.when * 1000;
        if (ctxSet.has(x.entity_id)) contexts.push({ e: x.entity_id, s: x.state, t });
        else { const w = sfcpWhy(x, humans); events.push({ e: x.entity_id, s: x.state, t, cause: w.cause });
          if ((SFCP_STATES[sfcpDomain(x.entity_id)] || []).includes(x.state)) { diag.cause[w.cause]++; diag.why[w.why] = (diag.why[w.why] || 0) + 1; if (w.why === "unlinked_user") diag.unlinked.add(x.context_user_id); } }
      }
      this._diag = diag;
      const cfg = h.config || {};
      this._data = { events, contexts, t0, t1: now, lat: cfg.latitude, lon: cfg.longitude, tz: cfg.time_zone };
      this._analyze();
    } catch (e) { this._err = String((e && (e.message || e.code)) || e).slice(0, 200); }
    this._busy = false; if (asked !== this._config) { this._res = null; return this._scan(); }   // the configuration changed meanwhile
    this._render();
    this._loadAutos().then((r) => r && this._relate().then(() => { this._cover(); this._render(); }), () => {});
  }
  // When each dry run started, from the automation's own description (administrators only: reading it is an admin API). Cached; forgotten when the trial goes.
  async _loadSince() {
    if (!this._hass || !this._admin() || this._sinceBusy) return;
    const made = Object.entries(this._made()), trials = made.filter(([, m]) => m.trial).map(([id]) => id), reals = made.filter(([, m]) => m.real).map(([id]) => id); this._since = this._since || {}; this._tried = this._tried || {}; this._real = this._real || {};
    for (const id of Object.keys(this._real)) if (!reals.includes(id)) delete this._real[id];
    for (const id of Object.keys(this._since)) if (!trials.includes(id)) { delete this._since[id]; delete this._tried[id]; }
    const todo = trials.filter((id) => !(id in this._since)), todoR = reals.filter((id) => !(id in this._real)); if (!todo.length && !todoR.length) return;
    this._sinceBusy = true;
    for (const id of todoR) { try { this._real[id] = await this._get(`sf_copilot_${id}`); } catch (e) { this._real[id] = null; } }
    for (const id of todo) { try { const c = await this._get(`sf_copilot_trial_${id}`); this._since[id] = sfcpTrialSince(c && c.description); this._tried[id] = c; } catch (e) { this._since[id] = null; } }
    this._sinceBusy = false; this._analyze(); this._render();   // a habit that has moved can now be tied to its automation
  }
  // Existing automations, read once per scan (administrators only: the config API is admin-only), to tell what a proposal would duplicate.
  // Reads at most 400, six at a time; the ones without an id (YAML) cannot be read and are counted, never guessed.
  async _loadAutos(fresh) {
    if (!this._hass || !this._admin()) return null;
    if (this._autos && !fresh) return this._autos;
    const h = this._hass, list = Object.values(h.states).filter((s) => s.entity_id.startsWith("automation.")), items = [];
    const hasId = (s) => typeof s.attributes.id === "string" && s.attributes.id, mine = list.filter((s) => hasId(s) && !SFCP_OWN.test(s.attributes.id)), todo = mine.slice(0, 400);
    const lost = new Set([...list.filter((s) => !hasId(s)), ...mine.slice(400)].map((s) => s.entity_id)); let i = 0;
    const worker = async () => { while (i < todo.length) { const s = todo[i++]; try { const c = await this._get(s.attributes.id); if (c) items.push({ entity_id: s.entity_id, id: s.attributes.id, alias: this._name(s.entity_id, c && c.alias), off: s.state === "off", config: c }); else lost.add(s.entity_id); } catch (e) { lost.add(s.entity_id); } } };
    await Promise.all(Array.from({ length: 6 }, worker));
    const r = { items, unread: lost.size, lost, n: items.length }; if (!fresh) this._autos = r; return r;
  }
  _reg() { const h = this._hass, ids = this._ids || {}; return (id) => { const e = h && h.entities && h.entities[id], d = e && e.device_id && h.devices && h.devices[e.device_id]; return { id: ids[id], device_id: e && e.device_id, area_id: (e && e.area_id) || (d && d.area_id) }; }; }
  // An automation made with "Device" names the entity by its registry id, which the frontend does not hold: asked once, only when there is one.
  async _loadIds(items) {
    items = items || (this._autos && this._autos.items); if (!items || !this._res || !items.some((a) => sfcpLeaves(a.config).some(sfcpIsDevice))) return;
    this._ids = this._ids || {}; const todo = [...new Set(this._res.proposals.map((p) => p.entity))].filter((e) => !(e in this._ids)); if (!todo.length) return;
    try { const r = (await this._ws({ type: "config/entity_registry/get_entries", entity_ids: todo })) || {}; for (const e of todo) this._ids[e] = r[e] && typeof r[e].id === "string" ? r[e].id : undefined; } catch (err) { /* reported as "maybe" */ }
  }
  // Automations that cannot be read (written in YAML files, packages…) are still found through Home Assistant's own "related" search, and
  // reported as "maybe": we know they touch the entity, not what they do.
  async _relate() {
    await this._loadIds();
    if (!this._autos || !this._res || !this._hass.callWS) return; this._rel = this._rel || {};
    const ents = [...new Set(this._res.proposals.map((p) => p.entity))].filter((e) => !(e in this._rel) && this._autos.lost.size);
    for (const e of ents) { try { const r = await this._ws({ type: "search/related", item_type: "entity", item_id: e }); this._rel[e] = r && Array.isArray(r.automation) ? r.automation.filter((x) => typeof x === "string") : []; } catch (err) { this._rel[e] = []; } }
  }
  _cover() {
    if (!this._autos || !this._res) return; this._cov = {};
    for (const p of this._res.proposals) {
      const c = this._cov[p.id] = sfcpOverlap(p, this._autos.items, { reg: this._reg() }), st = this._hass.states;
      for (const a of (this._rel && this._rel[p.entity]) || []) if (this._autos.lost.has(a) && !SFCP_OWN.test(String((st[a] && st[a].attributes.id) || ""))) c.unknown.push({ entity_id: a, alias: this._name(a), off: !!(st[a] && st[a].state === "off") });
    }
  }
  // Habits from the history read once: "less clear habits" only loosens the thresholds, it does not read the history again.
  // Loose = 4 days instead of 5, half of the days instead of 60 %, one time in two after an event instead of 60 %, and more room left to chance.
  _analyze() {
    if (!this._data) return;
    const loose = !!this._loose, options = { physical: this._config.physical, max: 30, skip: [...(this._ignored || [])], prefer: Object.keys(this._made()), known: this._known(), ...(loose ? { minDays: 4, support: 0.45, confidence: 0.5, chance: 0.5 } : {}) };
    this._res = sfcpAnalyze({ ...this._data, options }); this._res.at = this._data.t1; this._res.loose = loose; this._cover(); if (this._autos && this._rel) this._relate().then(() => { this._cover(); this._render(); });
  }
  // Ignored proposals: per Home Assistant user (frontend user data, follows the person on every device), browser storage as a fallback.
  async _loadIgnored() {
    this._ignored = new Set(); this._about = {};
    const read = (v) => { const l = Array.isArray(v) ? v : v && Array.isArray(v.ignored) ? v.ignored : null; if (!l) return; this._ignored = new Set(l.filter((x) => typeof x === "string").slice(0, 500)); for (const [k, i] of Object.entries((v && v.about) || {})) if (this._ignored.has(k) && i && typeof i === "object") this._about[k] = i; };
    try { const r = await this._ws({ type: "frontend/get_user_data", key: "sf_copilot" }); read(r && r.value); }
    catch (e) { try { read(JSON.parse(localStorage.getItem("sf-copilot-ignored") || "[]")); } catch (e2) { /* no storage */ } }
    if (this._data && this._ignored.size) this._analyze();
    this._render();
  }
  async _saveIgnored() {
    const v = [...this._ignored].slice(-500), value = { ignored: v, about: Object.fromEntries(v.filter((k) => (this._about || {})[k]).map((k) => [k, this._about[k]])) };
    try { await this._ws({ type: "frontend/set_user_data", key: "sf_copilot", value }); }
    catch (e) { try { localStorage.setItem("sf-copilot-ignored", JSON.stringify(value)); } catch (e2) { /* no storage */ } }
  }

  // ---------------------------------------------------------------- texts
  _verb(p) {
    const d = sfcpDomain(p.entity), s = p.state;
    if (d === "input_boolean") return this._t(s === "on" ? "ib_on" : "ib_off");
    if (d === "climate" && s !== "off") { let m = s; try { if (this._hass.formatEntityState && this._hass.states[p.entity]) m = this._hass.formatEntityState(this._hass.states[p.entity], s); } catch (e) { /* raw */ } return this._t("mode", { m }); }
    return this._t(s);
  }
  _hm(min) { const d = new Date(); d.setHours(Math.floor(min / 60), Math.round(min % 60), 0, 0); try { return new Intl.DateTimeFormat(this._hass.locale && this._hass.locale.language || this._lang, { hour: "2-digit", minute: "2-digit" }).format(d); } catch (e) { return sfcpHHMM(min).slice(0, 5); } }
  _state(id, s) { const so = this._hass.states[id]; try { if (so && this._hass.formatEntityState) return String(this._hass.formatEntityState(so, s)); } catch (e) { /* raw */ } return s; }
  _sentence(p) {
    const a = this._verb(p), name = this._name(p.entity), scope = this._t(p.scope || "all");
    if (p.type === "time") return this._t("at", { a, name, h: this._hm(p.at), scope });
    if (p.type === "sun") { const ev = this._t(p.sun.event), n = Math.abs(p.sun.offset); return this._t(n === 0 ? "sun_at" : p.sun.offset < 0 ? "sun_before" : "sun_after", { a, name, n, ev, scope }); }
    if (p.type === "follow") return this._t("follow", { a, name, tname: this._name(p.trigger.entity), ts: this._state(p.trigger.entity, p.trigger.state) }) + (p.band ? this._t("band", { f: this._hm(p.band.from), t: this._hm(p.band.to) }) : "");
    return this._t("duration", { name, n: p.after });
  }
  _evidence(p) {
    if (p.type === "time" || p.type === "sun") return this._t("ev_time", { h: p.hits, t: p.total, s: Math.max(1, Math.round(p.spread / 2)) });
    if (p.type === "follow") return this._t("ev_follow", { h: p.hits, t: p.total, d: p.delay });
    return this._t("ev_duration", { h: p.hits, lo: p.low, hi: p.high });
  }
  _ago(iso) {
    const t = Date.parse(iso || ""); if (!isFinite(t)) return "";
    const m = Math.round((Date.now() - t) / 60000); if (m < 1) return this._t("ago_now"); if (m < 60) return this._t("ago_min", { n: m });
    const hh = Math.round(m / 60); return hh < 48 ? this._t("ago_h", { n: hh }) : this._t("ago_d", { n: Math.round(hh / 24) });
  }
  _cfg(p, mode, since) { const s = this._sentence(p); return sfcpAutomation(p, { alias: sfcpNoIso(this._t("alias", { s })), description: sfcpNoIso(this._t("desc", { e: this._evidence(p) })), trial: sfcpNoIso(this._t("trialMsg", { s })), since: since ? new Date(since).toISOString() : "" }, mode, this._policy()); }

  // ---------------------------------------------------------------- actions
  async _get(id) { try { return await this._hass.callApi("GET", `config/automation/config/${id}`); } catch (e) { if (e && e.status_code === 404) return null; throw e; } }
  // Is the dry run of `p` old enough and has it acted? Read from Home Assistant at the moment of the call, never from what the card showed.
  async _trialVerdict(p) {
    const m = this._mine(p), t = m.trial; if (!t) return this._t("trialFirst");
    const key = this._trialKey(m), cfg = await this._get(t.id), since = sfcpTrialSince(cfg && cfg.description); if (since === null) return this._t("trialUnknown");
    this._since = this._since || {}; this._since[key] = since; this._tried = this._tried || {}; this._tried[key] = cfg;
    if (!sfcpPromote(p, cfg, this._policy())) return this._t("trialEdited");
    const days = this._config.trial_days, left = Math.ceil((since + days * SFCP_DAY - Date.now()) / SFCP_DAY);
    if (left > 0) return this._t("trialYoung", { n: days });
    if (t.state !== "on") return this._t("trialOff");
    if (!(Date.parse(t.last || "") >= since)) return this._t("trialSilent");
    return "";
  }
  // The only place that writes. Fails closed: unknown admin status, blocked action, existing automation, dry run missing or too young.
  async _save(p, mode) {
    if (!this._admin()) throw new Error(this._hass && this._hass.user ? this._t("noAdmin") : this._t("noAdminUnknown"));
    const since = mode === "trial" ? Date.now() : 0, mine = this._mine(p); let cfg = this._cfg(p, mode, since); if (!cfg) throw new Error(this._t("blocked"));
    const id = `sf_copilot_${mode === "trial" ? "trial_" : ""}${p.id}`;
    if (mode === "real" && this._config.require_trial) { const why = await this._trialVerdict(p); if (why) throw new Error(why); }
    // what becomes real is what was tried, even when the habit has moved since
    if (mode === "real" && mine.trial) { cfg = sfcpPromote(p, await this._get(mine.trial.id), this._policy()); if (!cfg) throw new Error(this._t("trialEdited")); }
    if (mode === "real") {   // an automation made since the proposal appeared may already do the same: read them again, now
      const fresh = await this._loadAutos(true); await this._loadIds(fresh && fresh.items); const dup = fresh && sfcpOverlap(p, fresh.items, { reg: this._reg() }).duplicate.find((d) => !d.off);
      if (dup) throw new Error(this._t("coveredErr", { a: dup.alias }));
    }
    if (await this._get(id)) throw new Error(this._t("exists"));   // never replace an automation that is already there (maybe edited by hand)
    await this._hass.callApi("POST", `config/automation/config/sf_copilot_${mode === "trial" ? "trial_" : ""}${p.id}`, cfg);
    if (mode === "trial") { this._since = this._since || {}; this._since[p.id] = since; }
  }
  async _do(kind, p, btn) {
    if (!p || this._doing) return;
    // creating for real needs two presses within 4 s (the trial and the rest are harmless and can be undone in one press)
    if ((kind === "create" || kind === "promote") && !(this._armed === `${kind}|${p.id}`)) {
      this._armed = `${kind}|${p.id}`; if (this._armT) clearTimeout(this._armT);
      this._armT = setTimeout(() => { this._armed = null; this._armT = null; this._render(); }, 4000); this._render(); return;
    }
    this._armed = null; if (this._armT) { clearTimeout(this._armT); this._armT = null; }
    this._doing = p.id; this._fail = null; this._render();
    const made = this._mine(p);
    try {
      if (kind !== "ignore" && !this._admin()) throw new Error(this._hass.user ? this._t("noAdmin") : this._t("noAdminUnknown"));   // permissions can change after the card was loaded
      if (kind === "trial") await this._save(p, "trial");
      else if (kind === "stop" && made.trial && SFCP_OWN.test(made.trial.id)) await this._hass.callApi("DELETE", `config/automation/config/${made.trial.id}`);
      else if (kind === "create") await this._save(p, "real");
      else if (kind === "promote") { await this._save(p, "real"); if (made.trial && SFCP_OWN.test(made.trial.id)) await this._hass.callApi("DELETE", `config/automation/config/${made.trial.id}`); }
      else if (kind === "ignore") { this._ignored = this._ignored || new Set(); this._ignored.add(p.id); { const i = sfcpHabitInfo(p); if (i) (this._about = this._about || {})[p.id] = i; } await this._saveIgnored(); this._analyze(); }
    } catch (e) { this._fail = { id: p.id, msg: String((e && (e.body && e.body.message || e.message)) || e).slice(0, 160) }; }
    this._doing = null; this._render();
  }
  // Why a dry run cannot be promoted yet ("" when it can). Display only: _save asks Home Assistant again before writing anything.
  _left(p, m) {
    if (!this._config.require_trial || !m.trial) return "";
    const since = this._since && this._since[this._trialKey(m)]; if (!since) return this._t("trialUnknown");
    const left = Math.ceil((since + this._config.trial_days * SFCP_DAY - Date.now()) / SFCP_DAY);
    if (left > 0) return this._t("trialLeft", { n: left });
    if (m.trial.state !== "on") return this._t("trialOff");
    return Date.parse(m.trial.last || "") >= since ? "" : this._t("trialNeverActed");
  }
  _more(entityId) { const ev = new Event("hass-more-info", { bubbles: true, composed: true }); ev.detail = { entityId }; this.dispatchEvent(ev); }

  // ---------------------------------------------------------------- render
  _render() {
    if (!this.shadowRoot || !this._config) return;
    this._dress();
    const head = (sub) => `<div class="head"><span>${this._esc(this._t("title"))}</span><span class="sub">${sub}</span></div>`;
    let body = "";
    if (!this._hass) body = `<div class="msg">${this._esc(this._t("loading"))}</div>`;
    else if (this._err) body = `<div class="msg err" role="alert">${this._esc(this._t("error", { e: this._err }))}</div><div class="acts" style="margin-inline-start:0"><button data-k="rescan">${this._esc(this._t("retry"))}</button></div>`;
    else if (!this._res) body = `<div class="msg" role="status">${this._esc(this._step || this._t("loading"))}</div>`;
    else {
      const all0 = this._made(), made = Object.fromEntries(this._res.proposals.map((p) => [p.id, this._mine(p, all0)]).filter(([, m]) => m.real || m.trial)), admin = this._admin(), policy = this._policy();
      const known = this._res.proposals.filter((p) => sfcpAction(p.entity, p.state) && this._hass.states[p.entity]), risk = (p) => sfcpRisk(p.entity, p.state, policy);
      const cov = (p) => (this._cov && this._cov[p.id]) || { duplicate: [], overlap: [], unknown: [] }, active = (p) => cov(p).duplicate.filter((d) => !d.off);
      const safe = known.filter((p) => risk(p).level !== "blocked"), blocked = known.filter((p) => risk(p).level === "blocked");
      const covered = safe.filter((p) => active(p).length && !made[p.id]), all = safe.filter((p) => !covered.includes(p));
      const shown = all.filter((p) => !this._isIgnored(p) || made[p.id]).slice(0, this._config.max), nIgn = all.filter((p) => this._isIgnored(p) && !made[p.id]).length;
      const st = this._res.stats, dd = Math.min(this._config.days, st.days + 1);   // the same number of days as in the title
      if (!shown.length) body = `<div class="msg">${this._esc(this._t(this._res.loose ? "emptyLoose" : "empty"))}<br>${this._esc(st.days < 5 ? this._t("emptyFew", { m: 5 }) : this._t(st.actions ? "emptyWhy" : "emptyNone", { n: st.actions, d: dd }))}</div>`;
      for (const p of shown) {
        const m = made[p.id] || {}, cls = m.real ? "done" : m.trial ? "trial" : "", busy = this._doing === p.id, dis = busy || !!this._doing ? " disabled" : "";
        const icon = { time: "mdi:clock-outline", sun: p.sun && p.sun.event === "sunrise" ? "mdi:weather-sunset-up" : "mdi:weather-sunset-down", follow: "mdi:link-variant", duration: "mdi:timer-outline" }[p.type];
        const btn = (k, label, pri) => { const armed = this._armed === `${k}|${p.id}`; return `<button data-k="${k}" data-id="${this._esc(p.id)}" class="${armed ? "armed" : pri ? "pri" : ""}"${dis}>${this._esc(armed ? this._t("confirm") : label)}</button>`; };
        let acts = "";
        if (m.real) acts = `<button data-k="open" data-e="${this._esc(m.real.entity)}">${this._esc(this._t("openAuto"))}</button>`;
        else if (!admin) acts = "";
        else if (m.trial) { const left = this._left(p, m); acts = (left ? "" : btn("promote", this._t("promote"), true)) + btn("stop", this._t("stop")); }
        else acts = btn("trial", this._t("trial"), this._config.require_trial) + (this._config.require_trial ? "" : btn("create", this._t("create"), true)) + btn("ignore", this._t("ignore"));
        const rk = risk(p), flag = rk.level === "sensitive" ? "riskSensitive" : rk.level === "notice" ? "riskNotice" : "";
        const cv = cov(p), names = (l) => l.map((d) => d.alias).slice(0, 3).join(", ");
        const ovl = [...(cv.duplicate.length ? [cv.duplicate] : []), ...(cv.overlap.length ? [cv.overlap] : [])].map((l) => `<div class="badge warn">⚠ ${this._esc(this._t("overlapBadge", { a: names(l) }))}</div>`).join("") + (cv.unknown.length ? `<div class="badge warn">⚠ ${this._esc(this._t("unknownBadge", { a: names(cv.unknown) }))}</div>` : "");
        const badge0 = ovl + (flag ? `<div class="badge warn">⚠ ${this._esc(this._t(flag))}</div>` : "") + (m.real ? `<div class="badge">✓ ${this._esc(this._t("created"))}</div>` : m.trial ? `<div class="badge">${this._esc(this._t("trying", { a: this._ago(m.trial.since) }))} · ${this._esc(m.trial.last ? this._t("wouldHave", { a: this._ago(m.trial.last) }) : this._t("neverYet"))}${admin && this._left(p, m) ? " · " + this._esc(this._left(p, m)) : ""}</div>` : "");
        const strip = p.days ? `<div class="strip" aria-hidden="true">${p.days.map((x) => `<i class="${x.st}"></i>`).join("")}</div>` : "";
        const tried = m.trial && this._tried ? sfcpPromote(p, this._tried[this._trialKey(m)], policy) : null, now = this._cfg(p, "real") || {}, yaml = sfcpYaml(tried || now);
        const moment = (c) => JSON.stringify([(c.triggers || []).map((t) => [t.at, t.event, t.offset]), (c.triggers || []).map((t) => sfcpActiveDays(c, t))]), moved = tried && moment(tried) !== moment(now) ? `<div class="badge">${this._esc(this._t("trialMoved", { a: tried.alias }))}</div>` : "";
        body += `<div class="p ${cls}" data-p="${this._esc(p.id)}"><div class="ti"><ha-icon icon="${icon}"></ha-icon><span>${this._esc(this._sentence(p))}</span></div>
          <div class="ev">${this._esc(this._evidence(p))}</div>${strip}
          <div class="cf"><span>${this._esc(this._t("conf"))}</span><span class="tr"><b style="width:${this._esc(Math.round(sfcpReliability(p.hits, p.total) * 100))}%"></b></span><span>${this._esc(Math.round(sfcpReliability(p.hits, p.total) * 100))} %</span></div>
          ${badge0}${moved}${this._fail && this._fail.id === p.id ? `<div class="badge err" role="alert">${this._esc(this._t("failed", { e: this._fail.msg }))}</div>` : ""}
          ${acts ? `<div class="acts">${acts}</div>` : ""}<details><summary>${this._esc(this._t("yaml"))}</summary><pre>${this._esc(yaml)}</pre></details></div>`;
      }
      const notes = [];
      if (covered.length) notes.push(`<span role="status">${this._esc(this._t("coveredN", { n: covered.length }))}<br>${covered.map((p) => `${this._esc(this._sentence(p))} → ${this._esc(active(p).map((d) => d.alias).slice(0, 3).join(", "))}`).join("<br>")}</span>`);
      if (this._autos && (this._autos.unread || this._autos.n)) notes.push(`<span>${this._esc(this._t("autosInfo", { n: this._autos.n, s: this._autos.unread }))}</span>`);
      if (blocked.length) notes.push(`<span role="status">${this._esc(this._t("blockedN", { n: blocked.length }))}<br>${blocked.map((p) => this._esc(this._sentence(p))).join("<br>")}</span>`);
      for (const id of (this._config.excludeAsked || []).filter((x) => !this._hass.states[x]).slice(0, 5)) notes.push(`<span role="status" class="err">${this._esc(this._t("excludeMissing", { id }))}</span>`);   // a typo in `exclude` would otherwise stay silent
      if (!admin && shown.length) notes.push(`<span>${this._esc(this._t(this._hass.user ? "noAdmin" : "noAdminUnknown"))}</span>`);
      const dg = this._diag;
      if (dg) {
        const warn = dg.humans === 0 ? "diagNoPerson" : !dg.me && this._hass.user ? "diagMe" : "";
        if (warn) notes.push(`<span role="alert">${this._esc(this._t(warn))}</span>`);
        const rows = ["human", "automation", "script", "unlinked_user", "physical", "other"].filter((k) => dg.why[k]).map((k) => `${dg.why[k]} ${this._t("why_" + k)}`);
        notes.push(`<details class="diag"><summary>${this._esc(this._t("diag", { h: this._res ? this._res.stats.human : dg.cause.human, a: dg.cause.auto, p: dg.cause.physical }))}</summary><div>${this._esc(this._t("diagTitle"))} :<br>${rows.map((r) => this._esc(r)).join("<br>")}${dg.unlinked.size ? "<br>" + this._esc(this._t("diagUnlinked", { n: dg.why.unlinked_user || 0 })) : ""}${!this._config.physical && dg.why.physical ? "<br>" + this._esc(this._t("physIgnored")) : ""}</div></details>`);
      }
      if (nIgn) notes.push(`<span>${this._esc(this._t("ignored", { n: nIgn }))} · <button data-k="unignore">${this._esc(this._t("showAll"))}</button></span>`);
      notes.push(`<span class="two"><button data-k="loose">${this._esc(this._t(this._res.loose ? "strict" : "loose"))}</button> <button data-k="rescan"${this._busy ? " disabled" : ""}>${this._esc(this._t("rescan"))}</button></span>`);
      body += `<div class="foot">${notes.join("")}</div>`;
    }
    const sub = this._res ? this._esc(this._t("sub", { d: Math.min(this._config.days, this._res.stats.days + 1), n: this._res.stats.actions })) : "";
    const html = `<style>${SFCP_CSS}</style><div class="hud"><i class="c tl"></i><i class="c br"></i>${head(sub)}${body}</div>`;
    if (html === this._html) return;
    // keep the open "show the automation" panels across re-renders
    const open = new Set([...this.shadowRoot.querySelectorAll("details[open]")].map((d) => d.closest(".p") && d.closest(".p").querySelector("[data-id]") && d.closest(".p").querySelector("[data-id]").dataset.id).filter(Boolean));
    // the focused button (or "show the automation") is found again after the rewrite, so that Enter twice confirms and the keyboard never starts again from the top
    const mark = (n) => n.tagName === "SUMMARY" ? "S" + (n.closest(".p") ? n.closest(".p").dataset.p : "") : n.dataset && n.dataset.k ? [n.dataset.k, n.dataset.id, n.dataset.e].join("|") : "", ae = this.shadowRoot.activeElement, was = ae ? mark(ae) : "", home = ae && ae.closest(".p") ? ae.closest(".p").dataset.p : "";
    this._html = html; this.shadowRoot.innerHTML = html;
    this.shadowRoot.querySelectorAll(".p").forEach((el) => { const b = el.querySelector("[data-id]"); if (b && open.has(b.dataset.id)) el.querySelector("details").open = true; });
    if (was) { const all = [...this.shadowRoot.querySelectorAll("button, summary")], to = all.find((n) => mark(n) === was) || (home && all.find((n) => n.closest(".p") && n.closest(".p").dataset.p === home)); if (to) to.focus(); }   // that button is gone: the first one of the same proposal
    // a key held down must never confirm: only a second, deliberate press does
    this.shadowRoot.querySelectorAll("button[data-k]").forEach((b) => b.addEventListener("keydown", (ev) => { if (ev.repeat) ev.preventDefault(); }));
    this.shadowRoot.querySelectorAll("button[data-k]").forEach((b) => b.addEventListener("click", (ev) => {
      ev.stopPropagation(); const k = b.dataset.k;
      if (k === "rescan") { this._res = null; this._data = null; this._scan(); return; }
      if (k === "loose") { this._loose = !this._loose; this._analyze(); this._render(); return; }
      if (k === "unignore") { this._ignored = new Set(); this._saveIgnored(); this._analyze(); this._render(); return; }
      if (k === "open") { this._more(b.dataset.e); return; }
      const p = this._res && this._res.proposals.find((x) => x.id === b.dataset.id); this._do(k, p, b);
    }));
  }
}
if (!customElements.get("sf-copilot-card")) customElements.define("sf-copilot-card", SfCopilotCard);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "sf-copilot-card")) {
  const SFCP_PICK = { en: "Finds what you do by hand every day and offers to automate it, after a dry run.", fr: "Repère ce que vous faites à la main chaque jour et propose de l'automatiser, après un essai à blanc.", de: "Findet, was du täglich von Hand tust, und schlägt eine Automation vor, nach einem Probelauf.", es: "Detecta lo que haces a mano cada día y propone automatizarlo, tras una prueba.", nl: "Vindt wat je elke dag met de hand doet en stelt voor het te automatiseren, na een proef.", it: "Trova ciò che fai a mano ogni giorno e propone di automatizzarlo, dopo una prova.", pt: "Encontra o que faz à mão todos os dias e propõe automatizá-lo, após um teste.", pl: "Znajduje to, co codziennie robisz ręcznie, i proponuje automatyzację po próbie.", ru: "Находит то, что вы каждый день делаете вручную, и предлагает автоматизировать после пробы.", zh: "找出你每天手动做的事，并在试运行后建议自动化。", ar: "يكتشف ما تفعله يدويًا كل يوم ويقترح أتمتته بعد تجربة." };
  let l = document.documentElement.lang; try { l = JSON.parse(localStorage.getItem("selectedLanguage") || "null") || l; } catch (e) { /* no saved language */ }   // read before any card has received `hass`
  window.customCards.push({ type: "sf-copilot-card", name: "SF · Copilot", description: SFCP_PICK[String(l || "en").slice(0, 2).toLowerCase()] || SFCP_PICK.en, documentationURL: "https://github.com/khrom06/SF-Copilot" });
}
window.__sfCopilot = { i18n: SFCP_T };   // for the test page only
