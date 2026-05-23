/* ============================================================
   FlightDeck — one infinite canvas for your Claude Code world (open source).
   Tabs (VS Code-style) · typed agent/session connectors ·
   nested canvases (maps inside maps) · a sidebar feed of
   singularized widgets · collapsible sidebar · real local data.
   ============================================================ */
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = new URLSearchParams(location.search).get("key") || localStorage.getItem("fd_key") || "";
if (new URLSearchParams(location.search).get("key")) localStorage.setItem("fd_key", KEY);
const API = (p, o) => fetch("/api" + p + (KEY ? (p.includes("?") ? "&" : "?") + "key=" + encodeURIComponent(KEY) : ""), o).then((r) => r.json());
const esc = (t) => (t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ago = (ms) => { const d = (Date.now() - ms) / 1000; if (d < 60) return "now"; if (d < 3600) return Math.round(d / 60) + "m"; if (d < 86400) return Math.round(d / 3600) + "h"; return Math.round(d / 86400) + "d"; };
const fdate = (s) => { if (!s) return ""; const d = new Date(s); return isNaN(d) ? "" : ago(d.getTime()); };
const hhmm = (ms) => { const d = new Date(ms); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
const CE = (id) => { try { return CSS.escape(id); } catch (_) { return id; } };

const ICON = {
  overview: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  sessions: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5h16v11H4z"/><path d="M2 20h20"/><path d="M7 9l2 2-2 2M11 13h4"/></svg>`,
  agents: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="3.4"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="12" cy="8" r="0.6" fill="currentColor"/></svg>`,
  constellation: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="5" cy="6" r="1.6"/><circle cx="18" cy="5" r="1.6"/><circle cx="12" cy="12" r="2"/><circle cx="6" cy="18" r="1.6"/><circle cx="19" cy="17" r="1.6"/><path d="M6.4 7 10.5 11M13.6 11 17 6M11 13.4 7 17M14 13l4 3"/></svg>`,
  repos: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="8" r="2.4"/><path d="M6 8.4v7.2M18 10.4c0 4-4 3.6-6 5.6"/></svg>`,
  branches: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="8" r="2.4"/><path d="M6 8.4v7.2M18 10.4c0 4-4 3.6-6 5.6"/></svg>`,
  memory: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3a4 4 0 0 0-4 4 3.5 3.5 0 0 0-1 6.8A3.5 3.5 0 0 0 12 19a3.5 3.5 0 0 0 5-5.2A3.5 3.5 0 0 0 16 7a4 4 0 0 0-4-4Z"/><path d="M12 7v12"/></svg>`,
  skills: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="9" y="9" width="6" height="6" rx="1.5"/><path d="M9 4a2 2 0 1 0 0 4M15 4a2 2 0 1 1 0 4M9 20a2 2 0 1 1 0-4M15 20a2 2 0 1 0 0-4"/></svg>`,
  routines: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M17 2l3 3-3 3"/><path d="M3 11V9a4 4 0 0 1 4-4h13"/><path d="M7 22l-3-3 3-3"/><path d="M21 13v2a4 4 0 0 1-4 4H4"/></svg>`,
  projects: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
  brain: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3 2 8l10 5 10-5-10-5Z"/><path d="m2 12 10 5 10-5"/></svg>`,
  feed: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1.5" fill="currentColor"/></svg>`,
  today: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M12 13v4"/></svg>`,
  inbox: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 13h4l2 3h4l2-3h4"/><path d="M5 5h14l2 8v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5z"/></svg>`,
  approvals: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3 5 6v5c0 4 3 7 7 8 4-1 7-4 7-8V6z"/><path d="m9 12 2 2 4-4"/></svg>`,
  connections: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 2v6M15 2v6"/><path d="M7 8h10v3a5 5 0 0 1-10 0z"/><path d="M12 16v6"/></svg>`,
  machine: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>`,
  cost: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 19V5M9 19v-7M14 19v-10M19 19V8"/></svg>`,
  note: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14 3v5h5"/><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>`,
  detail: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="11" cy="11" r="7"/><path d="m21 21-4-4"/></svg>`,
  open: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M9 7h8v8"/></svg>`,
  term: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 7 4 4-4 4M12 15h7"/></svg>`,
  reveal: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
  play: `<svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>`,
  expand: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 3H3v6M21 9V3h-6M15 21h6v-6M3 15v6h6"/></svg>`,
  side: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>`,
  files: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
  search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m21 21-4-4"/></svg>`,
  diff: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3v18M6 8H3v8M21 8h-3v8M6 12h12"/></svg>`,
  active: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  todos: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>`,
  resume: `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>`,
  folder: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
  doc: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 3v5h5"/><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>`,
  up: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 19V5M5 12l7-7 7 7"/></svg>`,
  fleet: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="6" height="18" rx="1.5"/><rect x="11" y="3" width="6" height="12" rx="1.5"/><rect x="19" y="3" width="2" height="8" rx="1"/></svg>`,
  council: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M15 19a4 4 0 0 1 6 0"/></svg>`,
  heatmap: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="4" height="4" rx="1" opacity=".4"/><rect x="9" y="3" width="4" height="4" rx="1" opacity=".7"/><rect x="15" y="3" width="4" height="4" rx="1"/><rect x="3" y="9" width="4" height="4" rx="1" opacity=".7"/><rect x="9" y="9" width="4" height="4" rx="1"/><rect x="15" y="9" width="4" height="4" rx="1" opacity=".4"/><rect x="3" y="15" width="4" height="4" rx="1"/><rect x="9" y="15" width="4" height="4" rx="1" opacity=".4"/><rect x="15" y="15" width="4" height="4" rx="1" opacity=".7"/></svg>`,
  stats: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 19V5M4 19h16M8 16v-5M12 16V8M16 16v-3M20 16v-7"/></svg>`,
  settings: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>`,
  tunnels: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`,
  prs: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="6" cy="6" r="2.4"/><circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M6 8.4v7.2M18 15.6V11a3 3 0 0 0-3-3H9"/><path d="m12 5 3 3-3 3" stroke-width="1.4"/></svg>`,
  worktrees: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3v8M12 11l-5 4v6M12 11l5 4v6"/><circle cx="12" cy="3" r="1.6"/><circle cx="7" cy="21" r="1.6"/><circle cx="17" cy="21" r="1.6"/></svg>`,
  scheduled: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>`,
  memgraph: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="8" r="2.2"/><circle cx="9" cy="18" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M7.6 7.4 16 8M8 16l8-6M11 18h5"/></svg>`,
  rtk: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>`,
  web: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/></svg>`,
};
const COLOR = { overview: "var(--violet)", sessions: "var(--cyan)", agents: "var(--violet)", constellation: "var(--cyan)", repos: "var(--blue)", branches: "var(--blue)", memory: "var(--green)", skills: "var(--violet)", routines: "var(--amber)", projects: "var(--blue)", brain: "var(--violet)", feed: "var(--cyan)", today: "var(--cyan)", inbox: "var(--amber)", approvals: "var(--green)", connections: "var(--violet)", machine: "var(--blue)", cost: "var(--amber)", note: "var(--amber)", detail: "var(--cyan)", files: "var(--blue)", search: "var(--violet)", diff: "var(--amber)", active: "var(--cyan)", todos: "var(--green)", fleet: "var(--cyan)", council: "var(--violet)", heatmap: "var(--green)", stats: "var(--violet)", settings: "var(--blue)", tunnels: "var(--cyan)", prs: "var(--green)", worktrees: "var(--blue)", scheduled: "var(--amber)", memgraph: "var(--green)", rtk: "var(--amber)", web: "var(--cyan)" };

const EDGE_TYPES = {
  handoff: { label: "handoff", color: "#2fd6ee", dash: false },
  lineage: { label: "forked", color: "#8b76ff", dash: true },
  inspires: { label: "inspires", color: "#ffb53d", dash: false },
  depends: { label: "depends", color: "#ff6b81", dash: true },
  memory: { label: "remembers", color: "#3ddc97", dash: false },
  link: { label: "link", color: "#5b8cff", dash: false },
};
const EDGE_KEYS = Object.keys(EDGE_TYPES);

// ---------- state ----------
let L = { root: "root", contexts: {}, tabs: [{ stack: ["root"] }], atab: 0, ui: { sidebar: true, theme: "light" } };
let DATA = {};
let PTR = null, SAVE_T = null, UID = 0, SRCH_T = null;
const codeDir = () => ((DATA.repos && DATA.repos[0] && DATA.repos[0].path) || "").replace(/\/[^/]+$/, "");
const detailCache = {};
const tab = () => L.tabs[L.atab] || L.tabs[0];
const cur = () => L.contexts[tab().stack[tab().stack.length - 1]] || L.contexts.root;

// ---------- boot ----------
boot();
async function boot() {
  // Each fetch is independent + null-safe: one failing endpoint never blanks the app.
  const get = (p) => API(p).catch(() => null);
  const [layout, ov, sessions, repos, memory, skills, routines, projects, feedNotes, connections, machine, branches, todos, agents, settings, tunnels, scheduled, heatmapD] = await Promise.all([
    get("/layout"), get("/overview"), get("/sessions?limit=120"), get("/repos"),
    get("/memory"), get("/skills"), get("/routines"), get("/projects?limit=80"),
    get("/vault?folder=10-Sessions&limit=40"), get("/connections"), get("/machine"), get("/branches?limit=14"), get("/todos"),
    get("/agents"), get("/settings"), get("/tunnels"), get("/scheduled"), get("/heatmap"),
  ]);
  DATA = { ov: ov || {}, sessions: sessions || [], repos: repos || [], memory: memory || [], skills: skills || [], routines: routines || [], projects: projects || [], feedNotes: feedNotes || [], connections: connections || [], machine: machine || {}, branches: branches || [], todos: todos || [], agents: agents || [], settings: settings || {}, tunnels: tunnels || [], scheduled: scheduled || [], heatmap: heatmapD || {} };
  try { initRoamers(); } catch (_) { ROAMERS = []; }
  try {
    if (layout && layout.contexts && layout.contexts.root) {
      L = layout;
      if (!L.tabs || !L.tabs.length) L.tabs = [{ stack: ["root"] }];
      if (L.atab == null || L.atab >= L.tabs.length) L.atab = 0;
      if (!L.ui) L.ui = { sidebar: true, theme: "light" };
      if (!L.ui.theme) L.ui.theme = "light";
      if (!cur()) throw new Error("bad active context");
    } else seedRoot();
  } catch (e) { console.warn("layout reset:", e); seedRoot(); }
  try { renderShell(); renderSidebar(); renderTabs(); renderCanvas(); wire(); }
  catch (e) {
    console.error("render failed, reseeding:", e);
    try { seedRoot(); renderShell(); renderSidebar(); renderTabs(); renderCanvas(); wire(); }
    catch (e2) { document.getElementById("stage").innerHTML = `<div style="padding:40px;color:#aab0bf;font:14px system-ui">FlightDeck hit an error: ${(e2 && e2.message) || e2}<br><br><button onclick="API('/layout',{method:'POST',body:JSON.stringify({contexts:{},root:'root'})}).then(()=>location.reload())" style="padding:8px 14px;border-radius:8px;background:#8b76ff;border:none;color:#0a0a12;cursor:pointer">Reset layout & reload</button></div>`; }
  }
}
function seedRoot() {
  L = { root: "root", contexts: { root: ctx("root", "Home", "root") }, tabs: [{ stack: ["root"] }], atab: 0, ui: { sidebar: true, theme: (L.ui && L.ui.theme) || "light" } };
  const c = L.contexts.root;
  const add = (type, x, y, w, h, extra) => { const n = mkWidget(type, x, y, w, h, extra); c.nodes[n.id] = n; };
  add("overview", 40, 30, 320, 168);
  add("stats", 40, 220, 330, 200);
  add("fleet", 400, 30, 760, 390);
  add("constellation", 1190, 30, 360, 390);
  add("today", 40, 445, 330, 320);
  add("active", 400, 445, 360, 320);
  add("heatmap", 790, 445, 360, 200);
  add("council", 1190, 445, 360, 230);
  add("memgraph", 1580, 30, 360, 340);
  add("routines", 1580, 340, 350, 230);
  add("machine", 1580, 595, 350, 200);
  add("files", 790, 665, 360, 280);
  add("inbox", 1190, 695, 360, 250);
  add("connections", 40, 790, 330, 220);
  add("note", 400, 790, 360, 150, { text: "Welcome to FlightDeck — your Claude Code world on one live canvas. Drag any of the components on the left onto the canvas. Double-click a session/repo to open it as a TAB. Drag a node's ◦ onto another to wire a typed connector. ⌘K for the command palette. + (tab bar) starts a new Claude session." });
}
function ctx(id, title, kind, ref) { return { id, title, kind, ref, nodes: {}, edges: [], pan: { x: 40, y: 30 }, zoom: 1 }; }
function mkWidget(type, x, y, w, h, extra) { return Object.assign({ id: "n" + (++UID) + "_" + Date.now().toString(36) + Math.floor(Math.random() * 99), type, x, y, w: w || 320, h: h || 300, title: "", color: COLOR[type] }, extra || {}); }

// ---------- shell ----------
function applyTheme() { document.body.classList.toggle("dark", (L.ui && L.ui.theme) === "dark"); }
function renderShell() {
  const o = DATA.ov;
  applyTheme();
  document.getElementById("app").classList.toggle("side-collapsed", !L.ui.sidebar);
  $("#topbar").innerHTML = `
    <button class="tbtn sq" id="btn-side" title="Toggle sidebar">${ICON.side}</button>
    <div class="brand"><div class="mark">⎈</div>FlightDeck</div>
    <div class="crumbs" id="crumbs"></div>
    <div class="topbar-spacer"></div>
    <div class="ov-stats">
      <span><b>${o.sessions || 0}</b> sessions</span><span><b>${o.projects || 0}</b> projects</span>
      <span><b>${o.notes ? (o.notes / 1000).toFixed(1) + "k" : 0}</b> notes</span><span><b>${o.repos || 0}</b> repos</span>
    </div>
    <button class="tbtn sq" id="btn-theme" title="Toggle light/dark">${L.ui.theme === "dark" ? "☀" : "☾"}</button>
    <button class="tbtn" id="btn-fit" title="Fit (F)">⛶ Fit</button>
    <button class="tbtn" id="btn-refresh" title="Reload data">↻</button>
    <button class="tbtn primary" id="btn-reset" title="Reset this canvas">Reset</button>`;
  renderCrumbs();
}
function renderCrumbs() {
  const st = tab().stack;
  $("#crumbs").innerHTML = st.map((id, i) => {
    const c = L.contexts[id];
    return `${i ? '<span class="crumb-sep">›</span>' : ""}<span class="crumb ${i === st.length - 1 ? "on" : ""}" data-crumb="${i}">${esc(c ? c.title : id)}</span>`;
  }).join("");
}
const CTX_ICON = { root: "overview", session: "sessions", repo: "repos", project: "projects", sub: "detail" };
function renderTabs() {
  $("#tabs").innerHTML = L.tabs.map((t, i) => {
    const c = L.contexts[t.stack[t.stack.length - 1]] || L.contexts[t.stack[0]] || L.contexts.root;
    const ic = ICON[CTX_ICON[c ? c.kind : "root"]] || ICON.detail;
    return `<div class="tab ${i === L.atab ? "on" : ""}" data-tab="${i}" style="--c:${i === 0 ? "var(--violet)" : "var(--cyan)"}"><span class="ti">${ic}</span><span class="tt">${esc(c ? c.title : "—")}</span>${i === 0 ? "" : `<span class="tx" data-tabclose="${i}">✕</span>`}</div>`;
  }).join("") + `<div class="tab-new" id="tab-new" title="New canvas tab">+</div>`;
}

// ---------- sidebar ----------
const PALETTE = [
  { sec: "Fleet" }, ["fleet", "Fleet board", "kanban"], ["sessions", "Sessions", "Claude Code"], ["active", "Live", "active now"], ["constellation", "Constellation", "graph"], ["agents", "Models", "by model"], ["council", "Council", "agent defs"],
  { sec: "Flow" }, ["today", "Today", "timeline"], ["inbox", "Inbox", "open work"], ["approvals", "Approvals", "your gate"], ["heatmap", "Heatmap", "activity"], ["stats", "Stats", "streak·peak"],
  { sec: "Code" }, ["files", "Files", "explorer"], ["repos", "Repos", "~/Code"], ["branches", "Branches", "git"], ["worktrees", "Worktrees", "git wt"], ["diff", "Changes", "git diff"], ["prs", "Reviews", "PRs"], ["search", "Search", "everything"], ["todos", "Todos", "tasks"], ["projects", "Projects", "vault"],
  { sec: "Knowledge" }, ["memgraph", "Brain graph", "live memory net"], ["memory", "Memory", "what I know"], ["skills", "Skills", "library"], ["brain", "Brain", "PARA"], ["feed", "Feed", "recent"],
  { sec: "System" }, ["connections", "Connectors", "MCP"], ["machine", "Machine", "this Mac"], ["routines", "Routines", "launchd"], ["scheduled", "Scheduled", "cloud"], ["tunnels", "Tunnels", "cloudflared"], ["settings", "Manage", "settings"], ["cost", "Usage", "proxy"], ["rtk", "RTK", "savings"], ["web", "Embed", "any dashboard"], ["overview", "Overview", "counts"], ["note", "Note", "sticky"],
];
function renderSidebar() {
  $("#sidebar").innerHTML = `
    <div class="side-sec">Components <span class="muted" style="text-transform:none">drag or click</span></div>
    <div class="palette">${PALETTE.map((p) => p.sec ? `<div class="pal-sec">${p.sec}</div>` : `<div class="pal" draggable="true" data-pal="${p[0]}" style="--c:${COLOR[p[0]] || "var(--violet)"}"><span class="pi">${ICON[p[0]] || ICON.note}</span><span class="pn">${p[1]}</span><span class="pd">${p[2]}</span></div>`).join("")}</div>
    <div class="side-sec">Feed <span class="muted" style="text-transform:none">drag to pin</span></div>
    <div class="feed" id="feed">${buildFeed().map(feedRow).join("")}</div>`;
}
function buildFeed() {
  const s = (DATA.sessions || []).slice(0, 22).map((x) => ({ kind: "session", t: x.title, m: x.project + " · " + (x.model || "") + " · " + fdate(x.end), ts: x.mtime, ref: x.id, title: x.title, color: "var(--cyan)" }));
  const n = (DATA.feedNotes || []).slice(0, 14).map((x) => ({ kind: "note", t: x.name.replace(/^\d{4}-\d{2}-\d{2}-/, ""), m: "vault · " + ago(x.mtime), ts: x.mtime, ref: x.path, title: x.name, color: "var(--green)" }));
  return [...s, ...n].sort((a, b) => b.ts - a.ts).slice(0, 30);
}
function feedRow(f) {
  return `<div class="feed-item" draggable="true" data-feed-kind="${f.kind}" data-ref="${esc(f.ref)}" data-title="${esc(f.title)}"><span class="fi-dot" style="background:${f.color}"></span><div style="min-width:0"><div class="fi-t">${esc(f.t)}</div><div class="fi-m">${esc(f.m)}</div></div></div>`;
}

// ---------- canvas ----------
function renderCanvas() {
  $("#stage").innerHTML = `
    <div id="world">
      <svg id="edgesvg" width="6000" height="4000"><defs id="edgedefs"></defs><g id="edges"></g></svg>
      <div id="nodes"></div>
      <svg id="topsvg" width="6000" height="4000"><path id="tmplink" class="edge-temp" d=""></path></svg>
    </div>
    <div class="zoomctl"><button data-zoom="in">+</button><button data-zoom="out">−</button><button data-zoom="fit" title="fit">⛶</button></div>
    <div class="edge-legend">${EDGE_KEYS.map((k) => `<span><i style="background:${EDGE_TYPES[k].color}"></i>${EDGE_TYPES[k].label}</span>`).join("")}</div>
    <div id="minimap"><div id="mini-vp"></div></div>
    <div class="canvas-hint">drag canvas · scroll zoom · drag ◦ to connect · click a link to cycle type, shift-click to cut · double-click a card to open a tab</div>`;
  $("#edgedefs").innerHTML = EDGE_KEYS.map((k) => `<marker id="ar-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${EDGE_TYPES[k].color}"/></marker>`).join("");
  renderNodes(); redrawEdges(); applyTransform(); refreshMini(); renderRoamers();
}

// ---------- live agentic layer (roamers = real automation, drifting) ----------
let ROAMERS = [], ROAM_TIMER = null, REFRESH_TIMER = null;
const RGLYPH = { "auto-capture": "✦", "vault-sync": "❖", "brain-sync": "❂", "prune-sessions": "✧" };
const RCOLORS = ["#2fd6ee", "#3ddc97", "#8b76ff", "#ffb53d", "#ff6b81"];
function initRoamers() {
  const auto = (DATA.routines || []).filter((r) => r.kind === "automation" && r.on).slice(0, 5);
  const src = auto.length ? auto : (DATA.routines || []).slice(0, 4);
  ROAMERS = src.map((r, i) => { const short = r.label.replace(/^[a-z0-9_-]+\.[a-z0-9_-]+\./, ""); return { id: r.label, name: short, color: RCOLORS[i % RCOLORS.length], glyph: RGLYPH[short] || "✦", x: 200 + i * 120, y: 200, tx: 0, ty: 0, target: null }; });
}
function renderRoamers() {
  const layer = $("#topsvg"); if (!layer) return;
  let g = $("#aroamers"); if (g) g.remove();
  g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.id = "aroamers";
  g.innerHTML = ROAMERS.map((r) => `<g class="roamer" id="roam-${CSS.escape(r.id)}" transform="translate(${r.x} ${r.y})"><circle class="roamer-halo" r="20" fill="${r.color}"/><circle r="12" fill="${r.color}" fill-opacity="0.18" stroke="${r.color}" stroke-width="1.4"/><text text-anchor="middle" dy="0.34em" font-size="12" fill="${r.color}">${r.glyph}</text><text class="roamer-name" text-anchor="middle" y="26" font-size="8.5" fill="${r.color}">${esc(r.name)}</text><title>${esc(r.name)} — live automation</title></g>`).join("");
  layer.appendChild(g);
}
function roamerTick() {
  if (S_HIDDEN()) return;
  const nodes = Object.values(cur().nodes); if (!nodes.length || !ROAMERS.length) return;
  ROAMERS.forEach((r) => {
    if (!r.target || !cur().nodes[r.target]) { const n = nodes[Math.floor(Math.random() * nodes.length)]; r.target = n.id; r.tx = n.x + n.w / 2; r.ty = n.y + n.h / 2; }
    else { const n = cur().nodes[r.target]; r.tx = n.x + n.w / 2; r.ty = n.y + n.h / 2; }
    const dx = r.tx - r.x, dy = r.ty - r.y, dist = Math.hypot(dx, dy) || 1;
    if (dist > 30) { r.x += (dx / dist) * 3.2; r.y += (dy / dist) * 3.2; } else { r.target = null; }
    const el = document.getElementById("roam-" + (window.CSS ? CSS.escape(r.id) : r.id)); if (el) el.setAttribute("transform", `translate(${r.x.toFixed(1)} ${r.y.toFixed(1)})`);
  });
}
function S_HIDDEN() { return document.hidden; }
let HEALTH_TIMER = null, HEALTH_DOWN = false;
function setHealth(down) {
  if (down === HEALTH_DOWN) return; HEALTH_DOWN = down;
  let b = $("#netbanner"); if (!b) { b = document.createElement("div"); b.id = "netbanner"; document.body.appendChild(b); }
  b.className = down ? "show" : "";
  b.innerHTML = down ? `<span class="nd"></span> FlightDeck server unreachable — reconnecting… <span class="muted">is the server running?</span>` : "";
}
async function healthPing() {
  if (document.hidden) return;
  try {
    const r = await fetch("/api/ping" + (KEY ? "?key=" + encodeURIComponent(KEY) : ""), { cache: "no-store" });
    const wasDown = HEALTH_DOWN; setHealth(!r.ok);
    if (r.ok && wasDown) boot(); // came back from down → reload fresh data
  } catch (_) { setHealth(true); }
}
async function liveRefresh() {
  if (document.hidden) return;
  try {
    const [active, machine, branches] = await Promise.all([API("/sessions?limit=120"), API("/machine"), API("/branches?limit=14")]);
    if (active) DATA.sessions = active; if (machine) DATA.machine = machine; if (branches) DATA.branches = branches;
    // re-render only live-ish widgets in current canvas
    Object.values(cur().nodes).forEach((n) => { if (["active", "fleet", "machine", "today", "inbox", "constellation", "stats", "agents", "sessions"].includes(n.type)) renderNodeBody(n.id); });
  } catch (_) {}
}
function renderNodes() { $("#nodes").innerHTML = Object.values(cur().nodes).map(nodeHTML).join(""); }
function renderNodeBody(id) { const b = $(`.nbody[data-id="${CE(id)}"]`); const n = cur().nodes[id]; if (b && n) b.innerHTML = renderWidget(n); }
function nodeHTML(n) {
  return `<div class="node ${n.type === "note" ? "node-note" : ""}" id="${n.id}" data-id="${n.id}" style="left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${n.h}px;--c:${n.color || "var(--violet)"}">
    <div class="nhead"><span class="nicon">${ICON[n.type] || ICON.detail}</span>
      <div class="ntitle" contenteditable="true" spellcheck="false" data-id="${n.id}">${esc(n.title || widgetTitle(n))}</div>
      <div class="ntools">${n.openable !== false && n.type !== "note" ? `<button data-act="node-open" data-id="${n.id}" title="open as map">${ICON.expand}</button>` : ""}<button data-act="node-del" data-id="${n.id}" title="remove">✕</button></div>
    </div>
    <div class="nbody" data-id="${n.id}">${renderWidget(n)}</div>
    <span class="nport" data-port="${n.id}" title="drag to connect">◦</span>
    <span class="nresize" data-resize="${n.id}"></span>
  </div>`;
}
function widgetTitle(n) {
  const m = { overview: "Overview", sessions: "Sessions", agents: "Models", constellation: "Constellation", repos: "Repos", branches: "Branches", memory: "Memory", skills: "Skills", routines: "Routines", projects: "Projects", brain: "The Brain", feed: "Feed", today: "Today", inbox: "Inbox", approvals: "Approvals", connections: "Connectors", machine: "This machine", cost: "Usage", note: "Note", fleet: "Fleet board", active: "Live", council: "Council", heatmap: "Heatmap", stats: "Stats", settings: "Manage", tunnels: "Tunnels", prs: "Reviews", worktrees: "Worktrees", scheduled: "Scheduled", memgraph: "Brain graph", rtk: "RTK savings", files: "Files", search: "Search", diff: "Changes", todos: "Todos", web: "Embed" };
  if (n.type === "detail") return n.dtitle || "Detail";
  if (n.type === "entity") return n.etitle || "Item";
  return m[n.type] || n.type;
}

// ---------- widget renderers ----------
function renderWidget(n) {
  switch (n.type) {
    case "overview": return wOverview();
    case "sessions": return wRows((DATA.sessions || []).slice(0, 60).map(sessionRow));
    case "active": return wActive();
    case "fleet": return wFleet();
    case "council": return wRows((DATA.agents || []).map(councilRow));
    case "heatmap": return wHeatmap();
    case "stats": return wStats();
    case "settings": return wSettings();
    case "tunnels": return wRows((DATA.tunnels || []).map(tunnelRow));
    case "scheduled": return wRows((DATA.scheduled || []).map(scheduledRow));
    case "prs": return wRows((DATA.branches || []).map(prRepoRow));
    case "worktrees": return wRows((DATA.branches || []).map(wtRepoRow));
    case "memgraph": return wMemgraph(n);
    case "rtk": return wRtk(n);
    case "web": return wWeb(n);
    case "files": return wFiles(n);
    case "search": return wSearch(n);
    case "diff": return wDiff();
    case "todos": return wRows((DATA.todos || []).map(todoRow));
    case "agents": return wAgents();
    case "constellation": return wConstellation(n);
    case "repos": return wRows((DATA.repos || []).slice(0, 60).map(repoRow));
    case "branches": return wRows((DATA.branches || []).map(branchRow));
    case "memory": return wRows((DATA.memory || []).map(memoryRow));
    case "skills": return wRows((DATA.skills || []).map(skillRow));
    case "routines": return wRows((DATA.routines || []).map(routineRow));
    case "projects": return wRows((DATA.projects || []).map(projectRow));
    case "brain": return wBrain();
    case "feed": return wRows(buildFeed().map(feedNodeRow));
    case "today": return wToday();
    case "inbox": return wInbox();
    case "approvals": return wApprovals();
    case "connections": return wRows((DATA.connections || []).map(connRow));
    case "machine": return wMachine();
    case "cost": return wCost();
    case "note": return `<div class="notebody" contenteditable="true" spellcheck="false" data-note="${n.id}">${esc(n.text || "")}</div>`;
    case "detail": return wDetail(n);
    case "entity": return wEntity(n);
    default: return `<div class="empty">unknown widget</div>`;
  }
}
function wRows(rows) { return rows.length ? rows.join("") : `<div class="empty">nothing here yet</div>`; }
function actBtn(type, p, title, icon) { return `<button data-act="action" data-atype="${type}" data-path="${esc(p)}" title="${title}">${icon}</button>`; }
const modelColor = (m) => /opus/i.test(m) ? "var(--violet)" : /sonnet/i.test(m) ? "var(--cyan)" : /haiku/i.test(m) ? "var(--green)" : "var(--blue)";

function sessionRow(s) {
  return `<div class="row" data-open-entity="session" data-ref="${esc(s.id)}" data-title="${esc(s.title)}">
    <span class="rdot" style="background:${modelColor(s.model)}"></span>
    <div class="rmain"><div class="rt">${esc(s.title)}</div><div class="rm"><span>${esc(s.project || "—")}</span><span class="tag">${esc(s.model || "?")}</span><span>${s.count} msg</span><span>${fdate(s.end)}</span></div></div>
    <div class="ract">${s.cwd ? actBtn("terminal", s.cwd, "open terminal", ICON.term) : ""}${actBtn("finder", s.file, "reveal", ICON.reveal)}</div></div>`;
}
function repoRow(r) {
  return `<div class="row" data-open-entity="repo" data-ref="${esc(r.name)}" data-title="${esc(r.name)}">
    <span class="rdot" style="background:var(--blue)"></span>
    <div class="rmain"><div class="rt">${esc(r.name)}</div><div class="rm"><span>${ago(r.mtime)}</span></div></div>
    <div class="ract">${actBtn("vscode", r.path, "VS Code", ICON.open)}${actBtn("terminal", r.path, "terminal", ICON.term)}${actBtn("finder", r.path, "reveal", ICON.reveal)}</div></div>`;
}
function branchRow(b) {
  return `<div class="row" data-open-entity="repo" data-ref="${esc(b.name)}" data-title="${esc(b.name)}">
    <span class="rdot" style="background:${b.dirty ? "var(--amber)" : "var(--green)"}"></span>
    <div class="rmain"><div class="rt">${esc(b.name)} <span class="tag" style="color:var(--blue)">${esc(b.branch)}</span></div><div class="rm"><span>${esc((b.last || "").slice(0, 46))}</span>${b.dirty ? `<span class="tag" style="color:var(--amber)">${b.dirty} dirty</span>` : ""}</div></div>
    <div class="ract">${actBtn("vscode", b.path, "VS Code", ICON.open)}${actBtn("terminal", b.path, "terminal", ICON.term)}</div></div>`;
}
function memoryRow(m) {
  return `<div class="row"><span class="rdot" style="background:var(--green)"></span>
    <div class="rmain"><div class="rt">${esc(m.name)}</div><div class="rm"><span class="tag">${esc(m.type || "memory")}</span><span style="white-space:normal" class="muted">${esc((m.description || "").slice(0, 90))}</span></div></div>
    <div class="ract">${actBtn("finder", m.path, "reveal", ICON.reveal)}</div></div>`;
}
function skillRow(s) {
  return `<div class="row"><span class="rdot" style="background:var(--violet)"></span>
    <div class="rmain"><div class="rt">/${esc(s.name)}</div><div class="rm wrap"><span style="white-space:normal" class="muted">${esc((s.description || "").slice(0, 110))}</span></div></div>
    <div class="ract">${actBtn("finder", s.path, "reveal", ICON.reveal)}</div></div>`;
}
function routineRow(r) {
  return `<div class="row"><span class="rdot" style="background:${r.on ? "var(--green)" : "var(--t3)"}"></span>
    <div class="rmain"><div class="rt">${esc(r.label.replace(/^[a-z0-9_-]+\.[a-z0-9_-]+\./, ""))}</div><div class="rm"><span class="tag ${r.on ? "on" : "off"}">${r.on ? "live" : "off"}</span><span>${esc(r.cadence || "")}</span><span class="tag">${r.kind}</span></div></div>
    <div class="ract"><button data-act="routine" data-label="${esc(r.label)}" title="run now">${ICON.play}</button></div></div>`;
}
function projectRow(p) {
  return `<div class="row" data-open-entity="project" data-ref="${esc(p.name)}" data-title="${esc(p.name)}">
    <span class="rdot" style="background:var(--blue)"></span>
    <div class="rmain"><div class="rt">${esc(p.name)}</div><div class="rm"><span>${ago(p.mtime)}</span>${p.hasIndex ? '<span class="tag">index</span>' : ""}</div></div>
    <div class="ract">${actBtn("finder", p.path, "reveal", ICON.reveal)}</div></div>`;
}
function connRow(c) {
  return `<div class="row"><span class="rdot" style="background:var(--violet)"></span>
    <div class="rmain"><div class="rt">${esc(c.name)}</div><div class="rm"><span class="tag">${esc(c.transport || "mcp")}</span><span>${esc(c.scope)}</span><span class="muted" style="white-space:normal">${esc((c.target || "").slice(0, 40))}</span></div></div></div>`;
}
function feedNodeRow(f) {
  if (f.kind === "session") return `<div class="row" data-open-entity="session" data-ref="${esc(f.ref)}" data-title="${esc(f.title)}"><span class="rdot" style="background:var(--cyan)"></span><div class="rmain"><div class="rt">${esc(f.t)}</div><div class="rm">${esc(f.m)}</div></div></div>`;
  return `<div class="row" data-open-entity="note" data-ref="${esc(f.ref)}" data-title="${esc(f.title)}"><span class="rdot" style="background:var(--green)"></span><div class="rmain"><div class="rt">${esc(f.t)}</div><div class="rm">${esc(f.m)}</div></div><div class="ract">${actBtn("obsidian", f.ref, "Obsidian", ICON.open)}</div></div>`;
}
function wOverview() {
  const o = DATA.ov;
  const cells = [["Claude sessions", o.sessions], ["Vault sessions", (o.vaultSessions || 0).toLocaleString()], ["Projects", o.projects], ["Knowledge notes", (o.notes || 0).toLocaleString()], ["Repos", o.repos], ["Skills", o.skills], ["Memories", o.memories], ["Routines", o.routines]];
  return `<div class="statgrid">${cells.map(([k, v]) => `<div class="statcell"><div class="sv grad-text">${v == null ? "—" : v}</div><div class="sk">${k}</div></div>`).join("")}</div>`;
}
function wBrain() {
  const o = DATA.ov;
  const para = [["10-Sessions", o.vaultSessions || 0], ["20-Projects", o.projects || 0], ["30-Knowledge", o.notes || 0], ["Skills", o.skills || 0], ["Memories", o.memories || 0]];
  const mx = Math.max(...para.map((p) => p[1]), 1);
  return `<div style="padding:11px 12px;display:flex;flex-direction:column;gap:8px">${para.map(([k, v]) => `<div style="display:flex;align-items:center;gap:8px"><span class="mono" style="font-size:10px;width:96px;color:var(--t1)">${k}</span><div style="flex:1;height:6px;background:var(--bg-0);border-radius:99px;overflow:hidden"><i style="display:block;height:100%;width:${Math.max(4, v / mx * 100)}%;background:var(--grad)"></i></div><span class="mono muted" style="font-size:10px;width:52px;text-align:right">${v.toLocaleString()}</span></div>`).join("")}</div>`;
}
function wAgents() {
  const g = {}; (DATA.sessions || []).forEach((s) => { const m = s.model || "?"; (g[m] = g[m] || []).push(s); });
  const groups = Object.entries(g).sort((a, b) => b[1].length - a[1].length);
  if (!groups.length) return `<div class="empty">no agents</div>`;
  return groups.map(([m, list]) => `<div class="agent-grp"><div class="ah"><span class="adot" style="background:${modelColor(m)}"></span><span class="an">${esc(m)}</span><span class="ac">${list.length} sessions</span></div><div class="al">↳ ${esc(list[0].title)}</div></div>`).join("");
}
function wConstellation(n) {
  const ss = (DATA.sessions || []).slice(0, 18);
  if (!ss.length) return `<div class="empty">no sessions</div>`;
  const W = 320, H = 240, cx = W / 2, cy = H / 2;
  const projs = [...new Set(ss.map((s) => s.project || "—"))];
  const pcol = {}; projs.forEach((p, i) => pcol[p] = ["#8b76ff", "#2fd6ee", "#3ddc97", "#ffb53d", "#ff6b81", "#5b8cff"][i % 6]);
  const pos = ss.map((s, i) => { const a = (-90 + i * (360 / ss.length)) * Math.PI / 180; const R = 86 + (i % 3) * 14; return { s, x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R * 0.82 }; });
  let edges = "";
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) if ((pos[i].s.project || "—") === (pos[j].s.project || "—")) edges += `<line x1="${pos[i].x}" y1="${pos[i].y}" x2="${pos[j].x}" y2="${pos[j].y}" stroke="${pcol[pos[i].s.project || "—"]}" stroke-width="0.8" opacity="0.32"/>`;
  const nodes = pos.map((p) => `<g><circle class="cn" cx="${p.x}" cy="${p.y}" r="${Math.max(5, Math.min(13, 4 + p.s.count / 18))}" fill="${pcol[p.s.project || "—"]}" fill-opacity="0.5" stroke="${pcol[p.s.project || "—"]}" stroke-width="1.3" data-open-entity="session" data-ref="${esc(p.s.id)}" data-title="${esc(p.s.title)}"><title>${esc(p.s.title)} · ${esc(p.s.project || "")}</title></circle></g>`).join("");
  return `<svg class="constel" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><circle cx="${cx}" cy="${cy}" r="16" fill="url(#cg)"/><defs><radialGradient id="cg"><stop offset="0" stop-color="#8b76ff"/><stop offset="1" stop-color="#2fd6ee"/></radialGradient></defs>${edges}${nodes}<text x="${cx}" y="${cy + 3}" text-anchor="middle" font-size="8" font-weight="700" fill="#0a0a12">YOU</text></svg>`;
}
function wToday() {
  const start = new Date(); start.setHours(0, 0, 0, 0); const s0 = start.getTime();
  const items = [];
  (DATA.sessions || []).forEach((x) => { const t = new Date(x.end || 0).getTime(); if (t >= s0) items.push({ t, kind: "session", text: x.title, sub: x.project, color: "var(--cyan)", ref: x.id, et: "session", title: x.title }); });
  (DATA.feedNotes || []).forEach((x) => { if (x.mtime >= s0) items.push({ t: x.mtime, kind: "note", text: x.name.replace(/^\d{4}-\d{2}-\d{2}-/, ""), sub: "vault", color: "var(--green)", ref: x.path, et: "note", title: x.name }); });
  items.sort((a, b) => b.t - a.t);
  if (!items.length) return `<div class="empty">nothing today yet</div>`;
  return items.map((i) => `<div class="row" data-open-entity="${i.et}" data-ref="${esc(i.ref)}" data-title="${esc(i.title)}"><span class="mono" style="font-size:10px;color:var(--t3);width:34px;flex:none;margin-top:1px">${hhmm(i.t)}</span><span class="rdot" style="background:${i.color};margin-top:5px"></span><div class="rmain"><div class="rt">${esc(i.text)}</div><div class="rm"><span>${esc(i.sub || "")}</span></div></div></div>`).join("");
}
function wInbox() {
  const dirty = (DATA.branches || []).filter((b) => b.dirty > 0);
  if (!dirty.length) return `<div class="empty">inbox zero — no uncommitted work</div>`;
  return dirty.map((b) => `<div class="row"><span class="rdot" style="background:var(--amber)"></span><div class="rmain"><div class="rt">${esc(b.name)} <span class="tag" style="color:var(--amber)">${b.dirty} uncommitted</span></div><div class="rm"><span>${esc(b.branch)}</span><span>${esc((b.last || "").slice(0, 38))}</span></div></div><div class="ract">${actBtn("vscode", b.path, "open", ICON.open)}${actBtn("terminal", b.path, "terminal", ICON.term)}</div></div>`).join("");
}
function wApprovals() {
  const off = (DATA.routines || []).filter((r) => !r.on);
  const head = `<div class="row" style="background:var(--bg-1)"><div class="rmain"><div class="rm" style="white-space:normal;color:var(--t2)">Your gate. Side-effecting actions never fire alone — confirm here.</div></div></div>`;
  if (!off.length) return head + `<div class="empty">all automations live · nothing waiting</div>`;
  return head + off.map((r) => `<div class="row"><span class="rdot" style="background:var(--amber)"></span><div class="rmain"><div class="rt">${esc(r.label.replace(/^[a-z0-9_-]+\.[a-z0-9_-]+\./, ""))}</div><div class="rm"><span class="tag off">paused</span><span>${esc(r.cadence || "")}</span></div></div><div class="ract"><button data-act="routine" data-label="${esc(r.label)}" title="approve & run">${ICON.play}</button></div></div>`).join("");
}
function wMachine() {
  const m = DATA.machine; if (!m.host) return `<div class="empty">—</div>`;
  const gb = (b) => (b / 1073741824).toFixed(1) + "G";
  const up = (s) => { const h = Math.floor(s / 3600); return h > 48 ? Math.floor(h / 24) + "d" : h + "h"; };
  const bar = (k, pct, val, col) => `<div class="mrow"><span class="mk">${k}</span><div class="mbar"><i style="width:${Math.min(100, pct)}%;background:${col}"></i></div><span class="mv">${val}</span></div>`;
  return `<div class="mstat">
    ${bar("CPU load", m.loadPct, m.load[0], m.loadPct > 80 ? "var(--rose)" : "var(--cyan)")}
    ${bar("Memory", m.memPct, gb(m.totalmem - m.freemem) + "/" + gb(m.totalmem), m.memPct > 85 ? "var(--amber)" : "var(--green)")}
    <div class="mmeta"><span>${esc(m.host)}</span><span>${m.cpus} cores</span><span>${esc(m.arch)}</span><span>up ${up(m.uptime)}</span></div>
    <div class="mmeta"><span class="muted">mesh: MBP + Mac mini over Tailscale · vault synced</span></div>
  </div>`;
}
function wCost() {
  const s = DATA.sessions || [];
  const totMB = (s.reduce((a, x) => a + (x.size || 0), 0) / 1e6).toFixed(0);
  const mix = {}; s.forEach((x) => { const m = x.model || "?"; mix[m] = (mix[m] || 0) + 1; });
  const rows = Object.entries(mix).sort((a, b) => b[1] - a[1]);
  return `<div class="statgrid"><div class="statcell"><div class="sv grad-text">${s.length}</div><div class="sk">recent sessions</div></div><div class="statcell"><div class="sv grad-text">${totMB}MB</div><div class="sk">transcript volume</div></div></div>
    <div style="padding:9px 12px">${rows.map(([m, n]) => `<div class="row" style="padding:5px 0;border:none"><span class="rdot" style="background:${modelColor(m)}"></span><div class="rmain"><div class="rt">${esc(m)}</div></div><span class="mono muted" style="font-size:11px">${n}×</span></div>`).join("")}<div class="muted" style="font-size:9.5px;margin-top:4px">honest proxy: model mix + transcript size, not billed $.</div></div>`;
}
function wFleet() {
  const now = Date.now(), ss = DATA.sessions || [];
  const lanes = [["Live", 3 * 3600e3], ["Today", 24 * 3600e3], ["This week", 7 * 24 * 3600e3], ["Older", Infinity]];
  const buckets = lanes.map(() => []);
  ss.forEach((s) => { const age = now - new Date(s.end || 0).getTime(); for (let i = 0; i < lanes.length; i++) { if (age < lanes[i][1]) { buckets[i].push(s); break; } } });
  return `<div class="kanban">${lanes.map(([name], i) => `<div class="klane"><div class="kh">${name}<span class="kc">${buckets[i].length}</span></div>${buckets[i].slice(0, 14).map((s) => `<div class="kcard" data-open-entity="session" data-ref="${esc(s.id)}" data-title="${esc(s.title)}" style="--c:${modelColor(s.model)}">${i === 0 ? '<span class="rdot live" style="background:' + modelColor(s.model) + '"></span>' : ""}<div class="kt">${esc(trunc(s.title, 40))}</div><div class="km">${esc(s.project || "")} · ${esc(s.model || "")}</div></div>`).join("") || '<div class="kempty">—</div>'}</div>`).join("")}</div>`;
}
const trunc = (t, n) => ((t || "").length > n ? t.slice(0, n - 1) + "…" : (t || ""));
function councilRow(a) {
  return `<div class="row"><span class="rdot" style="background:${modelColor(a.model)}"></span><div class="rmain"><div class="rt">${esc(a.name)}</div><div class="rm wrap">${a.model ? `<span class="tag">${esc(a.model)}</span>` : ""}<span class="tag">${esc(a.scope)}</span><span class="muted" style="white-space:normal">${esc((a.description || "").slice(0, 90))}</span></div></div><div class="ract">${actBtn("finder", a.path, "reveal", ICON.reveal)}</div></div>`;
}
function wHeatmap() {
  const days = DATA.heatmap || {}; const today = new Date(); const cells = [];
  const max = Math.max(1, ...Object.values(days));
  for (let i = 111; i >= 0; i--) { const d = new Date(today); d.setDate(d.getDate() - i); const k = d.toISOString().slice(0, 10); const v = days[k] || 0; cells.push({ v, lvl: v === 0 ? 0 : v < max * .25 ? 1 : v < max * .5 ? 2 : v < max * .75 ? 3 : 4, k }); }
  const cols = []; for (let w = 0; w < 16; w++) cols.push(cells.slice(w * 7, w * 7 + 7));
  const total = Object.values(days).reduce((a, b) => a + b, 0);
  return `<div style="padding:12px"><div class="hm">${cols.map((col) => `<div class="hmcol">${col.map((c) => `<i class="hl${c.lvl}" title="${c.k}: ${c.v}"></i>`).join("")}</div>`).join("")}</div><div class="muted" style="font-size:10px;margin-top:8px">${total} sessions · last 16 weeks</div></div>`;
}
function wStats() {
  const ss = DATA.sessions || []; const now = Date.now();
  const dayset = new Set(ss.map((s) => new Date(s.end || s.mtime).toISOString().slice(0, 10)));
  // streak
  let streak = 0; for (let i = 0; ; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (dayset.has(d.toISOString().slice(0, 10))) streak++; else if (i > 0) break; }
  const hours = {}; ss.forEach((s) => { const h = new Date(s.end || s.mtime).getHours(); hours[h] = (hours[h] || 0) + 1; });
  const peak = Object.entries(hours).sort((a, b) => b[1] - a[1])[0];
  const models = {}; ss.forEach((s) => { models[s.model || "?"] = (models[s.model || "?"] || 0) + 1; });
  const fav = Object.entries(models).sort((a, b) => b[1] - a[1])[0];
  const week = ss.filter((s) => now - new Date(s.end || 0).getTime() < 7 * 24 * 3600e3).length;
  const cells = [["🔥 Streak", streak + "d"], ["📅 Active days", dayset.size], ["⏰ Peak hour", peak ? peak[0] + ":00" : "—"], ["🤖 Favorite", fav ? fav[0] : "—"], ["📈 This week", week], ["💬 Sessions", ss.length]];
  return `<div class="statgrid">${cells.map(([k, v]) => `<div class="statcell"><div class="sv grad-text">${v}</div><div class="sk">${k}</div></div>`).join("")}</div>`;
}
function wSettings() {
  const s = DATA.settings || {};
  const sec = (label, items) => items && items.length ? `<div class="setsec"><div class="seth">${label} <span class="muted">${items.length}</span></div>${items.map((x) => `<span class="tag">${esc(x)}</span>`).join(" ")}</div>` : "";
  return `<div style="padding:11px 12px;display:flex;flex-direction:column;gap:10px">
    ${sec("Hooks", s.hooks)}${sec("Plugins", s.plugins)}${sec("Marketplaces", s.marketplaces)}${sec("Env", s.env)}
    <div class="setsec"><div class="seth">Permissions</div><span class="tag on">${s.permissionsAllow || 0} allow rules</span>${s.effort ? `<span class="tag">effort: ${esc(s.effort)}</span>` : ""}</div>
    <div class="ract" style="opacity:1">${(s.files || []).map((f) => actBtn("vscode", f, "edit " + f.split("/").pop(), ICON.open)).join("")}</div>
    <div class="muted" style="font-size:9.5px">edits open the JSON in VS Code — FlightDeck never writes settings.</div></div>`;
}
function tunnelRow(t) {
  return `<div class="row"><span class="rdot" style="background:var(--cyan)"></span><div class="rmain"><div class="rt">${esc(t.host)}</div><div class="rm"><span class="mono">:${t.port}</span></div></div><div class="ract">${actBtn("open", t.url, "open", ICON.open)}</div></div>`;
}
function scheduledRow(s) {
  return `<div class="row"><span class="rdot" style="background:var(--amber)"></span><div class="rmain"><div class="rt">${esc(s.name)}</div><div class="rm wrap"><span class="muted" style="white-space:normal">${esc((s.description || "").slice(0, 90))}</span></div></div><div class="ract">${actBtn("finder", s.path, "reveal", ICON.reveal)}</div></div>`;
}
function prRepoRow(b) { return `<div class="row" data-open-entity="prs" data-ref="${esc(b.name)}" data-title="${esc(b.name)} PRs"><span class="rdot" style="background:var(--green)"></span><div class="rmain"><div class="rt">${esc(b.name)}</div><div class="rm"><span class="tag" style="color:var(--blue)">${esc(b.branch)}</span><span class="muted">open to view PRs</span></div></div></div>`; }
function wtRepoRow(b) { return `<div class="row" data-open-entity="worktrees" data-ref="${esc(b.name)}" data-title="${esc(b.name)} worktrees"><span class="rdot" style="background:var(--blue)"></span><div class="rmain"><div class="rt">${esc(b.name)}</div><div class="rm"><span class="tag" style="color:var(--blue)">${esc(b.branch)}</span><span class="muted">open to view worktrees</span></div></div></div>`; }
// ---- Brain graph: animated force-directed map of the memory network ----
const BGW = 380, BGH = 300;
const BG_TYPECOLOR = { user: "#8b76ff", feedback: "#2fd6ee", project: "#3ddc97", reference: "#ffb53d" };
const BG_SIM = {}; let BG_RAF = null;
function bgInit(nid) {
  const M = DATA.memory || []; const idx = {}; M.forEach((m, i) => idx[m.id] = i);
  const nodes = M.map((m) => ({ id: m.id, name: m.name, type: (m.type || "").trim() || "reference", path: m.path, links: m.links || [], x: BGW / 2 + (Math.random() * 120 - 60), y: BGH / 2 + (Math.random() * 120 - 60), vx: 0, vy: 0, deg: 0 }));
  const edges = [];
  nodes.forEach((nd, i) => nd.links.forEach((l) => { const j = idx[l]; if (j != null && j !== i) { edges.push([i, j]); nodes[i].deg++; nodes[j].deg++; } }));
  BG_SIM[nid] = { nodes, edges, alpha: 1 };
}
function bgStep(s) {
  const N = s.nodes, E = s.edges, cx = BGW / 2, cy = BGH / 2, k = s.alpha;
  for (let i = 0; i < N.length; i++) { const a = N[i]; for (let j = i + 1; j < N.length; j++) { const b = N[j]; let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy || 0.01; if (d2 < 9000) { const d = Math.sqrt(d2), f = 420 / d2, fx = dx / d * f, fy = dy / d * f; a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy; } } }
  E.forEach(([i, j]) => { const a = N[i], b = N[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 0.01, f = (d - 38) * 0.025, fx = dx / d * f, fy = dy / d * f; a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy; });
  N.forEach((nd) => { nd.vx += (cx - nd.x) * 0.004; nd.vy += (cy - nd.y) * 0.004; nd.vx *= 0.84; nd.vy *= 0.84; nd.x += nd.vx * k; nd.y += nd.vy * k; nd.x = Math.max(8, Math.min(BGW - 8, nd.x)); nd.y = Math.max(8, Math.min(BGH - 8, nd.y)); });
  s.alpha *= 0.99; if (s.alpha < 0.04) s.alpha = 0;
}
function bgLoop() {
  const svgs = $$(".braingraph"); let live = false;
  svgs.forEach((svg) => {
    const nid = svg.dataset.nid, s = BG_SIM[nid]; if (!s) return;
    if (s.alpha > 0) { bgStep(s); live = true;
      const lines = svg.querySelectorAll(".bgl"); s.edges.forEach((e, i) => { const ln = lines[i]; if (ln) { ln.setAttribute("x1", s.nodes[e[0]].x.toFixed(1)); ln.setAttribute("y1", s.nodes[e[0]].y.toFixed(1)); ln.setAttribute("x2", s.nodes[e[1]].x.toFixed(1)); ln.setAttribute("y2", s.nodes[e[1]].y.toFixed(1)); } });
      const circ = svg.querySelectorAll(".bgn"); s.nodes.forEach((nd, i) => { const c = circ[i]; if (c) { c.setAttribute("cx", nd.x.toFixed(1)); c.setAttribute("cy", nd.y.toFixed(1)); } });
    }
  });
  BG_RAF = live ? requestAnimationFrame(bgLoop) : null;
}
function bgKick(nid) { if (BG_SIM[nid]) BG_SIM[nid].alpha = 1; if (!BG_RAF) BG_RAF = requestAnimationFrame(bgLoop); }
function wMemgraph(n) {
  if (!(DATA.memory || []).length) return `<div class="empty">no memory</div>`;
  if (!BG_SIM[n.id]) bgInit(n.id);
  const s = BG_SIM[n.id]; setTimeout(() => bgKick(n.id), 20);
  const edges = s.edges.map(() => `<line class="bgl" x1="0" y1="0" x2="0" y2="0"/>`).join("");
  const nodes = s.nodes.map((nd, i) => `<circle class="bgn" data-bgmem="${esc(nd.path)}" data-bgname="${esc(nd.name)}" cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${3 + Math.min(7, nd.deg)}" fill="${BG_TYPECOLOR[nd.type] || "#aab0bf"}" fill-opacity="0.5" stroke="${BG_TYPECOLOR[nd.type] || "#aab0bf"}" stroke-width="1.1"><title>${esc(nd.name)} · ${nd.deg} links · ${esc(nd.type)}</title></circle>`).join("");
  const legend = Object.entries(BG_TYPECOLOR).map(([k, c]) => `<span><i style="background:${c}"></i>${k}</span>`).join("");
  return `<div class="bgwrap"><svg class="braingraph" data-nid="${n.id}" viewBox="0 0 ${BGW} ${BGH}" preserveAspectRatio="xMidYMid meet"><g class="bg-edges">${edges}</g><g class="bg-nodes">${nodes}</g></svg><div class="bg-legend">${legend}<span class="muted">${s.nodes.length} memories · ${s.edges.length} links · click a node to reveal</span></div></div>`;
}
const rtkCache = {};
function wRtk(n) {
  if (rtkCache.text === undefined) { rtkCache.text = "loading"; API("/rtk").then((d) => { rtkCache.text = d.text || d.error || "no data"; const b = $(`.nbody[data-id="${CE(n.id)}"]`); if (b) b.innerHTML = renderWidget(n); }); return `<div class="wloading">loading rtk…</div>`; }
  if (rtkCache.text === "loading") return `<div class="wloading">loading rtk…</div>`;
  return `<pre class="codeview" style="font-size:10.5px">${esc(rtkCache.text)}</pre>`;
}
function wWeb(n) {
  if (!n.url) return `<div class="webset"><div class="muted" style="font-size:11px;margin-bottom:8px">Embed any local dashboard:</div><input class="web-url" data-nid="${n.id}" placeholder="http://localhost:3777" spellcheck="false"/><div class="webchips">${["http://localhost:3777", "http://localhost:4321", "http://localhost:4040"].map((u) => `<span class="webchip" data-weburl="${u}" data-nid="${n.id}">${esc(u.replace("http://localhost", ":"))}</span>`).join("")}</div></div>`;
  return `<div class="webwrap"><div class="webbar"><span class="mono" style="font-size:9.5px;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(n.url)}</span><button data-webclear="${n.id}" title="change">↻</button>${actBtn("open", n.url, "open", ICON.open)}</div><iframe class="webframe" src="${esc(n.url)}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe></div>`;
}
function wActive() {
  const now = Date.now();
  const live = (DATA.sessions || []).filter((s) => s.end && (now - new Date(s.end).getTime()) < 3 * 3600 * 1000).slice(0, 30);
  if (!live.length) return `<div class="empty">no sessions active in the last 3h</div>`;
  return live.map((s) => `<div class="row" data-open-entity="session" data-ref="${esc(s.id)}" data-title="${esc(s.title)}">
    <span class="rdot live" style="background:${modelColor(s.model)}"></span>
    <div class="rmain"><div class="rt">${esc(s.title)}</div><div class="rm"><span>${esc(s.project || "")}</span><span class="tag">${esc(s.model || "")}</span><span>${fdate(s.end)}</span></div></div>
    <div class="ract"><button data-act="resume" data-path="${esc(s.cwd || "")}" data-id="${esc(s.id)}" title="resume in Claude Code">${ICON.resume}</button>${s.cwd ? actBtn("terminal", s.cwd, "terminal", ICON.term) : ""}</div></div>`).join("");
}
const filesCache = {};
function wFiles(n) {
  const dir = n.fpath || "";
  const key = dir || "__root";
  const d = filesCache[key];
  if (!d) { loadFiles(n, dir); return `<div class="wloading">loading files…</div>`; }
  if (d.error) return `<div class="empty">${esc(d.error)}</div>`;
  const head = `<div class="frow fhead"><button class="fup" data-fdir="${esc(d.parent)}" data-nid="${n.id}" title="up">${ICON.up}</button><span class="fpath mono">${esc(d.dir.replace(/^.*\/Documents\/Code/, "Code"))}</span></div>`;
  const rows = d.items.map((it) => it.dir
    ? `<div class="frow" data-fdir="${esc(it.path)}" data-nid="${n.id}"><span class="ficon" style="color:var(--blue)">${ICON.folder}</span><span class="fname">${esc(it.name)}</span></div>`
    : `<div class="frow" data-fopen="${esc(it.path)}" data-fname="${esc(it.name)}"><span class="ficon muted">${ICON.doc}</span><span class="fname">${esc(it.name)}</span><span class="fsz mono">${it.size > 1024 ? (it.size / 1024).toFixed(0) + "k" : it.size}</span></div>`).join("");
  return `<div class="filebox">${head}${rows || '<div class="empty">empty</div>'}</div>`;
}
async function loadFiles(n, dir) {
  const key = dir || "__root";
  if (filesCache[key] === "loading") return;
  filesCache[key] = "loading";
  filesCache[key] = await API("/files" + (dir ? "?path=" + encodeURIComponent(dir) : "")) || { error: "failed" };
  const body = $(`.nbody[data-id="${CE(n.id)}"]`); if (body) body.innerHTML = renderWidget(n);
}
function wSearch(n) {
  return `<div class="searchbox"><input class="search-input" data-nid="${n.id}" placeholder="search sessions, repos, vault, memory…" value="${esc(n.q || "")}" spellcheck="false"/><div class="search-results" data-nid="${n.id}">${n.q ? '<div class="wloading">type to search</div>' : '<div class="empty">type to search everything</div>'}</div></div>`;
}
function searchResultRow(r) {
  const col = { session: "var(--cyan)", repo: "var(--blue)", project: "var(--blue)", memory: "var(--green)", skill: "var(--violet)", note: "var(--green)" }[r.kind] || "var(--t2)";
  return `<div class="row" data-search-kind="${r.kind}" data-ref="${esc(r.ref)}" data-title="${esc(r.title)}"><span class="rdot" style="background:${col}"></span><div class="rmain"><div class="rt">${esc(r.title)}</div><div class="rm"><span class="tag">${esc(r.kind)}</span><span>${esc(r.sub || "")}</span></div></div></div>`;
}
function wDiff() {
  const dirty = (DATA.branches || []).filter((b) => b.dirty > 0);
  if (!dirty.length) return `<div class="empty">clean — no uncommitted changes</div>`;
  return dirty.map((b) => `<div class="row" data-open-entity="diff" data-ref="${esc(b.name)}" data-title="${esc(b.name)} diff"><span class="rdot" style="background:var(--amber)"></span><div class="rmain"><div class="rt">${esc(b.name)}</div><div class="rm"><span class="tag" style="color:var(--blue)">${esc(b.branch)}</span><span class="tag" style="color:var(--amber)">${b.dirty} changed</span></div></div><div class="ract">${actBtn("vscode", b.path, "VS Code", ICON.open)}</div></div>`).join("");
}
function todoRow(t) {
  return `<div class="row"><span class="rdot" style="background:${t.open ? "var(--amber)" : "var(--green)"}"></span><div class="rmain"><div class="rt">${esc(t.repo)}</div><div class="rm"><span class="tag" style="color:var(--amber)">${t.open} open</span><span class="tag on">${t.done} done</span><span>${ago(t.mtime)}</span></div></div><div class="ract">${actBtn("vscode", t.path, "open", ICON.open)}</div></div>`;
}
function wDetail(n) {
  const d = detailCache[n.dkind + ":" + n.ref];
  if (!d) { loadDetail(n); return `<div class="wloading">loading ${esc(n.dkind)}…</div>`; }
  if (n.dkind === "session") {
    const cwd = (d.meta && d.meta.cwd) || "";
    const bar = `<div class="detbar"><button class="tbtn primary" data-act="resume" data-path="${esc(cwd)}" data-id="${esc(n.ref)}">${ICON.resume} Resume session</button>${cwd ? `<button class="tbtn" data-act="claude" data-path="${esc(cwd)}">${ICON.sessions} New here</button>` : ""}${cwd ? actBtn("terminal", cwd, "terminal", ICON.term) : ""}${cwd ? actBtn("vscode", cwd, "VS Code", ICON.open) : ""}</div>`;
    return bar + (d.messages || []).map((m) => `<div class="msg ${m.role}"><div class="mr">${m.role}</div><div class="mx">${esc(m.text)}</div></div>`).join("");
  }
  if (n.dkind === "file") return `<div class="detbar"><span class="mono muted" style="font-size:10px">${esc((d.path || "").replace(/^.*\/Documents\/Code/, "Code"))}</span><div style="flex:1"></div>${actBtn("vscode", d.path, "VS Code", ICON.open)}${actBtn("finder", d.path, "reveal", ICON.reveal)}</div><pre class="codeview">${esc(d.content || "")}</pre>`;
  if (n.dkind === "diff") return `<div class="detbar">${actBtn("vscode", d.path, "VS Code", ICON.open)}${actBtn("terminal", d.path, "terminal", ICON.term)}</div>` + (d.staged ? `<div class="diffsec">staged</div><pre class="codeview">${esc(d.staged)}</pre>` : "") + `<div class="diffsec">working tree</div><pre class="codeview">${esc(d.stat || "no changes")}</pre>` + ((d.status || []).length ? `<div class="diffsec">files</div>` + d.status.map((s) => `<div class="row"><div class="rmain"><div class="rt mono" style="font-size:11px">${esc(s)}</div></div></div>`).join("") : "");
  if (n.dkind === "prs") return (d || []).length ? d.map((p) => `<div class="row"><span class="rdot" style="background:${p.isDraft ? "var(--t3)" : "var(--green)"}"></span><div class="rmain"><div class="rt">#${p.number} ${esc(p.title)}</div><div class="rm"><span class="tag">${esc(p.headRefName)}</span><span>${esc((p.author && p.author.login) || "")}</span>${p.isDraft ? '<span class="tag">draft</span>' : ""}</div></div></div>`).join("") : `<div class="empty">no open PRs (or no remote)</div>`;
  if (n.dkind === "worktrees") return (d || []).length ? d.map((w) => `<div class="row"><span class="rdot" style="background:var(--blue)"></span><div class="rmain"><div class="rt">${esc(w.name)}</div><div class="rm"><span class="tag" style="color:var(--blue)">${esc(w.branch || w.head || "")}</span><span class="mono muted" style="font-size:9px">${esc((w.path || "").replace(/^.*\/Documents\/Code/, "Code"))}</span></div></div><div class="ract">${actBtn("vscode", w.path, "VS Code", ICON.open)}</div></div>`).join("") : `<div class="empty">single worktree</div>`;
  if (n.dkind === "repo") return `<div style="padding:9px 12px;border-bottom:1px solid var(--line)"><div class="rt">${esc(d.branch || "—")}${d.dirty ? ` · <span class="tag" style="color:var(--amber)">${d.dirty} dirty</span>` : ""}</div><div class="rm">${esc(d.last || "")}</div><div class="ract" style="opacity:1;margin-top:6px">${actBtn("vscode", d.path, "VS Code", ICON.open)}${actBtn("terminal", d.path, "terminal", ICON.term)}${actBtn("finder", d.path, "reveal", ICON.reveal)}</div></div>` + (d.files || []).map((f) => `<div class="row"><span class="rdot" style="background:var(--blue)"></span><div class="rmain"><div class="rt">${esc(f)}</div></div></div>`).join("");
  if (n.dkind === "project") return ((d || []).map((x) => `<div class="row" data-open-entity="note" data-ref="${esc(x.path)}" data-title="${esc(x.name)}"><span class="rdot" style="background:var(--green)"></span><div class="rmain"><div class="rt">${esc(x.name.replace(/^\d{4}-\d{2}-\d{2}-/, ""))}</div><div class="rm">${esc(x.title || "")}</div></div><div class="ract">${actBtn("obsidian", x.path, "Obsidian", ICON.open)}</div></div>`).join("") || `<div class="empty">no notes</div>`);
  return `<div class="empty">—</div>`;
}
function wEntity(n) {
  return `<div style="padding:12px;display:flex;flex-direction:column;gap:8px"><div class="rt" style="white-space:normal;font-size:13px">${esc(n.etitle)}</div><div class="rm"><span class="tag">${esc(n.ekind)}</span></div><button class="tbtn" data-act="node-open" data-id="${n.id}" style="margin-top:4px">${ICON.expand} open as tab</button></div>`;
}
async function loadDetail(n) {
  const key = n.dkind + ":" + n.ref;
  if (detailCache[key] === "loading") return;
  detailCache[key] = "loading";
  let d;
  if (n.dkind === "session") d = await API("/session?id=" + encodeURIComponent(n.ref));
  else if (n.dkind === "repo") d = await API("/repo?name=" + encodeURIComponent(n.ref));
  else if (n.dkind === "project") d = await API("/vault?folder=" + encodeURIComponent("20-Projects/" + n.ref) + "&limit=40");
  else if (n.dkind === "file") d = await API("/file?path=" + encodeURIComponent(n.ref));
  else if (n.dkind === "diff") d = await API("/diff?name=" + encodeURIComponent(n.ref));
  else if (n.dkind === "prs") d = await API("/prs?name=" + encodeURIComponent(n.ref));
  else if (n.dkind === "worktrees") d = await API("/worktrees?name=" + encodeURIComponent(n.ref));
  detailCache[key] = d || {};
  const body = $(`.nbody[data-id="${CE(n.id)}"]`); if (body) body.innerHTML = renderWidget(n);
}

// ---------- tabs + nested maps ----------
function openEntity(ekind, ref, title) {
  const ctxId = "e_" + ekind + "_" + (ref + "").replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
  if (!L.contexts[ctxId]) {
    const c = ctx(ctxId, (title || ekind).slice(0, 40), ekind, ref);
    if (ekind === "session") c.nodes["d1"] = mkWidget("detail", 40, 30, 560, 560, { dkind: "session", ref, dtitle: (title || "").slice(0, 40), openable: false });
    else if (ekind === "repo") c.nodes["d1"] = mkWidget("detail", 40, 30, 400, 500, { dkind: "repo", ref, dtitle: ref, openable: false });
    else if (ekind === "project") c.nodes["d1"] = mkWidget("detail", 40, 30, 440, 500, { dkind: "project", ref, dtitle: ref, openable: false });
    else if (ekind === "file") c.nodes["d1"] = mkWidget("detail", 40, 30, 620, 560, { dkind: "file", ref, dtitle: (title || "file").slice(0, 40), color: "var(--blue)", openable: false });
    else if (ekind === "diff") c.nodes["d1"] = mkWidget("detail", 40, 30, 480, 520, { dkind: "diff", ref, dtitle: (title || ref), color: "var(--amber)", openable: false });
    else if (ekind === "prs") c.nodes["d1"] = mkWidget("detail", 40, 30, 440, 460, { dkind: "prs", ref, dtitle: (title || ref), color: "var(--green)", openable: false });
    else if (ekind === "worktrees") c.nodes["d1"] = mkWidget("detail", 40, 30, 440, 380, { dkind: "worktrees", ref, dtitle: (title || ref), color: "var(--blue)", openable: false });
    else c.nodes["d1"] = mkWidget("note", 40, 30, 420, 320, { openable: false, text: "Open this in Obsidian via the feed action." });
    L.contexts[ctxId] = c;
  }
  const existing = L.tabs.findIndex((t) => t.stack[0] === ctxId);
  if (existing >= 0) L.atab = existing;
  else { L.tabs.push({ stack: [ctxId] }); L.atab = L.tabs.length - 1; }
  renderTabs(); renderCrumbs(); renderCanvas(); save();
}
function openNode(id) {
  const n = cur().nodes[id]; if (!n) return;
  if (n.type === "entity") return openEntity(n.ekind, n.eref, n.etitle);
  if (!n.childCtx) { const cid = "c_" + id; L.contexts[cid] = ctx(cid, (n.title || widgetTitle(n)) + " ↳", "sub"); n.childCtx = cid; }
  tab().stack.push(n.childCtx); renderTabs(); renderCrumbs(); renderCanvas(); save();
}
function gotoCrumb(i) { const st = tab().stack; if (i < st.length - 1) { tab().stack = st.slice(0, i + 1); renderTabs(); renderCrumbs(); renderCanvas(); save(); } }
function switchTab(i) { if (i === L.atab) return; L.atab = i; renderTabs(); renderCrumbs(); renderCanvas(); save(); }
function closeTab(i) {
  if (i === 0) return;
  L.tabs.splice(i, 1);
  if (L.atab >= L.tabs.length) L.atab = L.tabs.length - 1;
  else if (L.atab > i) L.atab--;
  renderTabs(); renderCrumbs(); renderCanvas(); save();
}
function newTab() {
  const cid = "s_" + Date.now(); const nth = L.tabs.filter((t) => (L.contexts[t.stack[0]] || {}).kind === "sub").length + 1;
  L.contexts[cid] = ctx(cid, "Canvas " + nth, "sub");
  L.tabs.push({ stack: [cid] }); L.atab = L.tabs.length - 1;
  renderTabs(); renderCrumbs(); renderCanvas(); save();
}
function startSession(p) { confirmRun("Start a new Claude session?", `Opens Terminal in ${(p || "home").replace(/^.*\/Code/, "Code")} and runs \`claude\`.`, () => API("/action", { method: "POST", body: JSON.stringify({ type: "claude", path: p }) }).then((r) => toast(r.ok ? "Claude session starting in Terminal…" : "Failed: " + (r.error || ""), r.ok ? "var(--green)" : "var(--rose)"))); }
function openNewMenu(anchor) {
  const old = $("#newmenu"); if (old) { old.remove(); return; }
  const r = anchor.getBoundingClientRect();
  const repos = (DATA.repos || []).slice(0, 12);
  const m = document.createElement("div"); m.id = "newmenu"; m.className = "newmenu";
  m.style.cssText = `left:${Math.min(r.left, innerWidth - 280)}px;top:${r.bottom + 4}px`;
  m.innerHTML = `<div class="nm-h">New Claude session in…</div><div class="nm-list"><div class="nm-item" data-newsess="${esc(codeDir())}"><span class="nm-i">${ICON.sessions}</span> ~/Documents/Code</div>${repos.map((rp) => `<div class="nm-item" data-newsess="${esc(rp.path)}"><span class="nm-i">${ICON.repos}</span> ${esc(rp.name)}</div>`).join("")}</div><div class="nm-sep"></div><div class="nm-item" data-newcanvas><span class="nm-i">${ICON.overview}</span> New blank canvas</div>`;
  document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener("click", onDoc, true); };
  const onDoc = (ev) => { if (!m.contains(ev.target)) close(); };
  setTimeout(() => document.addEventListener("click", onDoc, true), 0);
  m.addEventListener("click", (ev) => { const s = ev.target.closest("[data-newsess]"), c = ev.target.closest("[data-newcanvas]"); if (s) { close(); startSession(s.dataset.newsess); } else if (c) { close(); newTab(); } });
}
function runSearch(nid, q) {
  const box = $(`.search-results[data-nid="${CE(nid)}"]`); if (!box) return;
  if ((q || "").trim().length < 2) { box.innerHTML = '<div class="empty">type to search everything</div>'; return; }
  box.innerHTML = '<div class="wloading">searching…</div>';
  API("/search?q=" + encodeURIComponent(q)).then((rs) => { const b2 = $(`.search-results[data-nid="${CE(nid)}"]`); if (b2) b2.innerHTML = rs.length ? rs.map(searchResultRow).join("") : '<div class="empty">no matches</div>'; });
}
function delNode(id) { const c = cur(); const n = c.nodes[id]; if (n && n.childCtx) delete L.contexts[n.childCtx]; delete c.nodes[id]; c.edges = c.edges.filter((e) => e.from !== id && e.to !== id); renderNodes(); redrawEdges(); refreshMini(); save(); }

// ---------- transform / pan / zoom / minimap ----------
function applyTransform() {
  const w = $("#world"), c = cur(); if (!w) return;
  w.style.transform = `translate(${c.pan.x}px,${c.pan.y}px) scale(${c.zoom})`;
  const vp = $("#mini-vp"), st = $("#stage"); if (vp && st) { const r = st.getBoundingClientRect(), z = c.zoom; vp.style.cssText = `left:${(-c.pan.x / z) / 6000 * 100}%;top:${(-c.pan.y / z) / 4000 * 100}%;width:${(r.width / z) / 6000 * 100}%;height:${(r.height / z) / 4000 * 100}%`; }
}
function screenToWorld(cx, cy) { const r = $("#stage").getBoundingClientRect(), c = cur(); return { x: (cx - r.left - c.pan.x) / c.zoom, y: (cy - r.top - c.pan.y) / c.zoom }; }
function viewportCenterWorld() { const r = $("#stage").getBoundingClientRect(); return screenToWorld(r.left + r.width / 2, r.top + r.height / 2); }
function fit() {
  const ns = Object.values(cur().nodes); const st = $("#stage").getBoundingClientRect();
  if (!ns.length) { cur().pan = { x: 40, y: 30 }; cur().zoom = 1; return applyTransform(); }
  const xs = ns.map((n) => n.x), ys = ns.map((n) => n.y), xe = ns.map((n) => n.x + n.w), ye = ns.map((n) => n.y + n.h), pad = 70;
  const minX = Math.min(...xs) - pad, minY = Math.min(...ys) - pad, maxX = Math.max(...xe) + pad, maxY = Math.max(...ye) + pad;
  const z = Math.max(0.25, Math.min(1.2, Math.min(st.width / (maxX - minX), st.height / (maxY - minY))));
  cur().zoom = z; cur().pan = { x: (st.width - (minX + maxX) * z) / 2, y: (st.height - (minY + maxY) * z) / 2 };
  applyTransform(); refreshMini();
}
function refreshMini() {
  const mini = $("#minimap"); if (!mini) return;
  mini.querySelectorAll("i").forEach((x) => x.remove());
  Object.values(cur().nodes).forEach((n) => { const i = document.createElement("i"); i.style.cssText = `left:${n.x / 6000 * 100}%;top:${n.y / 4000 * 100}%;width:${Math.max(2, n.w / 6000 * 100)}%;height:${Math.max(2, n.h / 4000 * 100)}%;background:${n.color || "var(--violet)"}`; mini.appendChild(i); });
  applyTransform();
}
function redrawEdges() {
  const g = $("#edges"); if (!g) return;
  g.innerHTML = (cur().edges || []).map((e) => {
    const a = cur().nodes[e.from], b = cur().nodes[e.to]; if (!a || !b) return "";
    const t = EDGE_TYPES[e.type] || EDGE_TYPES.link;
    const ax = a.x + a.w, ay = a.y + 22, bx = b.x, by = b.y + 22, dx = Math.max(40, Math.abs(bx - ax) * .5);
    const d = `M ${ax} ${ay} C ${ax + dx} ${ay}, ${bx - dx} ${by}, ${bx} ${by}`;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    return `<g class="edge-g"><path class="edge-hit" data-edge="${e.id}" d="${d}"/><path class="edge ${t.dash ? "dash" : ""}" d="${d}" stroke="${t.color}" marker-end="url(#ar-${e.type in EDGE_TYPES ? e.type : "link"})"/><text class="edge-lbl" x="${mx}" y="${my - 6}" text-anchor="middle" fill="${t.color}">${t.label}</text></g>`;
  }).join("");
}

// ---------- persistence ----------
function save() { clearTimeout(SAVE_T); SAVE_T = setTimeout(() => API("/layout", { method: "POST", body: JSON.stringify(L) }).catch(() => {}), 500); }

// ---------- toasts / confirm ----------
function toast(msg, color = "var(--violet)") { const t = document.createElement("div"); t.className = "toast"; t.innerHTML = `<span class="td" style="background:${color}"></span><span>${esc(msg)}</span>`; $("#toasts").appendChild(t); setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, 3000); }
function confirmRun(title, body, onYes) {
  const o = document.createElement("div"); o.className = "overlay fade";
  o.innerHTML = `<div class="confirm"><h3>${esc(title)}</h3><p>${esc(body)}</p><div class="crow"><button class="tbtn" data-no>Cancel</button><button class="tbtn primary" data-yes>Run it</button></div></div>`;
  o.addEventListener("click", (e) => { if (e.target === o || e.target.closest("[data-no]")) o.remove(); if (e.target.closest("[data-yes]")) { o.remove(); onYes(); } });
  document.body.appendChild(o);
}
function doAction(type, p) {
  API("/action", { method: "POST", body: JSON.stringify({ type, path: p }) }).then((r) => {
    if (r.ok) toast(({ terminal: "Opened terminal", finder: "Revealed in Finder", vscode: "Opened in VS Code", obsidian: "Opened in Obsidian", open: "Opened" })[type] || "Done", "var(--green)");
    else toast("Couldn't: " + (r.error || "failed"), "var(--rose)");
  }).catch(() => toast("Action failed", "var(--rose)"));
}

