/* ===================================================================== KIT */
// Look of the card: the SF palette (dark, light) as custom properties on :host, so that every colour below is a token (test/lint.js).
const SFCP_CSS = `
  /* The palette is the one of all the SF cards (src/01-look.js); short names are used below. */
  :host { display:block; --sf-cyan:#00e5ff; --sf-amber:#ffb300; --sf-green:#2bff88; --sf-red:#ff4d6a; --sf-pink:#ff4fd8; --sf-text:#cfefff; --sf-dim:#7fa3bd; --sf-strong:#fff; --sf-bg0:#0d2440; --sf-bg1:#06101d; --sf-bg2:#03080f; --sf-on-accent:#03080f;
    --sf-cyan-rgb:0 229 255; --sf-amber-rgb:255 179 0; --sf-green-rgb:43 255 136; --sf-red-rgb:255 77 106; --sf-pink-rgb:255 79 216; }
  :host([theme="light"]) { --sf-cyan:#006f84; --sf-amber:#9a5700; --sf-green:#08783f; --sf-red:#c8173d; --sf-pink:#a80f78; --sf-text:#1c3a4e; --sf-dim:#37536a; --sf-strong:#04141f; --sf-bg0:#fbfdff; --sf-bg1:#eef5fb; --sf-bg2:#e2edf6; --sf-on-accent:#fff;
    --sf-cyan-rgb:0 111 132; --sf-amber-rgb:154 87 0; --sf-green-rgb:8 120 63; --sf-red-rgb:200 23 61; --sf-pink-rgb:168 15 120; }
  :host { --c:var(--sf-cyan); --c-rgb:var(--sf-cyan-rgb); --a:var(--sf-amber); --a-rgb:var(--sf-amber-rgb); --g:var(--sf-green); --r:var(--sf-red); --tx:var(--sf-text); --dim:var(--sf-dim); --st:var(--sf-strong);
    --b0:var(--sf-bg0); --b1:var(--sf-bg1); --b2:var(--sf-bg2); --on:var(--sf-on-accent); }
  .hud { position:relative; overflow:hidden; box-sizing:border-box; border-radius:14px; padding:16px 18px 18px; color:var(--tx);
    background:radial-gradient(ellipse at 50% -20%, var(--b0) 0%, var(--b1) 60%, var(--b2) 100%); border:1px solid rgb(var(--c-rgb) / .22);
    font-family:'B612 Mono', ui-monospace, monospace; font-size:13px; box-shadow:inset 0 0 40px rgb(var(--c-rgb) / .06), 0 0 22px rgb(var(--c-rgb) / .07); }
  :host([accent="amber"]) { --sf-cyan:var(--sf-amber); --sf-cyan-rgb:var(--sf-amber-rgb); } :host([accent="green"]) { --sf-cyan:var(--sf-green); --sf-cyan-rgb:var(--sf-green-rgb); }
  :host([accent="pink"]) { --sf-cyan:var(--sf-pink); --sf-cyan-rgb:var(--sf-pink-rgb); } :host([accent="red"]) { --sf-cyan:var(--sf-red); --sf-cyan-rgb:var(--sf-red-rgb); }
  :host([look="calm"]) .hud { background:var(--b1); box-shadow:none; } :host([look="calm"]) .c { display:none; } :host([look="calm"]) .head { letter-spacing:.12em; color:var(--tx); text-shadow:none; } :host([look="calm"]) .strip i.hit { box-shadow:none; }
  :host([motion="off"]) * { animation:none !important; transition:none !important; }
  .c { position:absolute; width:14px; height:14px; border:0 solid var(--c); opacity:.8; }
  .tl { top:6px; left:6px; border-width:2px 0 0 2px; } .br { bottom:6px; right:6px; border-width:0 2px 2px 0; }
  .head { display:flex; align-items:center; gap:10px; margin-bottom:14px; font-family:Orbitron, sans-serif; font-weight:700; font-size:12px; letter-spacing:.22em;
    text-transform:uppercase; color:var(--c); text-shadow:0 0 8px rgb(var(--c-rgb) / .6); }
  .head .sub { margin-inline-start:auto; font-family:'B612 Mono', monospace; font-weight:400; letter-spacing:.06em; font-size:12px; color:var(--dim); text-shadow:none; text-transform:none; text-align:end; }
  .msg { color:var(--dim); line-height:1.6; }
  .err { color:var(--r); }
  .p { border:1px solid rgb(var(--c-rgb) / .2); border-radius:10px; padding:12px; margin-bottom:10px; background:rgb(var(--c-rgb) / .03); }
  .p.trial { border-color:rgb(var(--a-rgb) / .55); }
  .p.done { border-color:color-mix(in srgb, var(--g) 50%, transparent); }
  .ti { display:flex; gap:10px; align-items:flex-start; color:var(--st); font-size:13.5px; line-height:1.45; }
  .ti ha-icon { flex:none; color:var(--c); --mdc-icon-size:20px; margin-top:1px; }
  .ev { margin:6px 0 0; margin-inline-start:30px; color:var(--dim); font-size:12px; line-height:1.5; }
  .strip { display:flex; flex-wrap:wrap; gap:3px; margin:8px 0 0; margin-inline-start:30px; }
  .strip i { width:9px; height:14px; border-radius:2px; background:rgb(var(--c-rgb) / .14); }
  .strip i.hit { background:var(--c); box-shadow:0 0 5px rgb(var(--c-rgb) / .6); } .strip i.na { background:transparent; border:1px dashed rgb(var(--c-rgb) / .2); box-sizing:border-box; }
  .cf { display:flex; align-items:center; gap:8px; margin:8px 0 0; margin-inline-start:30px; font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--dim); }
  .cf .tr { flex:1; max-width:160px; height:5px; border-radius:3px; background:rgb(var(--c-rgb) / .12); overflow:hidden; } .cf .tr b { display:block; height:100%; background:var(--c); }
  .badge { margin:8px 0 0; margin-inline-start:30px; font-size:12px; color:var(--a); } .done .badge { color:var(--g); }
  .badge.warn { color:var(--a); font-weight:600; } .foot .diag { margin:0; flex-basis:100%; } .foot .diag div { margin-top:4px; line-height:1.6; }
  .acts { display:flex; flex-wrap:wrap; gap:8px; margin:10px 0 0; margin-inline-start:30px; }
  button { font:inherit; font-size:12px; min-height:44px; min-width:44px; padding:6px 12px; border-radius:8px; border:1px solid rgb(var(--c-rgb) / .3); background:rgb(var(--c-rgb) / .06); color:var(--tx); cursor:pointer; }
  button:hover { border-color:var(--c); } button:focus-visible { outline:2px solid var(--c); outline-offset:2px; }
  button.pri { background:var(--c); color:var(--on); border-color:var(--c); }
  button.armed { background:var(--a); border-color:var(--a); color:var(--on); }
  button[disabled] { opacity:.5; cursor:default; }
  details { margin:8px 0 0; margin-inline-start:30px; } summary { cursor:pointer; color:var(--dim); font-size:12px; padding:15px 0; }   /* 44 px tall tap target */
  :host([dir="rtl"]) .hud { direction:rtl; } pre { direction:ltr; margin:6px 0 0; padding:10px; border-radius:8px; background:rgb(0 0 0 / .25); color:var(--tx); font-size:12px; overflow:auto; max-height:260px; white-space:pre; }
  :host([theme="light"]) pre { background:rgb(var(--c-rgb) / .06); }
  .foot .two { display:flex; flex-wrap:wrap; gap:8px; }
  .foot { display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between; margin-top:6px; color:var(--dim); font-size:12px; }
  @media (prefers-reduced-motion: reduce) { * { transition:none !important; animation:none !important; } }
`;
