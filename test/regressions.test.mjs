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

// 12. Two habits of the same lamp stay apart: a neighbour is the same habit only when its hour (30 min) and its days fit.
{ const auto = (at, days) => ({ triggers: [{ trigger: "time", at }], conditions: days ? [{ condition: "time", weekday: days }] : [] }), WD = ["mon", "tue", "wed", "thu", "fri"], WE = ["sat", "sun"], P = (at, scope) => ({ type: "time", entity: "light.k", state: "on", at, scope });
  const same = (p, c) => E.sfcpSameHabit(p, E.sfcpHabitOf(c));
  ok(same(P(500, "weekend"), auto("06:55:00", WD)) === false, "weekend 08:20 is not the weekday 06:55 automation");
  ok(same(P(485, "weekend"), auto("08:00:00", WD)) === false, "weekend 08:05 is not a weekday 08:00 automation");
  ok(same(P(1210, "all"), auto("19:05:00")) === false, "20:10 is not 19:05");
  ok(same(P(19 * 60 + 38, "all"), auto("19:22:00")) === true && same(P(5, "all"), auto("23:50:00")) === true, "a drift of a few minutes is the same habit, across midnight too");
  ok(same(P(1165, "all"), auto("19:25:00", WD)) === true, "a dry run on weekdays that spreads to the weekend is the same habit");
  const S = { ...P(1165, "all"), type: "sun", sun: { event: "sunset", offset: -15 } }; ok(same(S, { triggers: [{ trigger: "sun", event: "sunset", offset: "-00:30:00" }] }) === true && same(S, { triggers: [{ trigger: "sun", event: "sunrise" }] }) === false, "sun habits: same event, close offset");
  ok(E.sfcpHabitOf(null) === null && same(P(1165, "all"), { triggers: [{ trigger: "state" }] }) === false, "an automation that cannot be read is nobody's neighbour");
  const ev = []; for (let k = 1; k <= 20; k++) { const we = [0, 6].includes(new Date(day(k)).getDay()), t = day(k) + ((we ? 500 : 415) + rnd() * 14 - 7) * MIN; ev.push({ e: "light.k", s: "off", t: t - 5 * 3600000, cause: "auto" }, { e: "light.k", s: "on", t, cause: we ? "human" : "auto" }); }
  const p = of(E.sfcpAnalyze({ events: ev, contexts: [], t0: day(21), t1 }), "light.k")[0]; ok(p && p.scope === "weekend", "the weekend habit is found, got " + JSON.stringify(p && [p.scope, p.at])); }
// 13. The name and the id are read apart (a plug that drives a gate), digits and joined words do not hide a gate, network ports are not gates.
{ const R = (e, n) => E.sfcpRisk(e, "on", { allow: [], dc: () => undefined, name: () => n }).level;
  for (const [e, n] of [["switch.smart_plug_3", "Garage door"], ["switch.shelly_plug_s_a1b2", "Portail"], ["switch.prise_12", "Portail"], ["switch.garagedoor", "GarageDoor"], ["switch.portail1", "Portail1"], ["switch.ouvre_porte", ""], ["switch.garage_door2", ""], ["switch.portail", "Prise 4"]]) ok(R(e, n) === "blocked", `safety: ${e} "${n}" may drive a gate, got ${R(e, n)}`);
  for (const [e, n] of [["switch.usw_port_3_poe", "USW Port 3 PoE"], ["switch.port_1", "Port 1"], ["switch.usb_port", "USB port"], ["switch.port_forward", "Port forward"], ["switch.compresseur_garage", "Compresseur garage"], ["switch.pompe_garage", "Pompe garage"]]) ok(R(e, n) === "ok", `safety: ${e} "${n}" is not a gate, got ${R(e, n)}`);
  ok(E.sfcpRisk("cover.port", "closed", { allow: [], dc: () => undefined, name: () => "Port" }).level === "blocked", "safety: a cover called Port (a gate in Swedish, Danish, Norwegian) is one"); }