// ---------- wiring ----------
function wire() {
  document.addEventListener("click", onClick);
  document.addEventListener("dblclick", onDblClick);
  const stage = $("#stage");
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("wheel", onWheel, { passive: false });
  document.addEventListener("focusout", onFocusOut);
  document.addEventListener("input", (e) => { const si = e.target.closest(".search-input"); if (!si) return; const n = cur().nodes[si.dataset.nid]; if (n) n.q = si.value; clearTimeout(SRCH_T); SRCH_T = setTimeout(() => runSearch(si.dataset.nid, si.value), 250); });
  document.addEventListener("keydown", (e) => { const wu = e.target.closest(".web-url"); if (wu && e.key === "Enter") { e.preventDefault(); let v = wu.value.trim(); if (v && !/^https?:\/\//.test(v)) v = "http://" + v; const n = cur().nodes[wu.dataset.nid]; if (n && v) { n.url = v; renderNodeBody(n.id); save(); } } });
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return openCmdK(); }
    if (/input|textarea/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (e.key === "f") fit(); if (e.key === "b") toggleSidebar();
  });
  if (ROAM_TIMER) clearInterval(ROAM_TIMER); ROAM_TIMER = setInterval(roamerTick, 55);
  if (REFRESH_TIMER) clearInterval(REFRESH_TIMER); REFRESH_TIMER = setInterval(liveRefresh, 30000);
  if (HEALTH_TIMER) clearInterval(HEALTH_TIMER); HEALTH_TIMER = setInterval(healthPing, 10000);
  document.addEventListener("dragstart", onDragStart);
  stage.addEventListener("dragover", (e) => { e.preventDefault(); stage.classList.add("dropping"); });
  stage.addEventListener("dragleave", () => stage.classList.remove("dropping"));
  stage.addEventListener("drop", onDrop);
}
function toggleSidebar() { L.ui.sidebar = !L.ui.sidebar; document.getElementById("app").classList.toggle("side-collapsed", !L.ui.sidebar); save(); }
function onClick(e) {
  const crumb = e.target.closest("[data-crumb]"); if (crumb) return gotoCrumb(+crumb.dataset.crumb);
  const tabClose = e.target.closest("[data-tabclose]"); if (tabClose) { e.stopPropagation(); return closeTab(+tabClose.dataset.tabclose); }
  const tabEl = e.target.closest("[data-tab]"); if (tabEl) return switchTab(+tabEl.dataset.tab);
  if (e.target.closest("#tab-new")) return openNewMenu(e.target.closest("#tab-new"));
  // file explorer navigation
  const fdir = e.target.closest("[data-fdir]"); if (fdir) { const n = cur().nodes[fdir.dataset.nid]; if (n) { n.fpath = fdir.dataset.fdir; renderNodeBody(n.id); save(); } return; }
  const fopen = e.target.closest("[data-fopen]"); if (fopen) return openEntity("file", fopen.dataset.fopen, fopen.dataset.fname);
  // web embed set/clear
  const wurl = e.target.closest("[data-weburl]"); if (wurl) { const n = cur().nodes[wurl.dataset.nid]; if (n) { n.url = wurl.dataset.weburl; renderNodeBody(n.id); save(); } return; }
  const wclr = e.target.closest("[data-webclear]"); if (wclr) { const n = cur().nodes[wclr.dataset.webclear]; if (n) { n.url = ""; renderNodeBody(n.id); save(); } return; }
  const bgm = e.target.closest("[data-bgmem]"); if (bgm) return doAction("finder", bgm.dataset.bgmem);
  // search result
  const sr = e.target.closest("[data-search-kind]"); if (sr && !e.target.closest(".ract")) { const k = sr.dataset.searchKind, ref = sr.dataset.ref, title = sr.dataset.title; if (["session", "repo", "project"].includes(k)) return openEntity(k, ref, title); if (k === "note") return doAction("obsidian", ref); return doAction("finder", ref); }
  if (e.target.closest("#btn-side") || e.target.closest("#side-reopen")) return toggleSidebar();
  if (e.target.closest("#btn-theme")) { L.ui.theme = L.ui.theme === "dark" ? "light" : "dark"; applyTheme(); renderShell(); save(); return; }
  if (e.target.closest("#btn-fit") || e.target.closest('[data-zoom="fit"]')) return fit();
  if (e.target.closest("#btn-refresh")) return boot();
  if (e.target.closest("#btn-reset")) return confirmRun("Reset this canvas?", "Clears the current canvas to defaults. Other tabs/maps are kept.", () => { if (cur().id === "root") seedRoot(); else { cur().nodes = {}; cur().edges = []; } renderCanvas(); save(); });
  const zin = e.target.closest('[data-zoom="in"]'), zout = e.target.closest('[data-zoom="out"]');
  if (zin) { cur().zoom = Math.min(2.2, cur().zoom * 1.15); applyTransform(); return; }
  if (zout) { cur().zoom = Math.max(.25, cur().zoom / 1.15); applyTransform(); return; }
  const pal = e.target.closest("[data-pal]"); if (pal) { const type = pal.dataset.pal; const c = viewportCenterWorld(); const n = mkWidget(type, c.x - 165, c.y - 30, type === "note" ? 280 : 330, type === "note" ? 160 : 320); cur().nodes[n.id] = n; renderNodes(); refreshMini(); save(); toast(widgetTitle(n) + " added", COLOR[type] || "var(--violet)"); return; }
  const a = e.target.closest("[data-act]"); if (a) {
    const act = a.dataset.act;
    if (act === "node-open") return openNode(a.dataset.id);
    if (act === "node-del") return delNode(a.dataset.id);
    if (act === "action") return doAction(a.dataset.atype, a.dataset.path);
    if (act === "routine") { const label = a.dataset.label; return confirmRun("Run routine now?", `Kicks off "${label}" via launchctl on your real machine.`, () => API("/action", { method: "POST", body: JSON.stringify({ type: "runRoutine", label }) }).then((r) => toast(r.ok ? "Kicked off " + label : "Failed: " + (r.error || ""), r.ok ? "var(--green)" : "var(--rose)"))); }
    if (act === "claude") { const p = a.dataset.path; return confirmRun("Start a new Claude session?", `Opens Terminal in ${p.replace(/^.*\/Code/, "Code") || "home"} and runs \`claude\`.`, () => API("/action", { method: "POST", body: JSON.stringify({ type: "claude", path: p }) }).then((r) => toast(r.ok ? "Claude session starting in Terminal…" : "Failed: " + (r.error || ""), r.ok ? "var(--green)" : "var(--rose)"))); }
    if (act === "resume") { const p = a.dataset.path, id = a.dataset.id; if (!p) return toast("No working dir on this session", "var(--rose)"); return confirmRun("Resume this session?", `Opens Terminal in ${p.replace(/^.*\/Code/, "Code")} and runs \`claude --resume\`.`, () => API("/action", { method: "POST", body: JSON.stringify({ type: "resume", path: p, id }) }).then((r) => toast(r.ok ? "Resuming in Terminal…" : "Failed: " + (r.error || ""), r.ok ? "var(--green)" : "var(--rose)"))); }
  }
  const edge = e.target.closest("[data-edge]"); if (edge) {
    const ed = cur().edges.find((x) => x.id === edge.dataset.edge); if (!ed) return;
    if (e.shiftKey) { cur().edges = cur().edges.filter((x) => x.id !== ed.id); redrawEdges(); save(); toast("Link cut", "var(--t2)"); }
    else { const i = EDGE_KEYS.indexOf(ed.type in EDGE_TYPES ? ed.type : "link"); ed.type = EDGE_KEYS[(i + 1) % EDGE_KEYS.length]; redrawEdges(); save(); toast("Link → " + EDGE_TYPES[ed.type].label, EDGE_TYPES[ed.type].color); }
  }
}
function onDblClick(e) {
  const cn = e.target.closest("[data-open-entity]");
  if (cn && !e.target.closest(".ract")) return openEntity(cn.dataset.openEntity, cn.dataset.ref, cn.dataset.title);
  const head = e.target.closest(".nhead");
  if (head && !e.target.closest(".ntitle") && !e.target.closest(".ntools")) { const nd = head.closest(".node"); if (nd) openNode(nd.dataset.id); }
}
function onDown(e) {
  if (e.target.closest(".edge-hit")) return;
  if (e.target.closest('[contenteditable="true"]')) return;
  if (e.target.closest("[data-act],.ract,.ntools")) return;
  const port = e.target.closest("[data-port]");
  if (port) { PTR = { mode: "link", from: port.dataset.port }; $("#stage").setPointerCapture(e.pointerId); return; }
  const rz = e.target.closest("[data-resize]");
  if (rz) { const n = cur().nodes[rz.dataset.resize]; PTR = { mode: "resize", id: n.id, sx: e.clientX, sy: e.clientY, bw: n.w, bh: n.h }; $("#stage").setPointerCapture(e.pointerId); return; }
  const head = e.target.closest(".nhead");
  if (head) { const el = head.closest(".node"); const n = cur().nodes[el.dataset.id]; PTR = { mode: "drag", id: n.id, sx: e.clientX, sy: e.clientY, bx: n.x, by: n.y, moved: false }; el.classList.add("dragging"); $("#stage").setPointerCapture(e.pointerId); return; }
  if (e.target.closest(".node")) return;
  const c = cur(); PTR = { mode: "pan", sx: e.clientX, sy: e.clientY, bx: c.pan.x, by: c.pan.y }; $("#stage").classList.add("grabbing"); $("#stage").setPointerCapture(e.pointerId);
}
function onMove(e) {
  if (!PTR) return; const c = cur();
  if (PTR.mode === "pan") { c.pan.x = PTR.bx + (e.clientX - PTR.sx); c.pan.y = PTR.by + (e.clientY - PTR.sy); applyTransform(); }
  else if (PTR.mode === "drag") { const n = c.nodes[PTR.id]; n.x = PTR.bx + (e.clientX - PTR.sx) / c.zoom; n.y = PTR.by + (e.clientY - PTR.sy) / c.zoom; const el = $("#" + CE(n.id)); if (el) { el.style.left = n.x + "px"; el.style.top = n.y + "px"; } redrawEdges(); }
  else if (PTR.mode === "resize") { const n = c.nodes[PTR.id]; n.w = Math.max(180, PTR.bw + (e.clientX - PTR.sx) / c.zoom); n.h = Math.max(120, PTR.bh + (e.clientY - PTR.sy) / c.zoom); const el = $("#" + CE(n.id)); if (el) { el.style.width = n.w + "px"; el.style.height = n.h + "px"; } redrawEdges(); }
  else if (PTR.mode === "link") { const from = c.nodes[PTR.from]; const w = screenToWorld(e.clientX, e.clientY); const t = $("#tmplink"); if (t) t.setAttribute("d", `M ${from.x + from.w} ${from.y + 22} C ${from.x + from.w + 60} ${from.y + 22}, ${w.x - 60} ${w.y}, ${w.x} ${w.y}`); const over = document.elementFromPoint(e.clientX, e.clientY), on = over && over.closest(".node"); $$(".node.linktarget").forEach((x) => x.classList.remove("linktarget")); if (on && on.dataset.id !== PTR.from) on.classList.add("linktarget"); }
}
function inferEdgeType(a, b) {
  if (!a || !b) return "link";
  const k = (n) => n.type === "entity" ? n.ekind : n.type;
  const ka = k(a), kb = k(b);
  if (ka === "memory" || kb === "memory") return "memory";
  if ((ka === "session" || ka === "agents") && (kb === "session" || kb === "agents")) return "handoff";
  if (ka === "note" || kb === "note") return "inspires";
  if (ka === "repo" || kb === "repo" || ka === "branches" || kb === "branches") return "depends";
  return "link";
}
function onUp(e) {
  if (!PTR) return; const p = PTR; PTR = null; $("#stage").classList.remove("grabbing");
  $$(".node.dragging").forEach((x) => x.classList.remove("dragging")); $$(".node.linktarget").forEach((x) => x.classList.remove("linktarget"));
  if (p.mode === "link") { const t = $("#tmplink"); if (t) t.setAttribute("d", ""); const over = document.elementFromPoint(e.clientX, e.clientY), on = over && over.closest(".node"); if (on && on.dataset.id !== p.from) { if (!cur().edges.some((x) => x.from === p.from && x.to === on.dataset.id)) { const ty = inferEdgeType(cur().nodes[p.from], cur().nodes[on.dataset.id]); cur().edges.push({ id: "e" + Date.now(), from: p.from, to: on.dataset.id, type: ty }); redrawEdges(); toast("Connected → " + EDGE_TYPES[ty].label, EDGE_TYPES[ty].color); } } }
  if (p.mode === "drag" || p.mode === "resize") refreshMini();
  save();
}
function onWheel(e) {
  e.preventDefault(); const c = cur(); const r = $("#stage").getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
  const wx = (sx - c.pan.x) / c.zoom, wy = (sy - c.pan.y) / c.zoom;
  c.zoom = Math.max(.25, Math.min(2.2, c.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
  c.pan.x = sx - wx * c.zoom; c.pan.y = sy - wy * c.zoom; applyTransform(); save();
}
function onFocusOut(e) {
  const note = e.target.closest("[data-note]"); if (note) { const n = cur().nodes[note.dataset.note]; if (n) { n.text = note.textContent; save(); } return; }
  const title = e.target.closest(".ntitle"); if (title) { const n = cur().nodes[title.dataset.id]; if (n) { n.title = title.textContent.trim(); save(); renderTabs(); } }
}
let DRAG_PAYLOAD = null;
function onDragStart(e) {
  const pal = e.target.closest("[data-pal]"); if (pal) { DRAG_PAYLOAD = { kind: "widget", type: pal.dataset.pal }; e.dataTransfer.setData("text/plain", pal.dataset.pal); return; }
  const fi = e.target.closest("[data-feed-kind]"); if (fi) { DRAG_PAYLOAD = { kind: "entity", ekind: fi.dataset.feedKind, ref: fi.dataset.ref, title: fi.dataset.title }; e.dataTransfer.setData("text/plain", fi.dataset.ref); }
}
function onDrop(e) {
  e.preventDefault(); $("#stage").classList.remove("dropping"); if (!DRAG_PAYLOAD) return;
  const w = screenToWorld(e.clientX, e.clientY); const c = cur();
  if (DRAG_PAYLOAD.kind === "widget") { const type = DRAG_PAYLOAD.type; const n = mkWidget(type, w.x - 150, w.y - 20, type === "note" ? 280 : 330, type === "note" ? 160 : 320); c.nodes[n.id] = n; toast(widgetTitle(n) + " added", COLOR[type] || "var(--violet)"); }
  else { const p = DRAG_PAYLOAD; const n = mkWidget("entity", w.x - 130, w.y - 20, 260, 150, { ekind: p.ekind, eref: p.ref, etitle: p.title, color: p.ekind === "session" ? "var(--cyan)" : "var(--green)" }); c.nodes[n.id] = n; toast("Pinned to canvas", "var(--cyan)"); }
  DRAG_PAYLOAD = null; renderNodes(); refreshMini(); save();
}

// ---------- ⌘K command palette ----------
function cmdkItems(q) {
  q = (q || "").toLowerCase(); const out = [];
  const push = (icon, label, tag, run) => out.push({ icon, label, tag, run });
  // commands
  push(ICON.expand, "Fit view", "cmd", fit);
  push(ICON.side, "Toggle sidebar", "cmd", toggleSidebar);
  push(ICON.sessions, "New Claude session…", "cmd", () => openNewMenu($("#tab-new")));
  push(ICON.overview, "New blank canvas", "cmd", newTab);
  // add-widget for each palette type
  PALETTE.filter((p) => !p.sec).forEach((p) => push(ICON[p[0]] || ICON.note, "Add " + p[1], "widget", () => { const c = viewportCenterWorld(); const n = mkWidget(p[0], c.x - 165, c.y - 30, p[0] === "note" ? 280 : 330, 320); cur().nodes[n.id] = n; renderNodes(); refreshMini(); save(); }));
  // sessions / repos / skills
  (DATA.sessions || []).slice(0, 60).forEach((s) => push(ICON.sessions, s.title, "session", () => openEntity("session", s.id, s.title)));
  (DATA.repos || []).slice(0, 60).forEach((r) => push(ICON.repos, r.name, "repo", () => openEntity("repo", r.name, r.name)));
  (DATA.skills || []).forEach((s) => push(ICON.skills, "/" + s.name, "skill", () => doAction("finder", s.path)));
  if (!q) return out.slice(0, 40);
  return out.filter((x) => x.label.toLowerCase().includes(q) || x.tag.includes(q)).slice(0, 40);
}
function openCmdK() {
  if ($("#cmdk")) return;
  let items = cmdkItems(""), sel = 0;
  const ov = document.createElement("div"); ov.className = "cmdk-ov"; ov.id = "cmdk";
  ov.innerHTML = `<div class="cmdk"><input class="cmdk-in" placeholder="Search sessions, repos, widgets, commands…" spellcheck="false"/><div class="cmdk-res"></div></div>`;
  document.body.appendChild(ov);
  const inp = ov.querySelector(".cmdk-in"), res = ov.querySelector(".cmdk-res");
  const draw = () => { res.innerHTML = items.length ? items.map((it, i) => `<div class="cmdk-item ${i === sel ? "on" : ""}" data-i="${i}"><span class="ci">${it.icon}</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.label)}</span><span class="ctag">${it.tag}</span></div>`).join("") : `<div class="empty">no matches</div>`; const on = res.querySelector(".cmdk-item.on"); if (on) on.scrollIntoView({ block: "nearest" }); };
  const run = (i) => { const it = items[i]; close(); if (it) it.run(); };
  const close = () => { ov.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = (e) => {
    if (e.key === "Escape") { e.preventDefault(); return close(); }
    if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); return draw(); }
    if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); return draw(); }
    if (e.key === "Enter") { e.preventDefault(); return run(sel); }
  };
  inp.addEventListener("input", () => { items = cmdkItems(inp.value); sel = 0; draw(); });
  ov.addEventListener("click", (e) => { if (e.target === ov) return close(); const it = e.target.closest("[data-i]"); if (it) run(+it.dataset.i); });
  document.addEventListener("keydown", onKey, true);
  draw(); inp.focus();
}
