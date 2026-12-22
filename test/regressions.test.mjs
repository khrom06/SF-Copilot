// One test per defect found by the review of 2026-12-22. Each one failed before its fix.
// Run: TZ=Europe/Paris node test/regressions.test.mjs
import { load } from "./lib.mjs";
const E = load(), fails = []; let checks = 0;
const ok = (c, msg) => { checks++; if (!c) fails.push(msg); };
const DAY = 86400000, MIN = 60000;
let seed = 99; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const base = new Date(2026, 5, 15).getTime(), day = (k) => { const d = new Date(base); d.setDate(d.getDate() - k); return d.getTime(); }, t1 = base + 12 * 3600000;
const press = (e, t, cause = "human") => [{ e, s: "off", t: t - 5 * 3600000 - Math.floor(rnd() * 1000), cause: "auto" }, { e, s: "on", t, cause }];
const of = (r, e, s = "on") => r.proposals.filter((p) => p.entity === e && p.state === s);

// 1. Chance is not a habit: houses where nobody has any routine must almost never get a proposal.
for (const [lamps, perDay, from, span] of [[10, 1, 420, 960], [10, 2, 420, 960], [20, 2, 420, 960], [10, 1, 1020, 360]]) {
  let bad = 0; const N = 120, seen = {};
  for (let h = 0; h < N; h++) { const ev = []; for (let i = 0; i < lamps; i++) for (let k = 1; k <= 21; k++) for (let j = 1 + Math.floor(rnd() * perDay); j > 0; j--) { const t = day(k) + (from + rnd() * span) * MIN; ev.push({ e: "light.l" + i, s: "on", t, cause: "human" }, { e: "light.l" + i, s: "off", t: t + (3 + rnd() * 200) * MIN, cause: "auto" }); }
    const r = E.sfcpAnalyze({ events: ev, contexts: [], t0: day(21), t1 }); if (r.proposals.length) { bad++; for (const p of r.proposals) seen[`${p.type}/${p.scope || ""} ${p.hits}/${p.total}`] = (seen[`${p.type}/${p.scope || ""} ${p.hits}/${p.total}`] || 0) + 1; } }
  ok(bad / N <= 0.1, `chance: ${lamps} lamps, up to ${perDay} random uses a day over ${span / 60} h: ${Math.round((100 * bad) / N)} % of the houses get a false habit (10 % at most) ${JSON.stringify(seen)}`);
}
// 2. Home Assistant keeps 10 days by default, the card asks for 21: the days without any history are not missed days.
{ const ev = []; for (let k = 1; k <= 9; k++) ev.push(...press("light.eve", day(k) + (20 * 60 + rnd() * 20) * MIN)); ev.push({ e: "light.other", s: "on", t: day(10) + 3600000, cause: "auto" });
  const p = of(E.sfcpAnalyze({ events: ev, contexts: [], t0: day(21), t1 }), "light.eve")[0]; ok(p && p.total >= 9 && p.total <= 10, "10 days of history: a lamp used every evening is a habit, on the days that exist, got " + JSON.stringify(p && [p.hits, p.total])); }
// 3. A cover closed from the app: "closing" carries the person, "closed" arrives a minute later without any context.
{ const ev = []; for (let k = 1; k <= 20; k++) { const t = day(k) + (21 * 60 + rnd() * 20) * MIN; ev.push({ e: "cover.sh", s: "open", t: t - 10 * 3600000, cause: "auto" }, { e: "cover.sh", s: "closing", t, cause: "human" }, { e: "cover.sh", s: "closed", t: t + 40000, cause: "physical" }); }
  const p = of(E.sfcpAnalyze({ events: ev, contexts: [], t0: day(21), t1 }), "cover.sh", "closed")[0]; ok(p && p.type === "time", "a cover closed by hand every evening is a habit, got " + JSON.stringify(p));
  const au = ev.map((x) => (x.s === "closing" ? { ...x, cause: "auto" } : x)); ok(!of(E.sfcpAnalyze({ events: au, contexts: [], t0: day(21), t1 }), "cover.sh", "closed").length, "a cover closed by an automation stays automatic"); }