// 14. Chance again: lamps used at random moments of an evening, and random durations ended by hand. (Shorter evenings cannot be told from habits: see sfcpChance.)
for (const [per, from, span, offHand, most] of [[1, 1020, 360, true, 0.15], [2, 1020, 360, true, 0.3], [2, 420, 960, true, 0.1], [2, 420, 960, false, 0.1]]) {
  let time = 0, dur = 0; const N = 120; for (let h = 0; h < N; h++) { const ev = []; for (let i = 0; i < 10; i++) for (let k = 1; k <= 21; k++) for (let j = 0; j < per; j++) { const t = day(k) + (from + rnd() * span) * MIN, e = "light.l" + i; ev.push({ e, s: "on", t, cause: "human" }, { e, s: "off", t: t + (3 + rnd() * 120) * MIN, cause: offHand ? "human" : "auto" }); }
    const r = E.sfcpAnalyze({ events: ev, contexts: [], t0: day(21), t1 }).proposals; if (r.some((p) => p.type === "time")) time++; if (r.some((p) => p.type === "duration")) dur++; }
  ok(time / N <= most && dur / N <= 0.2, `chance: 10 lamps, ${per} a day at random over ${span / 60} h: ${Math.round((100 * time) / N)} % of the houses get a false hour, ${Math.round((100 * dur) / N)} % a false duration`); }
// ... and real habits are still found.
{ const rate = (D, prob, wide, extra) => { let hit = 0; const N = 100; for (let h = 0; h < N; h++) { const ev = []; const on = (e, t) => ev.push({ e, s: "on", t, cause: "human" }, { e, s: "off", t: t + 20 * MIN, cause: "auto" });
    for (let k = 1; k <= D; k++) { if (rnd() < prob) on("light.h", day(k) + (1200 + (rnd() - 0.5) * wide) * MIN); for (let j = 0; j < extra; j++) on("light.h", day(k) + (480 + rnd() * 600) * MIN); for (let i = 0; i < 10; i++) if (rnd() < 0.8) on("light.n" + i, day(k) + (420 + rnd() * 960) * MIN); }
    if (E.sfcpAnalyze({ events: ev, contexts: [], t0: day(D + 1), t1 }).proposals.some((p) => p.entity === "light.h" && p.state === "on")) hit++; } return hit / N; };
  for (const [D, prob, wide, extra] of [[21, 0.9, 40, 0], [21, 0.8, 40, 1], [10, 0.95, 30, 0]]) { const r = rate(D, prob, wide, extra); ok(r >= 0.8, `a real habit (${D} days, kept ${prob * 100} %, within ${wide} min, ${extra} other uses a day) is found in ${Math.round(r * 100)} % of the houses, 80 % at least`); }
  let d = 0; for (let h = 0; h < 50; h++) { const ev = []; for (let k = 1; k <= 20; k++) { const t = day(k) + (420 + rnd() * 600) * MIN; ev.push({ e: "switch.towel", s: "on", t, cause: "auto" }, { e: "switch.towel", s: "off", t: t + (40 + rnd() * 15) * MIN, cause: "human" }); } if (of(E.sfcpAnalyze({ events: ev, contexts: [], t0: day(21), t1 }), "switch.towel", "off").some((p) => p.type === "duration")) d++; } ok(d >= 45, `a towel heater switched off after 40 to 55 min: found ${d}/50`); }
// 15. Days covered by several triggers or several automations together.
{ const act = [{ action: "light.turn_on", target: { entity_id: "light.desk" } }], T = { type: "time", entity: "light.desk", state: "on", at: 480, scope: "all" }, WD = ["mon", "tue", "wed", "thu", "fri"], WE = ["sat", "sun"], mk = (w, at) => ({ triggers: [{ trigger: "time", at }], conditions: [{ condition: "time", weekday: w }], actions: act });
  const n = (...l) => E.sfcpOverlap(T, l.map((c, i) => ({ entity_id: "automation." + i, alias: "a" + i, config: c })), {}).duplicate.length;
  ok(n(mk(WD, "08:00:00"), mk(WE, "08:10:00")) === 2, "weekdays + weekend automations together do what an every-day habit would do");
  ok(n({ triggers: [{ trigger: "time", at: "08:00:00", weekday: WD }, { trigger: "time", at: "08:00:00", weekday: WE }], actions: act }) === 1, "one automation with two triggers");
  ok(n(mk(WD, "08:00:00")) === 0 && n(mk(WD, "08:00:00"), mk(WE, "12:00:00")) === 0, "days that are not covered at that hour stay an overlap");
  ok(n({ triggers: [{ trigger: "time", at: "08:00:00" }], conditions: [{ condition: "not", conditions: [{ condition: "time", weekday: WE }] }], actions: act }) === 0, "\"not at the weekend\" does not cover the weekend"); }
