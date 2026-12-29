// GENERATED from https://github.com/khrom06/SF-Cards by scripts/family-look.mjs. Do not edit here: every SF card repository has the same file.
// Colours, Glass style, the setting shared by all the SF cards (one value kept by Home Assistant) and the "Colours and style" section of the editors.
const SFLook = (() => {
const SF_VARS_DARK = `--sf-cyan:#00e5ff; --sf-amber:#ffb300; --sf-red:#ff4d6a; --sf-green:#2bff88; --sf-grey:#5b6b7d; --sf-grey-text:#7d90a4; --sf-text:#cfefff; --sf-dim:#7fa3bd;
    --sf-cyan-rgb:0 229 255; --sf-amber-rgb:255 179 0; --sf-red-rgb:255 77 106; --sf-green-rgb:43 255 136; --sf-fg-rgb:255 255 255; --sf-strong:#fff; --sf-white:#fff; --sf-white-rgb:255 255 255;
    --sf-bg0:#0d2440; --sf-bg1:#06101d; --sf-bg2:#03080f; --sf-bg-rgb:3 8 15; --sf-scrim-rgb:1 4 9; --sf-sheet0:#071426; --sf-shade-rgb:0 0 0; --sf-on-accent:#03080f;
    --sf-alert0:#4a0714; --sf-alert1:#1a0308; --sf-alert2:#0a0104;
    --sf-orange:#ff7a45; --sf-heat:#ff7043; --sf-cool:#4fc3f7; --sf-dry:#ffca28; --sf-fan:#66bb6a; --sf-auto:#b388ff; --sf-pink:#ff4fd8; --sf-pink-rgb:255 79 216; --sf-yellow:#ffd54f; --sf-halo:#000;`;
const SF_VARS_LIGHT = `--sf-cyan:#006f84; --sf-amber:#9a5700; --sf-red:#c8173d; --sf-green:#08783f; --sf-grey:#52687a; --sf-grey-text:#52687a; --sf-text:#1c3a4e; --sf-dim:#37536a;
    --sf-cyan-rgb:0 111 132; --sf-amber-rgb:154 87 0; --sf-red-rgb:200 23 61; --sf-green-rgb:8 120 63; --sf-fg-rgb:4 40 62; --sf-strong:#04141f; --sf-white:#fff; --sf-white-rgb:255 255 255;
    --sf-bg0:#fbfdff; --sf-bg1:#eef5fb; --sf-bg2:#e2edf6; --sf-bg-rgb:255 255 255; --sf-scrim-rgb:206 220 232; --sf-sheet0:#f6fafd; --sf-shade-rgb:40 90 125; --sf-on-accent:#fff;
    --sf-alert0:#ffe1e7; --sf-alert1:#ffd0d9; --sf-alert2:#ffc2ce;
    --sf-orange:#b8430f; --sf-heat:#b93d15; --sf-cool:#0a6f9c; --sf-dry:#866300; --sf-fan:#2a7a2e; --sf-auto:#6a3bc4; --sf-pink:#a80f78; --sf-pink-rgb:168 15 120; --sf-yellow:#7d6200; --sf-halo:rgb(255 255 255 / .85);`;
// "My colours": a complete palette computed from the two colours a user picks (background, main colour). Pure functions, tested by test/palette.mjs.
// The user chooses the hue; the lightness gives way where a text would not be readable (4.5:1, WCAG 2.2 AA). The warning colours (red, amber, green…)
// cannot be chosen: only their lightness follows the background, so that an alert still looks like an alert.
function sfHex(v) {
  const m = typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v.trim()); if (!m) return "";
  return "#" + (m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]).toLowerCase();
}
const sfRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const sfToHex = (c) => "#" + c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
const sfMix = (a, b, t) => { const x = sfRgb(a), y = sfRgb(b); return sfToHex(x.map((v, i) => v * t + y[i] * (1 - t))); };
function sfLum(h) { const c = sfRgb(h).map((x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function sfContrast(a, b) { const x = sfLum(a), y = sfLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function sfHsl(h) {
  const [r, g, b] = sfRgb(h).map((x) => x / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
  return [d ? (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
}
function sfFromHsl(h, s, l) { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return sfToHex([f(0), f(8), f(4)]); }
// Limits of a background. Between them no red, amber or green is both readable and recognisable (measured on 300 backgrounds per level), so a background that falls there
// goes to the nearest limit, with its hue.
const SF_ALERT_GAP = 40, SF_BG_DARK = 0.03, SF_BG_LIGHT = 0.5;
function sfBgTo(bg, max, min) {
  const [h, s] = sfHsl(bg); let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (sfLum(sfFromHsl(h, s, m)) <= (max ?? min)) lo = m; else hi = m; }
  return sfFromHsl(h, s, max !== undefined ? Math.max(0, lo - 0.003) : Math.min(1, hi + 0.003));
}
// The nearest lightness of `c` that is readable on every background (and on its own 12 % tint: chips, banners).
function sfFit(c, bgs, dark, min, tint) {
  const ok = (x) => bgs.every((b) => sfContrast(x, b) >= min && (!tint || sfContrast(x, sfMix(x, b, 0.12)) >= min));
  if (ok(c)) return c;
  const [h, s, l] = sfHsl(c);
  for (let i = 1; i <= 100; i++) { const n = dark ? l + i / 100 : l - i / 100; if (n < 0 || n > 1) break; const x = sfFromHsl(h, s, n); if (ok(x)) return x; }
  return dark ? "#ffffff" : "#000000";
}
const sfPalCache = new Map();
const SF_ACCENTS = ["cyan", "amber", "green", "pink", "red"];
function sfPalette(bg, accent) {
  const key = bg + "|" + (accent || ""), hit = sfPalCache.get(key); if (hit) return hit;
  const L = sfLum(bg), dark = L <= SF_BG_DARK || (L < SF_BG_LIGHT && sfContrast(bg, "#ffffff") >= sfContrast(bg, "#000000"));
  const user = dark ? (L <= SF_BG_DARK ? bg : sfBgTo(bg, SF_BG_DARK)) : (L >= SF_BG_LIGHT ? bg : sfBgTo(bg, undefined, SF_BG_LIGHT));
  const base = {}; for (const [, k, v] of (dark ? SF_VARS_DARK : SF_VARS_LIGHT).matchAll(/--sf-([a-z0-9-]+):\s*([^;]+);/g)) base[k] = sfHex(v) || v;   // `#fff` written in full: the contrast is measured on 6 digits
  const [h, s, l] = sfHsl(user), V = { ...base }, cs = Math.min(s, 0.45), rgb = (x) => sfRgb(x).join(" ");
  // The colour picked is the one that covers the card: bg1 on a dark card, bg0 on a light one. The other two give the gentle gradient, inside the limits.
  if (dark) {
    const up = sfFromHsl(h, s, Math.min(1, l + 0.07)); V.bg1 = user; V.bg0 = sfLum(up) <= SF_BG_DARK ? up : sfBgTo(up, SF_BG_DARK); if (sfLum(V.bg0) < sfLum(user)) V.bg0 = user;
    V.bg2 = sfFromHsl(h, s, l * 0.55); V.sheet0 = user; V["bg-rgb"] = rgb(V.bg2); V["scrim-rgb"] = rgb(sfFromHsl(h, s, l * 0.3));
  } else {
    const dn = (d) => { const x = sfFromHsl(h, s, Math.max(0, l - d)); return sfLum(x) >= SF_BG_LIGHT ? x : user; };
    V.bg0 = user; V.bg1 = dn(0.035); V.bg2 = dn(0.07); V.sheet0 = user; V["bg-rgb"] = rgb(sfMix("#ffffff", user, 0.6)); V["scrim-rgb"] = rgb(sfFromHsl(h, cs, 0.86)); V["shade-rgb"] = rgb(sfFromHsl(h, cs, 0.3));
    V["fg-rgb"] = rgb(sfFromHsl(h, cs, 0.13));
  }
  // The background of an alert must not look like the one picked (a burgundy or a pink card): when it is too close, the most different of two other reds is used.
  const far = (a) => Math.min(...a.slice(0, 2).map((x) => { const p = sfRgb(x), q = sfRgb(user); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }));
  let al = [V.alert0, V.alert1, V.alert2];
  if (far(al) < SF_ALERT_GAP) al = [al, ...(dark ? [["#8a0f2a", "#750c23", "#640a1e"], ["#0c0103", "#080002", "#040001"]] : [["#ff9db0", "#ff93a8", "#ff8aa0"], ["#ffffff", "#fff6f8", "#ffedf0"]])].sort((a, b) => far(b) - far(a))[0];
  [V.alert0, V.alert1, V.alert2] = al;
  const on = [V.bg0, V.bg1, V.bg2, V.sheet0], onAll = [...on, ...al], fit = (c, min, tint) => sfFit(c, on, dark, min, tint), fitAll = (c, min) => sfFit(c, onAll, dark, min);
  V.strong = fitAll(dark ? "#ffffff" : sfFromHsl(h, cs, 0.05), 4.5);
  V.text = fit(sfFromHsl(h, cs, dark ? 0.9 : 0.17), 7); V.text = fitAll(V.text, 4.5); V.dim = fitAll(fit(sfFromHsl(h, cs * 0.6, dark ? 0.64 : 0.33), 5.2), 4.5);
  V["grey-text"] = fit(sfFromHsl(h, cs * 0.4, dark ? 0.56 : 0.4), 4.6); V.grey = dark ? sfFit(sfFromHsl(h, cs * 0.4, 0.42), on, true, 2.9) : V["grey-text"];
  for (const k of ["amber", "red", "green", "pink"]) { V[k] = fit(base[k], 4.5, true); if (k === "red" || k === "amber") V[k] = fitAll(V[k], 4.5); V[k + "-rgb"] = rgb(V[k]); }
  for (const k of ["orange", "heat", "cool", "dry", "fan", "auto", "yellow"]) V[k] = fit(base[k], 4.5);
  const own = sfHex(accent), want = own || V[SF_ACCENTS.includes(accent) ? accent : "cyan"];
  V.cyan = fit(want, 4.5, true); V["cyan-rgb"] = rgb(V.cyan);
  const vars = {}; for (const [k, v] of Object.entries(V)) vars["--sf-" + k] = v;
  const P = { theme: dark ? "dark" : "light", bg: user, accent: V.cyan, bgMoved: user !== bg, accentMoved: !!own && V.cyan !== own, vars };
  if (sfPalCache.size > 60) sfPalCache.clear();   // a colour being dragged goes through many values
  sfPalCache.set(key, P); return P;
}
// A main colour made readable on the built-in dark or light card, or on the wall tablet (always dark, src/25-wallpanel.js: the lightest point of its screens).
function sfAccentOn(hex, where) {
  const key = hex + "@" + where, hit = sfPalCache.get(key); if (hit) return hit;
  const css = where === "light" ? SF_VARS_LIGHT : SF_VARS_DARK, on = ["bg0", "bg1", "bg2", "sheet0"].map((k) => (css.match(new RegExp(`--sf-${k}:(#[0-9a-f]{6})`)) || [])[1]).filter(Boolean);
  if (where === "wall") on.push("#3a2347", "#0e2f52", "#2b1650");
  const x = sfFit(hex, on, where !== "light", 4.5, true); sfPalCache.set(key, x); return x;
}
// Loaded before src/05b-shared-theme.js, which reads the saved look as soon as the page opens.
// The "Glass" style: a card one can see through, in three levels. What is behind the card is not known (a photo, a gradient), so the readable colours are worked out for the worst case:
// a white or a vivid picture behind a dark card, a black one behind a light card. The filter first brings the picture towards the colour of the card, then the card is laid over it.
const SF_LOOKS = ["neon", "calm", "glass"], SF_GLASS_LEVELS = ["frosted", "balanced", "clear"];
// [opacity of the card, blur in px, brightness and contrast given to the picture behind, saturation]
const SF_GLASS = {
  dark: { frosted: [0.76, 26, 0.6, 1, 1.4], balanced: [0.46, 14, 0.44, 1, 1.7], clear: [0.18, 4, 0.36, 1, 2] },
  light: { frosted: [0.8, 26, 1.3, 0.6, 1.4], balanced: [0.5, 14, 1.3, 0.5, 1.9], clear: [0.34, 4, 1.4, 0.42, 2.3] },
};
const SF_GLASS_SHINE = { dark: 0.07, light: 0.16 };   // the white reflection at the top of the card
const sfGlassFilter = (g) => `blur(${g[1]}px) contrast(${g[3]}) brightness(${g[2]}) saturate(${g[4]})`;
// The colour of the glass over a picture of one colour [r, g, b], computed as the browser does (each step stays between 0 and 1).
function sfGlassOver(bg, theme, level, pic) {
  const g = SF_GLASS[theme][level], k = (x) => Math.min(1, Math.max(0, x)), n = g[4], [r, v, b] = pic.map((x) => k(k((x / 255 - 0.5) * g[3] + 0.5) * g[2])), grey = (0.213 * r + 0.715 * v + 0.072 * b) * (1 - n);
  const c = sfRgb(bg), p = [r, v, b].map((x) => k(grey + x * n) * 255); return sfToHex(c.map((x, i) => x * g[0] + p[i] * (1 - g[0])));
}
const SF_GLASS_PICS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, i & 2, i & 4].map((x) => (x ? 255 : 0)));   // black, white and the six pure colours: the hardest pictures
const sfPalVars = (css) => { const o = {}; for (const [, k, v] of css.matchAll(/--sf-([a-z0-9-]+):\s*([^;]+);/g)) o["--sf-" + k] = sfHex(v) || v; return o; };
// The variables of a card with the glass style: those of its look, with the texts fitted to the glass: over any picture, 4.5:1 for the plain texts and 3:1 for the coloured ones (a stricter limit would make red pink and amber brown).
const sfGlassSeen = new Map();
function sfGlassVars(look, level) {
  const key = [look.theme, level, look.palette ? look.palette.bg + look.palette.accent : "", look.hex, look.accent].join("|"), hit = sfGlassSeen.get(key); if (hit) return hit;
  const dark = look.theme !== "light", base = look.palette ? look.palette.vars : sfPalVars(dark ? SF_VARS_DARK : SF_VARS_LIGHT), V = look.palette ? { ...base } : {}, get = (k) => base["--sf-" + k];
  const tint = get(dark ? "bg1" : "bg0"), th = dark ? "dark" : "light", over = SF_GLASS_PICS.map((p) => sfGlassOver(tint, th, level, p)), on = [tint, ...over, ...(dark ? over.map((x) => sfMix(sfToHex([255, 255, 255]), x, SF_GLASS_SHINE.dark)) : [])];
  const put = (k, c, min, tint12) => { const x = sfFit(c, on, dark, min, tint12); V["--sf-" + k] = x; if (get(k + "-rgb")) V["--sf-" + k + "-rgb"] = sfRgb(x).join(" "); };
  put("strong", get("strong"), 4.6); put("text", get("text"), 4.6); put("dim", get("dim"), 4.6); put("grey-text", get("grey-text"), 4.6);
  for (const k of ["amber", "red", "green", "pink"]) put(k, get(k), 3, true);   // also used on their own tint (chips, banners)
  for (const k of ["orange", "heat", "cool", "dry", "fan", "auto", "yellow"]) put(k, get(k), 3);
  put("cyan", look.palette ? look.palette.accent : look.hex || (SF_ACCENTS.includes(look.accent) ? get(look.accent) : get("cyan")), 3, true);
  V["--sf-glass-rgb"] = sfRgb(tint).join(" ");
  if (sfGlassSeen.size > 60) sfGlassSeen.clear(); sfGlassSeen.set(key, V); return V;
}
// `.sheet` is the panel of the popups (src/22-launcher.js). Alerts stay opaque. Without blur (old browser) or when the device asks for less transparency, the card is almost opaque.
const sfGlassKey = (V, level) => (V["--sf-glass-rgb"] + " " + level).replace(/ /g, "-");   // same key = texts worked out for the same glass
const SF_GLASS_ON = [".hud:not(.alert)", ".tiles.pads > .tile", ".sheet"], sfGlassSel = (host) => SF_GLASS_ON.map((s) => `:host(${host}) ${s}`).join(", ");
const SF_GLASS_CSS = `
  ${sfGlassSel('[look="glass"]')} { --gl:.94; border-radius:24px; border:1px solid rgb(var(--sf-white-rgb) / .24); background:linear-gradient(160deg, rgb(var(--sf-white-rgb) / ${SF_GLASS_SHINE.dark}), transparent 45%), rgb(var(--sf-glass-rgb) / var(--gl));
    box-shadow:inset 0 1.5px 0 rgb(var(--sf-white-rgb) / .45), inset 0 -1px 0 rgb(var(--sf-white-rgb) / .14), 0 10px 28px rgb(var(--sf-shade-rgb) / .3); }
  ${sfGlassSel('[look="glass"][theme="light"]')} { border-color:rgb(var(--sf-white-rgb) / .75); background:linear-gradient(160deg, rgb(var(--sf-white-rgb) / ${SF_GLASS_SHINE.light}), transparent 45%), rgb(var(--sf-glass-rgb) / var(--gl)); box-shadow:inset 0 1.5px 0 rgb(var(--sf-white-rgb) / .95), 0 10px 28px rgb(var(--sf-shade-rgb) / .18); }
  :host([look="glass"]) .hud.alert { border-radius:24px; }
  :host([look="glass"]) .hud::after, :host([look="glass"]) .c { display:none; }
  /* :where(): these rules only replace the general ones; what a card says about its own buttons and titles (a lamp that is on, an alert) wins. */
  :host([look="glass"]) :where(.head) { letter-spacing:.08em; color:var(--sf-text); }
  :host([look="glass"]) :where(.dot) { animation:none; box-shadow:none; }
  :host([look="glass"]) * { text-shadow:none !important; }
  :host([look="glass"]) { --gl-btn:.08; --gl-line:.22; }
  :host([look="glass"]) :where(.btn) { border-radius:14px; background:rgb(var(--sf-white-rgb) / var(--gl-btn)); border-color:rgb(var(--sf-white-rgb) / var(--gl-line)); }
  :host([look="glass"][theme="light"]) { --gl-btn:.4; --gl-line:.7; }
  :host([look="glass"]) :where(.btn.on) { background:rgb(var(--sf-cyan-rgb) / .16); border-color:rgb(var(--sf-cyan-rgb) / .7); box-shadow:none; }
  :host([look="glass"][glass]) .tiles.pads > .tile { border-color:color-mix(in srgb, var(--tc) 45%, transparent); }
  :host([look="glass"][glass]) .tiles.pads > .tile.prio { border-color:var(--tc); box-shadow:0 0 16px -4px var(--tc); }
  @supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)) {
${["dark", "light"].map((th) => SF_GLASS_LEVELS.map((l) => { const g = SF_GLASS[th][l], f = sfGlassFilter(g); return `    ${sfGlassSel(`[glass="${l}"]${th === "light" ? '[theme="light"]' : ""}`)} { --gl:${g[0]}; -webkit-backdrop-filter:${f}; backdrop-filter:${f}; }`; }).join("\n")).join("\n")}
  }
  /* A card on a panel that is already glass, of the same colour and level: the panel has done the work, a second layer would only make it darker. */
  :host([look="glass"][glass][in-glass]) .hud:not(.alert), :host([look="glass"][glass][in-glass]) .tiles.pads > .tile { background:rgb(var(--sf-white-rgb) / ${SF_GLASS_SHINE.dark}); -webkit-backdrop-filter:none; backdrop-filter:none; box-shadow:inset 0 1px 0 rgb(var(--sf-white-rgb) / .3); }
  :host([look="glass"][glass][in-glass][theme="light"]) .hud:not(.alert) { background:rgb(var(--sf-white-rgb) / .3); }
  @media (prefers-reduced-transparency: reduce) { ${sfGlassSel('[look="glass"][glass]')} { --gl:1; -webkit-backdrop-filter:none; backdrop-filter:none; } }
`;
// The colours chosen "for all my SF cards": one value kept by Home Assistant itself (2025.12 and later), read by every SF card of every dashboard, written by an administrator.
// One subscription for the whole page, whatever the number of cards; it ends with the last card. The object lives on `window` so that the other SF libraries can share it.
const SF_SHARED_KEY = "sf_theme", SF_MODES = ["dark", "light", "auto", "ha", "custom"];
// What comes from Home Assistant or from the browser is data written by someone else: only known values pass.
function sfSharedClean(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || raw.v !== 1) return null;
  const out = {}, bg = sfHex(raw.background), ac = typeof raw.accent === "string" ? raw.accent.trim().toLowerCase() : "";
  if (SF_MODES.includes(raw.theme) && (raw.theme !== "custom" || bg)) out.theme = raw.theme;
  if (out.theme === "custom") out.background = bg;
  if (SF_ACCENTS.includes(ac) || sfHex(ac)) out.accent = sfHex(ac) || ac;
  if (SF_LOOKS.includes(raw.look)) out.look = raw.look;
  if (out.look === "glass" && SF_GLASS_LEVELS.includes(raw.glass)) out.glass = raw.glass;
  return Object.keys(out).length ? out : null;
}
function sfSharedMake() {
  const cards = new Set(), remember = (v) => { try { if (v) localStorage.setItem(SF_SHARED_KEY, JSON.stringify({ v: 1, ...v })); else localStorage.removeItem(SF_SHARED_KEY); } catch (e) { /* private window: no memory */ } };
  let conn = null, link = null, last = "";
  const S = {
    api: 1, value: null, prev: null, status: "wait",   // wait | ok | old (this Home Assistant does not know the command) | error
    set(raw) {
      S.prev = sfSharedClean(raw && raw.prev);   // the colours before the last change, kept with the others: one can go back to them days later
      S.value = sfSharedClean(raw); const js = JSON.stringify(S.value); if (js === last) return;
      last = js; remember(S.value); S.tell();
    },
    tell() { cards.forEach((c) => { try { c._sfShared(); } catch (e) { /* one card never stops the others */ } }); },
    join(card) { cards.add(card); },
    leave(card) { cards.delete(card); if (!cards.size) S.stop(); },
    stop() { const l = link; link = null; conn = null; if (l) { l.over = true; if (l.un) { try { Promise.resolve(l.un()).catch(() => {}); } catch (e) { /* the connection is gone */ } } } },
    // Called at each update of Home Assistant: does something only when the connection is a new one (after a cut, the connection resubscribes by itself).
    hass(h) {
      const c = h && h.connection; if (!c || typeof c.subscribeMessage !== "function" || !cards.size || c === conn) return;
      S.stop(); conn = c; const me = link = { over: false, un: null, _fcFail: false };
      Promise.resolve().then(() => c.subscribeMessage((ev) => { if (!me.over) { S.status = "ok"; S.set(ev && ev.value); } }, { type: "frontend/subscribe_system_data", key: SF_SHARED_KEY }))
        .then((un) => { if (me.over) { if (typeof un === "function") un(); } else { me.un = un; S.status = "ok"; } })
        .catch((e) => { if (me.over) return; me._fcFail = true; S.status = e && e.code === "unknown_command" ? "old" : "error"; if (S.status === "old") { S.set(null); S.tell(); } });   // told even without a value: an open editor then says that Home Assistant is too old; not asked again on this connection
    },
    // Writes the colours of all the cards (null: none) and gives back the previous ones. Refused by Home Assistant when the user is not an administrator.
    async save(h, v, prev = S.value) {
      const before = S.value, raw = v || prev ? { v: 1, ...v, ...(prev ? { prev: { v: 1, ...prev } } : {}) } : null, msg = { type: "frontend/set_system_data", key: SF_SHARED_KEY, value: raw };
      await (typeof h.callWS === "function" ? h.callWS(msg) : h.connection.sendMessagePromise(msg));
      S.status = "ok"; S.set(raw); return before;
    },
  };
  let kept = null; try { kept = JSON.parse(localStorage.getItem(SF_SHARED_KEY) || "null"); } catch (e) { /* unreadable: ignored */ }
  S.value = sfSharedClean(kept); last = JSON.stringify(S.value);   // the last known colours, so that the page does not open in blue before turning to them
  return S;
}
const sfShared = window.__sfTheme && window.__sfTheme.api === 1 ? window.__sfTheme : (window.__sfTheme = sfSharedMake());

// Sets on an element the colours of a look ({ palette, hex } of SfBase._look) and takes away the ones it had set before: the only place that writes them.
function sfPaint(el, look, had) {
  const want = look.vars ? look.vars : look.palette ? look.palette.vars : look.hex ? { "--sf-cyan": look.hex, "--sf-cyan-rgb": sfRgb(look.hex).join(" ") } : {}, old = had || {};
  if (want === old) return old;
  for (const k of Object.keys(old)) if (!(k in want)) el.style.removeProperty(k);
  for (const k of Object.keys(want)) if (old[k] !== want[k]) el.style.setProperty(k, want[k]);
  return want;
}
// Changes when Home Assistant changes its theme, day or night, the main colour of the user's profile, or the content of the theme files.
const sfObjIds = new WeakMap(); let sfObjN = 0;
function sfThemeKey(h) {
  const th = h && h.themes; if (!th) return "";
  const all = th.themes, sel = h.selectedTheme || {}; let id = 0; if (all && typeof all === "object") { id = sfObjIds.get(all) || (sfObjIds.set(all, ++sfObjN), sfObjN); }
  return [th.theme, th.darkMode, sel.theme, sel.primaryColor, sel.accentColor, id].join("|");
}
// Any CSS colour as "#rrggbb"; "" when it is not a colour, or not an opaque one.
const sfCssSeen = new Map(); let sfCssCtx = null;
function sfCssHex(v) {
  v = String(v || "").trim(); if (!v) return ""; if (sfHex(v)) return sfHex(v); if (sfCssSeen.has(v)) return sfCssSeen.get(v);
  let out = "";
  try {
    if (!/var\(|currentcolor|inherit|initial|unset|revert/i.test(v) && CSS.supports("color", v)) {
      if (!sfCssCtx) { const cv = document.createElement("canvas"); cv.width = cv.height = 1; sfCssCtx = cv.getContext("2d", { willReadFrequently: true }); }
      sfCssCtx.clearRect(0, 0, 1, 1); sfCssCtx.fillStyle = v; sfCssCtx.fillRect(0, 0, 1, 1); const d = sfCssCtx.getImageData(0, 0, 1, 1).data; if (d[3] >= 230) out = sfToHex([d[0], d[1], d[2]]);
    }
  } catch (e) { out = ""; }
  if (sfCssSeen.size > 100) sfCssSeen.clear(); sfCssSeen.set(v, out); return out;
}

const sfCanon = (t) => t;
// Which look a card has, and where it comes from. `host`: the card (or the editor); its configuration and Home Assistant are given at each reading.
class SfEye {
  constructor(host) { this._host = host; this.localName = "sf-card"; this._config = {}; this._hass = null; this._k = undefined; this._o = {}; }
  _look() {
    const c = this._config || {}, sh = sfShared.value || {}, tag = sfCanon(this.localName), wall = tag === "sf-ns-card";
    let source = "default", mode = "", bg = "";
    if (c.theme) { source = "card"; mode = String(c.theme); bg = sfHex(c.background); }
    else if (sh.theme) { source = "shared"; mode = sh.theme; bg = sfHex(sh.background); }
    else { mode = this._cssOpt("--sf-theme"); if (mode) { source = "theme"; bg = mode === "custom" ? sfHex(this._cssOpt("--sf-background")) : ""; } }
    const own = String((tag === "sf-radiators-card" ? c.theme_accent : c.accent) || "").trim().toLowerCase(), all = own ? "" : sh.accent || "";   // the radiators card has its own `accent` (colour of the radiators)
    let accent = own || all || this._cssOpt("--sf-accent"), moved = false;
    if (mode === "ha") { bg = this._haColor(["--ha-card-background", "--card-background-color", "--primary-background-color"]); if (!accent) { accent = this._haColor(["--primary-color"]); moved = true; } }
    if (!sfHex(accent) && !SF_ACCENTS.includes(accent)) accent = "";
    if ((mode === "custom" || mode === "ha") && bg && !wall) { const palette = sfPalette(bg, accent); return { source, mode, theme: palette.theme, palette, accent, hex: "", all: !!all }; }
    const night = !(this._hass && this._hass.themes && this._hass.themes.darkMode === false), theme = mode === "light" || ((mode === "auto" || mode === "ha") && !night) ? "light" : "dark";
    // A main colour chosen for all the cards must stay readable on this one, whatever its background. One written on the card itself is used as is.
    let hex = sfHex(accent); if (hex && (all || moved)) hex = sfAccentOn(hex, wall ? "wall" : theme);
    return { source, mode, theme, palette: null, accent, hex, all: !!all };
  }
  _style() {
    const c = this._config || {}, sh = sfShared.value || {}, low = (v) => String(v || "").trim().toLowerCase();
    let look = low(c.look), glass = low(c.glass);
    if (!look) { if (sh.look) { look = sh.look; glass = glass || sh.glass; } else { look = this._cssOpt("--sf-look"); if (look === "glass") glass = glass || this._cssOpt("--sf-glass"); } }
    if (!SF_LOOKS.includes(look) || (look === "glass" && sfCanon(this.localName) === "sf-ns-card")) look = "neon";
    return { look, glass: look !== "glass" ? "" : SF_GLASS_LEVELS.includes(glass) ? glass : "balanced" };
  }
  _haColor(names) { for (const n of names) { const h = sfCssHex(this._cssOpt(n)); if (h) return h; } return ""; }
  // A variable of the Home Assistant theme, read once per theme. These cards follow the day and night of Home Assistant when nothing is chosen.
  _cssOpt(name) {
    const h = this._host, none = name === "--sf-theme" ? "auto" : "", key = sfThemeKey(this._hass);
    if (!h || !h.isConnected) return none;
    if (this._k !== key) {   // Home Assistant writes the variables a moment after it announces the theme: read once more, a little later
      const first = this._k === undefined; this._k = key; this._o = {}; if (!first) setTimeout(() => { this._o = {}; if (h.isConnected && h._sfShared) h._sfShared(); }, 300);
    }
    if (!(name in this._o)) { try { this._o[name] = getComputedStyle(h).getPropertyValue(name).trim().replace(/['"]/g, "").toLowerCase(); } catch (e) { return none; } }
    return this._o[name] || none;
  }
}
// One per card. The card calls join() and leave() when it enters and leaves the page, hass() at each update (gives a text that changes with the look), paint() before drawing,
// and has a method _sfShared(), called when the look of all the cards has changed.
function card(host) {
  const eye = new SfEye(host); let had = {}; const read = (c, h) => { eye._config = c || {}; eye._hass = h; return [eye._look(), eye._style()]; };
  const set = (k, v) => { if ((host.getAttribute(k) || "") !== v) { if (v) host.setAttribute(k, v); else host.removeAttribute(k); } }, flag = (k, on) => { if (on !== host.hasAttribute(k)) host.toggleAttribute(k, on); };
  return {
    join() { eye._k = undefined; sfShared.join(host); }, leave() { sfShared.leave(host); },
    hass(c, h) { if (host.isConnected) sfShared.hass(h); const [L, S] = read(c, h); return [L.theme, L.palette ? L.palette.bg + L.palette.accent : "", L.accent, L.hex, S.look, S.glass].join(); },
    paint(c, h) {
      const [L, S] = read(c, h), V = S.glass ? sfGlassVars(L, S.glass) : L.palette ? L.palette.vars : null;
      set("theme", L.theme); set("look", S.look === "neon" ? "" : S.look); set("glass", S.glass); set("accent", !L.palette && ["amber", "green", "pink", "red"].includes(L.accent) ? L.accent : ""); flag("colors", !!L.palette);
      flag("in-glass", !!S.glass && getComputedStyle(host).getPropertyValue("--sf-in-glass").trim() === sfGlassKey(V, S.glass));
      had = sfPaint(host, V ? { vars: V["--sf-auto"] ? { ...V, "--sf-violet": V["--sf-auto"], "--sf-violet-rgb": sfRgb(V["--sf-auto"]).join(" ") } : V } : L, had);
      return { theme: L.theme, look: S.look, glass: S.glass };
    },
  };
}
const css = `
  :host([look="glass"]) { --sf-white-rgb:255 255 255; --sf-shade-rgb:0 0 0; } :host([look="glass"][theme="light"]) { --sf-shade-rgb:40 90 125; }
${SF_GLASS_CSS}`;
const TEXTS = {"colors.title":["Couleurs et style","Colours and style","Colores y estilo","Farben und Stil","Kleuren en stijl","Colori e stile","Cores e estilo","Kolory i styl","Цвета и стиль","颜色和风格","الألوان والنمط"],
  "colors.same":["Mêmes couleurs que mes autres cartes SF","Same colours as my other SF cards","Los mismos colores que mis otras tarjetas SF","Gleiche Farben wie meine anderen SF-Karten","Dezelfde kleuren als mijn andere SF-kaarten","Stessi colori delle mie altre schede SF","As mesmas cores dos meus outros cartões SF","Te same kolory co moje inne karty SF","Те же цвета, что у других моих карточек SF","与我的其他 SF 卡片颜色相同","نفس ألوان بطاقات SF الأخرى"],
  "colors.auto":["Clair ou sombre, selon Home Assistant","Light or dark, follows Home Assistant","Claro u oscuro, según Home Assistant","Hell oder dunkel, je nach Home Assistant","Licht of donker, volgt Home Assistant","Chiaro o scuro, secondo Home Assistant","Claro ou escuro, segundo o Home Assistant","Jasny lub ciemny, zależnie od Home Assistant","Светлая или тёмная, вслед за Home Assistant","浅色或深色，跟随 Home Assistant","فاتح أو داكن، حسب Home Assistant"],
  "colors.ha":["Mêmes couleurs que Home Assistant","Same colours as Home Assistant","Los mismos colores que Home Assistant","Gleiche Farben wie Home Assistant","Dezelfde kleuren als Home Assistant","Stessi colori di Home Assistant","As mesmas cores do Home Assistant","Te same kolory co Home Assistant","Те же цвета, что в Home Assistant","与 Home Assistant 颜色相同","نفس ألوان Home Assistant"],
  "colors.custom":["Je choisis mes couleurs","I choose my colours","Elijo mis colores","Ich wähle meine Farben","Ik kies mijn kleuren","Scelgo i miei colori","Escolho as minhas cores","Wybieram swoje kolory","Я выбираю свои цвета","自选颜色","أختار ألواني"],
  "colors.background":["Fond de la carte","Card background","Fondo de la tarjeta","Hintergrund der Karte","Achtergrond van de kaart","Sfondo della scheda","Fundo do cartão","Tło karty","Фон карточки","卡片背景","خلفية البطاقة"],
  "colors.main":["Couleur des titres et des boutons","Colour of titles and buttons","Color de los títulos y botones","Farbe der Titel und Knöpfe","Kleur van titels en knoppen","Colore di titoli e pulsanti","Cor dos títulos e botões","Kolor tytułów i przycisków","Цвет заголовков и кнопок","标题和按钮的颜色","لون العناوين والأزرار"],
  "colors.follow":["Couleur normale","Normal colour","Color normal","Normale Farbe","Normale kleur","Colore normale","Cor normal","Zwykły kolor","Обычный цвет","默认颜色","اللون العادي"],
  "colors.cyan":["Bleu SF","SF blue","Azul SF","SF-Blau","SF-blauw","Blu SF","Azul SF","Niebieski SF","Синий SF","SF 蓝","أزرق SF"],
  "colors.amber":["Ambre","Amber","Ámbar","Bernstein","Amber","Ambra","Âmbar","Bursztynowy","Янтарный","琥珀色","كهرماني"],
  "colors.green":["Vert","Green","Verde","Grün","Groen","Verde","Verde","Zielony","Зелёный","绿色","أخضر"],
  "colors.pink":["Rose","Pink","Rosa","Rosa","Roze","Rosa","Rosa","Różowy","Розовый","粉色","وردي"],
  "colors.red":["Rouge","Red","Rojo","Rot","Rood","Rosso","Vermelho","Czerwony","Красный","红色","أحمر"],
  "colors.other":["Autre couleur","Other colour","Otro color","Andere Farbe","Andere kleur","Altro colore","Outra cor","Inny kolor","Другой цвет","其他颜色","لون آخر"],
  "colors.moved":["Couleur un peu changée pour que le texte reste lisible.","Changed a little so the text stays readable.","Color un poco cambiado para que el texto siga siendo legible.","Etwas angepasst, damit der Text lesbar bleibt.","Iets aangepast zodat de tekst leesbaar blijft.","Leggermente cambiato perché il testo resti leggibile.","Um pouco alterada para o texto continuar legível.","Nieco zmieniony, aby tekst był czytelny.","Немного изменён, чтобы текст читался.","略作调整，以保持文字清晰。","تم تغييره قليلًا ليبقى النص مقروءًا."],
  "colors.picked":["Votre choix","Your choice","Su elección","Ihre Wahl","Uw keuze","La tua scelta","A sua escolha","Twój wybór","Ваш выбор","您的选择","اختيارك"],
  "colors.shown":["Affiché","Shown","Mostrado","Angezeigt","Getoond","Mostrato","Mostrada","Wyświetlany","Показано","显示","المعروض"],
  "colors.ha_note":["Peut être un peu différente, pour rester lisible.","May look slightly different, to stay readable.","Puede ser un poco diferente, para que se lea bien.","Kann etwas abweichen, damit alles lesbar bleibt.","Kan iets afwijken, om leesbaar te blijven.","Può essere un po' diverso, per restare leggibile.","Pode ser um pouco diferente, para continuar legível.","Może się nieco różnić, aby pozostać czytelny.","Может немного отличаться, чтобы текст читался.","可能略有不同，以保持清晰。","قد يختلف قليلًا ليبقى مقروءًا."],
  "colors.alerts":["Les alertes gardent toujours leurs couleurs : rouge, orange, vert.","Alerts always keep their own colours: red, orange, green.","Las alertas conservan siempre sus colores: rojo, naranja, verde.","Warnungen behalten immer ihre Farben: Rot, Orange, Grün.","Waarschuwingen houden altijd hun eigen kleuren: rood, oranje, groen.","Gli allarmi mantengono sempre i loro colori: rosso, arancione, verde.","Os alertas mantêm sempre as suas cores: vermelho, laranja, verde.","Alarmy zawsze zachowują swoje kolory: czerwony, pomarańczowy, zielony.","Тревоги всегда сохраняют свои цвета: красный, оранжевый, зелёный.","警报始终保持自己的颜色：红、橙、绿。","تحتفظ التنبيهات دائمًا بألوانها: الأحمر والبرتقالي والأخضر."],
  "colors.all":["Utiliser ces réglages pour toutes mes cartes SF","Use this look for all my SF cards","Usar este aspecto en todas mis tarjetas SF","Dieses Aussehen für alle meine SF-Karten verwenden","Dit uiterlijk voor al mijn SF-kaarten gebruiken","Usa questo aspetto per tutte le mie schede SF","Usar este aspeto em todos os meus cartões SF","Użyj tego wyglądu we wszystkich moich kartach SF","Использовать этот вид для всех моих карточек SF","将此外观用于我所有的 SF 卡片","استخدام هذا المظهر لكل بطاقات SF"],
  "colors.all_ask":["Vos cartes SF vont changer tout de suite, sur tous vos écrans, sauf celles qui ont leurs propres réglages. Fermer cette fenêtre ne l'annulera pas.","Your SF cards will change right away, on all your screens, except cards with their own look. Closing this window will not cancel it.","Sus tarjetas SF cambiarán de inmediato, en todas sus pantallas, salvo las que tienen un aspecto propio. Cerrar esta ventana no lo anulará.","Ihre SF-Karten ändern sich sofort, auf allen Bildschirmen, außer Karten mit eigenem Aussehen. Das Schließen dieses Fensters macht es nicht rückgängig.","Uw SF-kaarten veranderen meteen, op al uw schermen, behalve kaarten met een eigen uiterlijk. Dit venster sluiten maakt dat niet ongedaan.","Le tue schede SF cambieranno subito, su tutti gli schermi, tranne quelle con un aspetto proprio. Chiudere questa finestra non lo annullerà.","Os seus cartões SF vão mudar de imediato, em todos os ecrãs, exceto os que têm um aspeto próprio. Fechar esta janela não anula a alteração.","Karty SF zmienią się od razu na wszystkich ekranach, oprócz kart z własnym wyglądem. Zamknięcie tego okna tego nie cofnie.","Карточки SF изменятся сразу на всех экранах, кроме карточек со своим видом. Закрытие этого окна не отменит изменение.","您的 SF 卡片将立即在所有屏幕上更改，有自己外观的卡片除外。关闭此窗口不会取消更改。","ستتغير بطاقات SF فورًا على كل شاشاتك، ما عدا البطاقات ذات المظهر الخاص. إغلاق هذه النافذة لن يلغي ذلك."],
  "colors.confirm":["Appuyez encore pour confirmer","Press again to confirm","Pulse otra vez para confirmar","Zum Bestätigen erneut drücken","Druk nogmaals om te bevestigen","Premi di nuovo per confermare","Prima de novo para confirmar","Naciśnij ponownie, aby potwierdzić","Нажмите ещё раз для подтверждения","再按一次确认","اضغط مرة أخرى للتأكيد"],
  "colors.all_done":["C'est fait et enregistré : vous pouvez fermer cette fenêtre. Une carte n'a pas changé ? Ouvrez-la et choisissez les mêmes couleurs et le même style que vos autres cartes SF.","Done and saved: you can close this window. A card did not change? Open it and choose the same colours and the same style as your other SF cards.","Hecho y guardado: puede cerrar esta ventana. ¿Una tarjeta no ha cambiado? Ábrala y elija los mismos colores y el mismo estilo que sus otras tarjetas SF.","Fertig und gespeichert: Sie können dieses Fenster schließen. Eine Karte hat sich nicht geändert? Öffnen Sie sie und wählen Sie die gleichen Farben und den gleichen Stil wie bei Ihren anderen SF-Karten.","Klaar en opgeslagen: u kunt dit venster sluiten. Is een kaart niet veranderd? Open de kaart en kies dezelfde kleuren en dezelfde stijl als uw andere SF-kaarten.","Fatto e salvato: puoi chiudere questa finestra. Una scheda non è cambiata? Aprila e scegli gli stessi colori e lo stesso stile delle altre schede SF.","Feito e guardado: pode fechar esta janela. Um cartão não mudou? Abra-o e escolha as mesmas cores e o mesmo estilo dos seus outros cartões SF.","Gotowe i zapisane: możesz zamknąć to okno. Któraś karta się nie zmieniła? Otwórz ją i wybierz te same kolory i ten sam styl co w innych kartach SF.","Готово и сохранено: это окно можно закрыть. Карточка не изменилась? Откройте её и выберите те же цвета и тот же стиль, что у других карточек SF.","已完成并保存：您可以关闭此窗口。某张卡片没有变化？打开它，选择与其他 SF 卡片相同的颜色和风格。","تم الحفظ: يمكنك إغلاق هذه النافذة. لم تتغير بطاقة؟ افتحها واختر نفس الألوان ونفس النمط كبطاقات SF الأخرى."],
  "colors.undo":["Annuler ce changement","Undo this change","Deshacer este cambio","Diese Änderung rückgängig machen","Deze wijziging ongedaan maken","Annulla questa modifica","Anular esta alteração","Cofnij tę zmianę","Отменить это изменение","撤销此更改","التراجع عن هذا التغيير"],
  "colors.undone":["L'apparence d'avant est revenue.","The previous look is back.","Ha vuelto el aspecto anterior.","Das vorherige Aussehen ist zurück.","Het vorige uiterlijk is terug.","L'aspetto precedente è tornato.","O aspeto anterior voltou.","Przywrócono poprzedni wygląd.","Прежний вид возвращён.","已恢复之前的外观。","عاد المظهر السابق."],
  "colors.reset":["Revenir à l'apparence SF de départ","Back to the original SF look","Volver al aspecto SF original","Zurück zum ursprünglichen SF-Aussehen","Terug naar het oorspronkelijke SF-uiterlijk","Torna all'aspetto SF originale","Voltar ao aspeto SF original","Wróć do oryginalnego wyglądu SF","Вернуть исходный вид SF","恢复 SF 原始外观","العودة إلى مظهر SF الأصلي"],
  "colors.admin":["Seul un administrateur de la maison peut changer toutes les cartes. Vous pouvez changer celle-ci.","Only a home administrator can change all cards. You can still change this one.","Solo un administrador de la casa puede cambiar todas las tarjetas. Puede cambiar esta.","Nur ein Administrator kann alle Karten ändern. Diese hier können Sie ändern.","Alleen een beheerder kan alle kaarten wijzigen. Deze kunt u wel wijzigen.","Solo un amministratore della casa può cambiare tutte le schede. Puoi cambiare questa.","Só um administrador da casa pode mudar todos os cartões. Pode mudar este.","Tylko administrator może zmienić wszystkie karty. Tę możesz zmienić.","Только администратор может изменить все карточки. Эту вы можете изменить.","只有管理员可以更改所有卡片。您仍可更改此卡片。","يمكن لمسؤول المنزل فقط تغيير كل البطاقات. يمكنك تغيير هذه البطاقة."],
  "colors.old":["Pour changer toutes les cartes d'un coup, mettez Home Assistant à jour (2025.12 ou plus récent).","To change all cards at once, update Home Assistant (2025.12 or later).","Para cambiar todas las tarjetas a la vez, actualice Home Assistant (2025.12 o posterior).","Um alle Karten auf einmal zu ändern, aktualisieren Sie Home Assistant (2025.12 oder neuer).","Werk Home Assistant bij (2025.12 of nieuwer) om alle kaarten tegelijk te wijzigen.","Per cambiare tutte le schede insieme, aggiorna Home Assistant (2025.12 o successivo).","Para mudar todos os cartões de uma vez, atualize o Home Assistant (2025.12 ou mais recente).","Aby zmienić wszystkie karty naraz, zaktualizuj Home Assistant (2025.12 lub nowszy).","Чтобы изменить все карточки сразу, обновите Home Assistant (2025.12 или новее).","要一次更改所有卡片，请更新 Home Assistant（2025.12 或更高版本）。","لتغيير كل البطاقات دفعة واحدة، حدّث Home Assistant (2025.12 أو أحدث)."],
  "colors.back":["Revenir à mon apparence d'avant","Back to my previous look","Volver a mi aspecto anterior","Zurück zu meinem vorherigen Aussehen","Terug naar mijn vorige uiterlijk","Torna al mio aspetto precedente","Voltar ao meu aspeto anterior","Wróć do mojego poprzedniego wyglądu","Вернуть мой прежний вид","恢复我之前的外观","العودة إلى مظهري السابق"],
  "colors.hint":["Pour changer toutes vos cartes SF, choisissez d'abord des couleurs ou un style ici.","To change all your SF cards, first choose colours or a style here.","Para cambiar todas sus tarjetas SF, elija primero aquí los colores o un estilo.","Um alle SF-Karten zu ändern, wählen Sie zuerst hier Farben oder einen Stil.","Kies eerst hier kleuren of een stijl om al uw SF-kaarten te wijzigen.","Per cambiare tutte le schede SF, scegli prima qui i colori o uno stile.","Para mudar todos os cartões SF, escolha primeiro aqui as cores ou um estilo.","Aby zmienić wszystkie karty SF, najpierw wybierz tu kolory lub styl.","Чтобы изменить все карточки SF, сначала выберите здесь цвета или стиль.","要更改所有 SF 卡片，请先在此选择颜色或风格。","لتغيير كل بطاقات SF، اختر الألوان أو النمط هنا أولًا."],
  "style.neon":["Néon","Neon","Neón","Neon","Neon","Neon","Néon","Neon","Неон","霓虹","نيون"],
  "style.calm":["Calme","Calm","Tranquilo","Ruhig","Rustig","Calmo","Calmo","Spokojny","Спокойный","简洁","هادئ"],
  "style.glass":["Verre","Glass","Cristal","Glas","Glas","Vetro","Vidro","Szkło","Стекло","玻璃","زجاج"],
  "style.level":["Transparence","Transparency","Transparencia","Transparenz","Transparantie","Trasparenza","Transparência","Przezroczystość","Прозрачность","透明度","الشفافية"],
  "style.frosted":["Faible","Low","Baja","Gering","Laag","Bassa","Baixa","Mała","Низкая","低","منخفضة"],
  "style.balanced":["Moyenne","Medium","Media","Mittel","Gemiddeld","Media","Média","Średnia","Средняя","中","متوسطة"],
  "style.clear":["Forte","High","Alta","Hoch","Hoog","Alta","Alta","Duża","Высокая","高","عالية"],
  "style.note":["Plus joli avec une image de fond. Pour l'ajouter : crayon en haut du tableau de bord, crayon à côté du nom de l'onglet, puis Arrière-plan. Votre tablette ralentit ? Choisissez Calme.","Looks best with a background picture. To add one: pencil at the top of the dashboard, pencil next to the tab name, then Background. Your tablet gets slow? Choose Calm.","Queda mejor con una imagen de fondo. Para añadirla: lápiz arriba del panel, lápiz junto al nombre de la pestaña y Fondo. ¿Su tableta va lenta? Elija Tranquilo.","Am schönsten mit einem Hintergrundbild. So fügen Sie eines hinzu: Stift oben im Dashboard, Stift neben dem Namen des Tabs, dann Hintergrund. Tablet langsam? Wählen Sie Ruhig.","Het mooist met een achtergrondafbeelding. Toevoegen: potlood bovenaan het dashboard, potlood naast de naam van het tabblad, dan Achtergrond. Tablet traag? Kies Rustig.","Rende meglio con un'immagine di sfondo. Per aggiungerla: matita in alto nella plancia, matita accanto al nome della scheda, poi Sfondo. Il tablet rallenta? Scegli Calmo.","Fica melhor com uma imagem de fundo. Para a adicionar: lápis no topo do painel, lápis ao lado do nome do separador e depois Fundo. O tablet fica lento? Escolha Calmo.","Najlepiej z obrazem tła. Aby go dodać: ołówek u góry pulpitu, ołówek obok nazwy karty widoku, potem Tło. Tablet zwalnia? Wybierz Spokojny.","Лучше всего с фоновым изображением. Чтобы добавить: карандаш вверху панели, карандаш рядом с названием вкладки, затем «Фон». Планшет тормозит? Выберите «Спокойный».","使用背景图片效果最佳。添加方法：点按仪表板顶部的铅笔，再点按标签页名称旁的铅笔，然后选择“背景”。平板变慢？请选择“简洁”。","يبدو أجمل مع صورة خلفية. لإضافتها: القلم أعلى اللوحة، ثم القلم بجانب اسم علامة التبويب، ثم الخلفية. جهازك اللوحي بطيء؟ اختر «هادئ»."],
  "style.same":["Même style que mes autres cartes SF","Same style as my other SF cards","El mismo estilo que mis otras tarjetas SF","Gleicher Stil wie meine anderen SF-Karten","Dezelfde stijl als mijn andere SF-kaarten","Stesso stile delle mie altre schede SF","O mesmo estilo dos meus outros cartões SF","Ten sam styl co moje inne karty SF","Тот же стиль, что у других моих карточек SF","与我的其他 SF 卡片风格相同","نفس نمط بطاقات SF الأخرى"],
  "style.clear_note":["Certaines couleurs changent un peu. Difficile à lire ? Choisissez Faible.","Some colours change a little. Hard to read? Choose Low.","Algunos colores cambian un poco. ¿Se lee mal? Elija Baja.","Einige Farben ändern sich etwas. Schwer lesbar? Wählen Sie Gering.","Sommige kleuren veranderen iets. Moeilijk leesbaar? Kies Laag.","Alcuni colori cambiano un po'. Si legge male? Scegli Bassa.","Algumas cores mudam um pouco. Difícil de ler? Escolha Baixa.","Niektóre kolory trochę się zmieniają. Trudno odczytać? Wybierz Małą.","Некоторые цвета немного меняются. Плохо читается? Выберите «Низкая».","部分颜色会略有变化。看不清？请选择“低”。","تتغير بعض الألوان قليلًا. القراءة صعبة؟ اختر «منخفضة»."],
  "colors.failed":["Cela n'a pas marché : rien n'a changé. Réessayez dans un instant.","It did not work: nothing has changed. Try again in a moment.","No ha funcionado: nada ha cambiado. Inténtelo de nuevo en un momento.","Das hat nicht geklappt: Nichts wurde geändert. Versuchen Sie es gleich noch einmal.","Het is niet gelukt: er is niets veranderd. Probeer het zo opnieuw.","Non ha funzionato: nulla è cambiato. Riprova tra poco.","Não funcionou: nada mudou. Tente de novo daqui a pouco.","Nie udało się: nic się nie zmieniło. Spróbuj ponownie za chwilę.","Не получилось: ничего не изменилось. Попробуйте ещё раз чуть позже.","未成功：没有任何更改。请稍后重试。","لم ينجح ذلك: لم يتغير شيء. حاول مجددًا بعد قليل."],
  "common.dark":["Sombre","Dark","Oscuro","Dunkel","Donker","Scuro","Escuro","Ciemny","Тёмная","深色","داكن"],
  "common.light":["Clair","Light","Claro","Hell","Licht","Chiaro","Claro","Jasny","Светлая","浅色","فاتح"],
  "look.style":["Style","Style","Estilo","Stil","Stijl","Stile","Estilo","Styl","Стиль","风格","النمط"]};
const LANGS = ["fr", "en", "es", "de", "nl", "it", "pt", "pl", "ru", "zh", "ar"];
const SF_ED_BASE_CSS = `
  :host { display:block; }
  details { border:1px solid var(--divider-color); border-radius:10px; margin:0 0 8px; background:var(--card-background-color); }
  details > summary { display:flex; align-items:center; gap:6px; padding:8px 10px; cursor:pointer; list-style:none; font-weight:500; }
  details > summary::-webkit-details-marker { display:none; }
  details > summary::before { content:"▸"; color:var(--secondary-text-color); }
  details[open] > summary::before { content:"▾"; }
  summary .t { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .body { padding:4px 10px 10px; }
  button { font:inherit; cursor:pointer; border:1px solid var(--divider-color); background:transparent;
    color:var(--primary-text-color); border-radius:8px; padding:3px 9px; }
  button:hover { border-color:var(--primary-color); }
`;
const SF_ED_COLORS_CSS = `
  .colors summary i { width:16px; height:16px; }
  .colors i { display:inline-block; width:22px; height:22px; border-radius:50%; border:1px solid var(--divider-color); flex:none; box-sizing:border-box; }
  .colors label.opt { display:flex; align-items:center; gap:8px; min-height:32px; cursor:pointer; }
  .colors input[type="radio"] { margin:0 4px; width:18px; height:18px; accent-color:var(--primary-color); flex:none; }
  .colors .row { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:4px 0 8px; }
  .colors .row.in { margin-inline-start:26px; }
  .colors input[type="color"] { width:44px; height:32px; padding:0; border:1px solid var(--divider-color); border-radius:8px; background:none; cursor:pointer; }
  .colors .dotb { padding:4px; border-radius:50%; line-height:0; border:2px solid transparent; }
  .colors .dotb[aria-pressed="true"], .colors .none[aria-pressed="true"] { border-color:var(--primary-color); }
  .colors .cap { font-weight:600; margin:10px 0 2px; }
  .colors .note { font-size:12px; line-height:1.45; color:var(--secondary-text-color); margin:0 0 6px; }
  .colors .say:not(:empty) { margin:8px 0; padding:8px 10px; border-radius:10px; border:1px solid var(--primary-color); line-height:1.45; }
  .colors .wide { display:block; width:100%; margin:6px 0 0; padding:10px; text-align:center; }
  .colors .wide.armed { background:var(--primary-color); color:var(--text-primary-color, white); }
  .colors :focus-visible { outline:2px solid var(--primary-color); outline-offset:2px; }
  @media (pointer: coarse) { .colors label.opt, .colors .wide, .colors input[type="color"] { min-height:44px; } .colors .dotb { padding:9px; } }
`;
// The options this section owns on a card. The radiators card has its own `accent` (colour of the radiators), edited in its form.
const sfColorKeys = (tag) => ["theme", "background", tag === "sf-radiators-card" ? "theme_accent" : "accent", "look", "glass"];
function sfColorBlock(ed) {
  const tag = sfCanon(ed.localName.replace(/-editor$/, "")), [, , AC] = sfColorKeys(tag), wall = tag === "sf-ns-card", c = () => ed._config, t = (k) => ed._t(k);
  const mk = (n, cls, txt) => { const e = document.createElement(n); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  const dot = (color, title) => { const i = mk("i"); i.style.background = color; if (title) i.title = title; return i; };
  const own = () => { const o = {}; for (const k of sfColorKeys(tag)) if (c()[k]) o[k === AC ? "accent" : k] = c()[k]; return o; };
  // What the card shows now, worked out as the card does it (a card that is never put on the page).
  const look = () => { const p = new SfEye(null); p._config = { ...(c().theme ? { theme: c().theme, background: c().background } : {}), ...(c()[AC] ? { accent: c()[AC] } : {}) }; p._hass = ed._hass; p._host = ed.host; return p._look(); };
  const style = () => { const p = new SfEye(null); p._config = { look: c().look, glass: c().glass }; p._hass = ed._hass; p._host = ed.host; return p._style(); };
  const shown = (L) => { const V = L.palette ? L.palette.vars : null, css = L.theme === "light" ? SF_VARS_LIGHT : SF_VARS_DARK, get = (k) => (V ? V["--sf-" + k] : (css.match(new RegExp(`--sf-${k}:([^;]+);`)) || [])[1]);
    return { bg: get(L.theme === "light" ? "bg0" : "bg1"), main: L.hex || (!V && SF_ACCENTS.includes(L.accent) ? get(L.accent) : get("cyan")), get }; };
  const box = mk("details", "colors"), sum = mk("summary"), body = mk("div", "body"), foot = mk("div"), say = mk("div", "say"), tail = mk("div"); say.setAttribute("role", "status"); box.append(sum, body, foot, say, tail); box.open = ed._open.has("_colors");
  box.addEventListener("toggle", () => { if (box.open) ed._open.add("_colors"); else ed._open.delete("_colors"); });
  const name = "sfcol" + (sfColorBlock.n = (sfColorBlock.n || 0) + 1);
  let armed = "", armT = null, raf = null; const st = ed._colors || (ed._colors = { say: "", undo: null });
  // Writes in the configuration; `soft`: a colour being dragged, at most one update per frame and nothing rebuilt, so that the picker stays open.
  const write = (o, soft) => {
    for (const [k, v] of Object.entries(o)) if (v) c()[k] = v; else delete c()[k];
    st.say = ""; if (!soft) { cancelAnimationFrame(raf); raf = null; ed._emit(); draw(); return; }
    if (!raf) raf = requestAnimationFrame(() => { raf = null; ed._emit(); live(); });
  };
  let live = () => {};
  const picker = (value, label, put) => { const i = mk("input"); i.type = "color"; i.value = value; i.setAttribute("aria-label", label); i.title = label; i.addEventListener("input", () => put(i.value, true)); i.addEventListener("change", () => put(i.value, true)); return i; };
  // "Your choice → shown", only when they differ.
  const movedRow = () => { const r = mk("div", "row in"); r.setAttribute("role", "status"); return [r, (from, to) => { r.textContent = ""; if (!from || !to || from === to) { r.hidden = true; return; } r.hidden = false; r.append(dot(from, t("colors.picked")), "→", dot(to, t("colors.shown")), mk("span", "note", t("colors.moved"))); }]; };
  const press = async (what, act) => {
    if (armed !== what) { armed = what; clearTimeout(armT); armT = setTimeout(() => { armed = ""; if (box.isConnected) draw(); }, 8000); draw(what); return; }
    armed = ""; clearTimeout(armT);
    try { await act(); } catch (e) { st.say = e && e.code === "unauthorized" ? "colors.admin" : e && e.code === "unknown_command" ? "colors.old" : "colors.failed"; }
    draw(what);
  };
  const swap = async (next) => {   // gives `next` to all the cards; this card then follows them. Everything can be undone.
    const mine = {}, prev = sfShared.prev; for (const k of sfColorKeys(tag)) mine[k] = c()[k];
    const before = await sfShared.save(ed._hass, next); st.undo = { before, prev, mine, after: JSON.stringify(sfShared.value) };
    if (Object.keys(own()).length) { for (const k of sfColorKeys(tag)) delete c()[k]; ed._emit(); }
  };
  // Below the choices: the buttons for all the cards, what just happened, the way back.
  const ends = () => {
    foot.textContent = tail.textContent = ""; if (ed._nested || wall) return;
    const wide = (k, what, fn) => { const b = mk("button", "wide" + (armed === what ? " armed" : ""), armed === what ? t("colors.confirm") : t(k)); b.type = "button"; b.dataset.k = what; b.addEventListener("click", fn); return b; };
    const all = (k, what, next) => foot.append(wide(k, what, () => press(what, async () => { await swap(next()); st.say = "colors.all_done"; })));
    const now = JSON.stringify(sfShared.value), undo = st.undo && st.undo.after === now ? st.undo : null, admin = !(ed._hass && ed._hass.user && ed._hass.user.is_admin === false);   // someone else changed the colours since: nothing to undo here any more
    if (sfShared.status === "old") foot.append(mk("div", "note", t("colors.old")));
    else if (!admin) foot.append(mk("div", "note", t("colors.admin")));
    else {
      // What this card does not choose stays as it is on all the cards.
      if (Object.keys(own()).length) all("colors.all", "all", () => { const n = { ...sfShared.value, ...own() }; if (n.theme !== "custom") delete n.background; if (n.look !== "glass") delete n.glass; return n; });
      else if (!st.say) foot.append(mk("div", "note", t("colors.hint")));
      if (!undo && sfShared.prev && JSON.stringify(sfShared.prev) !== now) all("colors.back", "back", () => sfShared.prev);
      if (sfShared.value && !undo) all("colors.reset", "reset", () => null);
    }
    const txt = armed ? t("colors.all_ask") : st.say ? t(st.say) : ""; if (say.textContent !== txt) say.textContent = txt;
    if (undo && !armed) tail.append(wide("colors.undo", "undo", async () => { try { await sfShared.save(ed._hass, undo.before, undo.prev); st.undo = null; for (const [k, v] of Object.entries(undo.mine)) if (v) c()[k] = v; else delete c()[k]; ed._emit(); st.say = "colors.undone"; } catch (e) { st.say = "colors.failed"; } draw("m"); }));
  };
  const draw = (focus) => {
    const L = look(), S = shown(L), hadFocus = ed.shadowRoot && ed.shadowRoot.activeElement, key = focus || (hadFocus && box.contains(hadFocus) && hadFocus.dataset.k) || "";
    sum.textContent = ""; sum.append(mk("span", "t", t("colors.title")), dot(S.bg), dot(S.main)); body.textContent = ""; let moved = () => {};
    if (wall) body.append(mk("div", "note", t("colors.wall")));
    else {
      const g = mk("div"); g.setAttribute("role", "radiogroup"); g.setAttribute("aria-label", t("colors.title")); body.append(g);
      const cur = c().theme ? (SF_MODES.includes(c().theme) ? c().theme : "dark") : "";
      for (const [v, k] of [["", "colors.same"], ["dark", "common.dark"], ["light", "common.light"], ["auto", "colors.auto"], ["ha", "colors.ha"], ["custom", "colors.custom"]]) {
        const l = mk("label", "opt"), r = mk("input"); r.type = "radio"; r.name = name; r.checked = v === cur && (v !== "" || !c()[AC]); r.dataset.k = "m" + v;
        r.addEventListener("change", () => write(v === "custom" ? { theme: v, background: S.bg } : v ? { theme: v, background: "" } : { theme: "", background: "", [AC]: "" })); l.append(r, mk("span", "", t(k))); g.append(l);
        if (v === "ha" && cur === "ha") { const n = mk("div", "note", t("colors.ha_note")); n.style.marginInlineStart = "26px"; g.append(n); }
        if (v === "custom" && cur === "custom") {
          const row = mk("div", "row in"), bg = sfHex(c().background) || S.bg, [mr, mv] = movedRow(), p = picker(bg, t("colors.background"), (x, soft) => write({ background: x }, soft)); p.dataset.k = "bg";
          row.append(mk("span", "", t("colors.background")), p); g.append(row, mr); mv(bg, L.palette && L.palette.bg); moved = (N) => mv(sfHex(c().background), N.palette && N.palette.bg);
        }
      }
    }
    body.append(mk("div", "cap", t("colors.main")));
    const row = mk("div", "row"), cur = String(c()[AC] || "").toLowerCase(), hexNow = sfHex(cur), [mr2, mv2] = movedRow(); body.append(row, mr2);
    const no = mk("button", "none", t("colors.follow")); no.type = "button"; no.dataset.k = "a"; no.setAttribute("aria-pressed", String(!cur)); no.addEventListener("click", () => write({ [AC]: "" })); row.append(no);
    for (const a of SF_ACCENTS) { const b = mk("button", "dotb"), n = t("colors." + a); b.type = "button"; b.dataset.k = "a" + a; b.title = n; b.setAttribute("aria-label", n); b.setAttribute("aria-pressed", String(cur === a)); b.append(dot(L.palette && a === "cyan" ? sfPalette(L.palette.bg, "cyan").accent : S.get(a) && a !== "cyan" ? S.get(a) : (( L.theme === "light" ? SF_VARS_LIGHT : SF_VARS_DARK).match(/--sf-cyan:([^;]+);/) || [])[1])); b.addEventListener("click", () => write({ [AC]: a })); row.append(b); }
    const lab = mk("label", "opt"), pk = picker(hexNow || sfHex(S.main) || sfHex(cur) || S.main, t("colors.other"), (x, soft) => write({ [AC]: x }, soft)); pk.dataset.k = "other"; lab.append(pk, mk("span", "", t("colors.other"))); row.append(lab);
    const main = (N) => { const h = sfHex(c()[AC]); mv2(h, h && N.palette ? N.palette.accent : h); sum.replaceChildren(sum.firstChild, dot(shown(N).bg), dot(shown(N).main)); };
    { const h = hexNow; mv2(h, h && L.palette ? L.palette.accent : h); }
    // A colour being dragged: the picker stays, everything that depends on it follows.
    live = () => { const N = look(), a = String(c()[AC] || "").toLowerCase(); moved(N); main(N); no.setAttribute("aria-pressed", String(!a)); row.querySelectorAll(".dotb").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === "a" + a))); const same = body.querySelector('[data-k="m"]'); if (same) same.checked = !c().theme && !a; ends(); };
    body.append(mk("div", "note", t("colors.alerts")));
    if (!wall) {
      const pills = (cap, list, cur, put) => { const r = mk("div", "row"); r.setAttribute("role", "group"); r.setAttribute("aria-label", t(cap)); for (const [v, k, id] of list) { const b = mk("button", "none", t(k)); b.type = "button"; b.dataset.k = id; b.setAttribute("aria-pressed", String(v === cur)); b.addEventListener("click", () => write(put(v))); r.append(b); } body.append(mk("div", "cap", t(cap)), r); };
      const S2 = style(), lk = String(c().look || "").toLowerCase();
      pills("look.style", [["", "style.same", "s"], ["neon", "style.neon", "sneon"], ["calm", "style.calm", "scalm"], ["glass", "style.glass", "sglass"]], lk, (v) => ({ look: v, glass: "" }));
      if (S2.look === "glass") { pills("style.level", SF_GLASS_LEVELS.map((l) => [l, "style." + l, "g" + l]), S2.glass, (v) => ({ look: "glass", glass: v })); if (S2.glass === "clear") body.append(mk("div", "note", t("style.clear_note"))); body.append(mk("div", "note", t("style.note"))); }
    }
    ends();
    if (key) { const f = box.querySelector(`[data-k="${key}"]`) || (focus && box.querySelector('[data-k="undo"], [data-k="m"], button')); if (f) f.focus({ preventScroll: true }); }
  };
  draw(); ed._colorsDraw = () => { if (!raf) draw(); };
  return box;
}

// The section, for an editor made with <ha-form>. `change(options)` receives the five options of the look ("" = to be removed).
function section(tag, change) {
  const host = document.createElement("div"), root = host.attachShadow({ mode: "open" }), keys = sfColorKeys(tag); let lang = "en", box = null, sent = "";
  root.innerHTML = `<style>${SF_ED_BASE_CSS}${SF_ED_COLORS_CSS}</style>`;
  const pick = (c) => { const o = {}; for (const k of keys) o[k] = c && c[k] ? c[k] : ""; return o; };
  const ed = { localName: tag + "-editor", _config: {}, _hass: null, _open: new Set(), shadowRoot: root, host, _t: (k) => { const r = TEXTS[k], i = LANGS.indexOf(lang); return r ? r[i < 0 ? 1 : i] || r[1] : k; },
    _emit() { const o = pick(ed._config); sent = JSON.stringify(o); change(o); } };
  const draw = () => { if (box) ed._colorsDraw(); else { box = sfColorBlock(ed); root.append(box); } }, me = { _sfShared: () => { if (box) ed._colorsDraw(); } };
  return {
    el: host, keys, join() { sfShared.join(me); sfShared.hass(ed._hass); }, leave() { sfShared.leave(me); },
    set(c, h, l) {
      const was = sfThemeKey(ed._hass), admin = ed._hass && ed._hass.user && ed._hass.user.is_admin, o = pick(c), js = JSON.stringify(o), other = lang !== l; ed._hass = h; lang = l; if (host.isConnected) sfShared.hass(h);
      const moved = js !== JSON.stringify(pick(ed._config)) && js !== sent; if (moved) for (const k of keys) if (o[k]) ed._config[k] = o[k]; else delete ed._config[k];
      host.dir = l === "ar" ? "rtl" : "ltr"; if (!box || moved || other || was !== sfThemeKey(h) || admin !== (h && h.user && h.user.is_admin)) draw();
    },
  };
}
return { card, css, section, shared: sfShared };
})();