// 4. A name that contains template code must not be run by the dry run (logbook.log renders its message as a template).
{ const p = { type: "time", entity: "light.a", state: "on", at: 60, scope: "all" };
  for (const evil of ["{{ states('alarm_control_panel.home') }}", "{% for i in range(9) %}x{% endfor %}", "{# x #}", "{{{ 1 }}}", "{{%"]) { const m = E.sfcpAutomation(p, { trial: "Would have done: " + evil }, "trial").actions[0].data.message; ok(!/\{[{%#]/.test(m), "dry run: template code left in the message: " + m); }
  ok(E.sfcpAutomation(p, { trial: "Would have done: Desk on" }, "trial").actions[0].data.message === "Would have done: Desk on", "dry run: an ordinary message is unchanged"); }
// 5. A garage door or a gate is recognised by its name when it has no device class, and so is the relay (a switch) that drives one.
{ const R = (e, s, name, allow = []) => E.sfcpRisk(e, s, { allow, dc: () => undefined, name: () => name }).level;
  for (const [e, n] of [["cover.porte_de_garage", ""], ["cover.x", "Portail"], ["cover.x", "Rolltor"], ["cover.x", "Brama"]]) ok(R(e, "closed", n) === "blocked" && R(e, "closed", n, ["access"]) === "sensitive", `safety: closing ${e} "${n}" needs access, got ${R(e, "closed", n)}`);
  for (const [e, n] of [["switch.portail", ""], ["switch.relay_3", "Garage door"], ["switch.x", "Porte de garage"], ["input_boolean.gate", "Gate"], ["switch.x", "Garagentor"]]) for (const s of ["on", "off"]) ok(R(e, s, n) === "blocked", `safety: ${e} "${n}" -> ${s} needs access, got ${R(e, s, n)}`);
  for (const [e, n] of [["switch.garage_light", "Garage light"], ["switch.prise_garage", "Prise garage"], ["light.portail", "Lampe du portail"], ["switch.x", "Portail lumière"], ["switch.heater", "Heater"], ["switch.x", "Motor"]]) ok(R(e, "on", n) === "ok", `safety: ${e} "${n}" is an ordinary switch, got ${R(e, "on", n)}`);
  ok(R("cover.x", "closed", "Volet salon") === "notice", "safety: closing a shutter is still a simple notice"); }
// 6. What becomes real is what was tried, even when the habit has drifted since.
{ const p = { type: "time", entity: "light.a", state: "on", at: 18 * 60 + 35, scope: "weekdays" }, T = { alias: "SF Copilot · A at 18:35", description: "Why", trial: "x", since: "2026-06-01T10:00:00.000Z" }, trial = E.sfcpAutomation(p, T, "trial");
  const real = E.sfcpPromote({ ...p, at: 19 * 60 + 20 }, { id: "sf_copilot_trial_x", ...trial }, { allow: [] });
  ok(real && real.triggers[0].at === "18:35:00" && real.actions[0].action === "light.turn_on" && real.alias === trial.alias && real.description === "Why" && !("id" in real), "promotion keeps the tried trigger, got " + JSON.stringify(real));
  ok(E.sfcpPromote(p, { ...trial, actions: [{ action: "light.turn_off", target: { entity_id: "light.b" } }] }, {}) === null && E.sfcpPromote(p, null, {}) === null && E.sfcpPromote({ ...p, entity: "light.b" }, trial, {}) === null, "promotion refuses a dry run that is not ours any more");
  ok(E.sfcpPromote({ ...p, entity: "lock.a", state: "unlocked" }, trial, {}) === null, "promotion goes through the safety policy"); }
// 7. The identity of a time habit survives a drift across the hour.
{ const mk = (m) => { const ev = []; for (let k = 1; k <= 20; k++) ev.push(...press("light.d", day(k) + (m + rnd() * 10 - 5) * MIN)); return of(E.sfcpAnalyze({ events: ev, contexts: [], t0: day(21), t1 }), "light.d")[0]; }, a = mk(19 * 60 + 22), b = mk(19 * 60 + 38);
  ok(a && b && (a.id === b.id || (b.near || []).includes(a.id)), "drift 19:22 -> 19:38: the earlier dry run must be found again, got " + JSON.stringify([a && a.id, b && b.id, b && b.near])); }
// 8. A sensor that comes back online is not a door that opens.
{ const c = E.sfcpAutomation({ type: "follow", entity: "light.h", state: "on", trigger: { entity: "binary_sensor.door", state: "on" } }, {}, "real"); ok(JSON.stringify(c.triggers[0].not_from) === '["unavailable","unknown"]', "follow: unavailable -> on must not trigger, got " + JSON.stringify(c.triggers[0])); }
// 9. An automation made in the editor with a "device" action is seen as a duplicate; one that only runs at weekends does not cover a weekday habit.
{ const T = { type: "time", entity: "light.desk", state: "on", at: 1165, scope: "weekdays" }, reg = () => ({ device_id: "dev1", area_id: "office", id: "0123abcd" }), trig = [{ trigger: "time", at: "19:25:00" }];
  const kind = (cfg, p = T) => { const r = E.sfcpOverlap(p, [{ entity_id: "automation.x", alias: "X", config: cfg }], { reg }); return r.duplicate.length ? "duplicate" : r.overlap.length ? "overlap" : r.unknown.length ? "unknown" : "none"; };
  ok(kind({ triggers: trig, actions: [{ type: "turn_on", device_id: "dev1", entity_id: "0123abcd", domain: "light" }] }) === "duplicate", "device action (registry id)");
  ok(kind({ triggers: trig, actions: [{ type: "turn_on", device_id: "dev1", entity_id: "light.desk", domain: "light" }] }) === "duplicate", "device action (entity id)");
  ok(kind({ triggers: trig, actions: [{ type: "turn_off", device_id: "dev1", entity_id: "0123abcd", domain: "light" }] }) === "overlap", "device action, the opposite one");
  ok(kind({ triggers: trig, actions: [{ type: "turn_on", device_id: "dev1", entity_id: "ffff", domain: "light" }] }) === "none", "device action on another entity of the device");
  const act = [{ action: "light.turn_on", target: { entity_id: "light.desk" } }], we = [{ condition: "time", weekday: ["sat", "sun"] }];
  ok(kind({ triggers: trig, conditions: we, actions: act }) === "overlap" && kind({ triggers: [{ ...trig[0], weekday: ["sat", "sun"] }], actions: act }) === "overlap", "a weekend automation does not cover a weekday habit");
  ok(kind({ triggers: trig, conditions: we, actions: act }, { ...T, scope: "weekend" }) === "duplicate" && kind({ triggers: trig, conditions: we, actions: act }, { ...T, scope: "all" }) === "overlap" && kind({ triggers: trig, conditions: [{ condition: "time", weekday: ["mon", "tue", "wed", "thu", "fri"] }], actions: act }) === "duplicate", "the days are compared"); }
// 10. Hours are the house's, not the browser's.
{ const ev = []; for (let k = 1; k <= 20; k++) { const d = new Date(base - k * DAY); const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 17, 20 + Math.floor(rnd() * 10)); ev.push(...press("light.tz", t)); }
  const p = of(E.sfcpAnalyze({ events: ev, contexts: [], t0: base - 21 * DAY, t1, tz: "Europe/Paris" }), "light.tz")[0]; ok(p && p.at >= 19 * 60 + 15 && p.at <= 19 * 60 + 35, "17:25 UTC in June is 19:25 in Paris whatever the browser's time zone, got " + (p && p.at));
  const q = of(E.sfcpAnalyze({ events: ev, contexts: [], t0: base - 21 * DAY, t1, tz: "Not/AZone" }), "light.tz")[0]; ok(!!q, "an unknown time zone falls back to the browser's"); }
// 11. One action is explained once.
{ const ev = [], ctx = []; for (let k = 1; k <= 20; k++) { const t = day(k) + (19 * 60 + 25 + rnd() * 10) * MIN; for (const s of ["binary_sensor.door", "binary_sensor.motion"]) ctx.push({ e: s, s: "on", t: t - 30000 - rnd() * 5000 }, { e: s, s: "off", t: t + 60000 }); ctx.push({ e: "person.a", s: "home", t: t - 200000 }); ev.push(...press("light.h", t)); }
  const l = of(E.sfcpAnalyze({ events: ev, contexts: ctx, t0: day(21), t1 }), "light.h"); ok(l.length === 1, "one habit, one proposal, got " + JSON.stringify(l.map((p) => [p.type, p.trigger && p.trigger.entity]))); ok(!l[0] || !("acts" in l[0]), "internal data is not returned"); }

if (fails.length) { console.log(`FAIL regressions: ${fails.length} problem(s) of ${checks} checks`); fails.forEach((f) => console.log(" - " + f)); process.exit(1); }
console.log(`OK: regressions (${checks} checks)`);