// 16. The day the history begins, seen from 23:00 only, is not a missed day.
{ const ev = []; for (let k = 1; k <= 5; k++) ev.push(...press("light.p", day(k) + (20 * 60 + rnd() * 15) * MIN)); ev.push({ e: "light.o", s: "on", t: day(6) + 23 * 3600000, cause: "auto" });
  const p = of(E.sfcpAnalyze({ events: ev, contexts: [], t0: day(21), t1 }), "light.p")[0]; ok(p && p.hits === 5 && p.total === 5, "first partial day: 5/5 expected, got " + JSON.stringify(p && [p.hits, p.total])); }

// 17. A lamp that is also used at other moments of the evening, and a loose duration, are still habits (they were lost by the first fix of "chance").
{ const g = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd()), N = 100, times = (f, D, want) => { let hit = 0; for (let h = 0; h < N; h++) if (E.sfcpAnalyze({ events: f(), contexts: [], t0: day(D), t1 }).proposals.some(want)) hit++; return hit / N; };
  const others = (ev, D, n) => { for (let i = 0; i < n; i++) for (let k = 1; k <= D; k++) if (rnd() < 0.9) { const t = day(k) + (1080 + rnd() * 300) * MIN; ev.push({ e: "light.n" + i, s: "on", t, cause: "human" }, { e: "light.n" + i, s: "off", t: t + (5 + rnd() * 150) * MIN, cause: "human" }); } };
  for (const [D, kept, sd, extra, min] of [[10, 0.9, 12, 1, 0.6], [10, 1, 8, 2, 0.6], [21, 0.9, 12, 1, 0.95], [21, 0.8, 12, 0, 0.95]]) {
    const r = times(() => { const ev = []; others(ev, D, 12); for (let k = 1; k <= D; k++) { if (rnd() < kept) { const t = day(k) + (1230 + g() * sd) * MIN; ev.push({ e: "light.h", s: "off", t: t - 3 * 3600000, cause: "auto" }, { e: "light.h", s: "on", t, cause: "human" }); }
      for (let j = 0; j < extra; j++) { const t = day(k) + (1090 + rnd() * 100) * MIN; ev.push({ e: "light.h", s: "on", t, cause: "human" }, { e: "light.h", s: "off", t: t + 5 * MIN, cause: "auto" }); } } return ev; }, D, (p) => p.entity === "light.h" && p.state === "on");
    ok(r >= min, `a habit of ${D} days kept ${kept * 100} %, ${extra} other uses in the evening: found in ${Math.round(r * 100)} % of the houses, ${min * 100} % at least`); }
  for (const [n, sd, min] of [[6, 1, 0.85], [8, 5, 0.65], [14, 8, 0.7], [20, 8, 0.8]]) {
    const r = times(() => { const ev = []; others(ev, 21, 12); for (let k = 1; k <= n; k++) { const t = day(k) + (600 + rnd() * 300) * MIN; ev.push({ e: "fan.b", s: "on", t, cause: "auto" }, { e: "fan.b", s: "off", t: t + Math.max(3, 30 + g() * sd) * MIN, cause: "human" }); } return ev; }, 21, (p) => p.entity === "fan.b");
    ok(r >= min, `switched off ${n} times after about 30 min (+-${sd}): found in ${Math.round(r * 100)} % of the houses, ${min * 100} % at least`); } }
// 18. The name wins over the id for a lamp or a plug near a garage; a motor wins over the plug that drives it.
for (const [e, n, want] of [["switch.garage", "Lumière garage", "ok"], ["switch.garage", "Prise garage", "ok"], ["switch.garage_2", "Garage light", "ok"], ["switch.portail", "Éclairage portail", "ok"], ["switch.garage", "Garage", "blocked"], ["switch.smart_plug_3", "Garage door", "blocked"], ["switch.garage_door_charger", "Porte de garage", "blocked"],
  ["switch.x", "Moteur portail (Shelly Plug)", "blocked"], ["switch.x", "Porte sectionnelle", "blocked"], ["switch.x", "Ouverture porte", "blocked"], ["switch.x", "Garagentür", "blocked"], ["switch.x", "Garagetür", "blocked"], ["switch.x", "Moteur pompe", "ok"]]) {
  const got = E.sfcpRisk(e, "on", { allow: [], dc: () => undefined, name: () => n }).level; ok(got === want, `safety: ${e} "${n}" should be ${want}, got ${got}`); }

if (fails.length) { console.log(`FAIL regressions: ${fails.length} problem(s) of ${checks} checks`); fails.forEach((f) => console.log(" - " + f)); process.exit(1); }
console.log(`OK: regressions (${checks} checks)`);
