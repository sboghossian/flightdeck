/* ============================================================
   FlightDeck — zero-dependency local backend (open source).
   Reads your REAL data off disk (sessions, vault, memory, skills,
   repos, routines) and exposes it over a tiny JSON API.
   Bind: 127.0.0.1 only. Actions are local + human-gated by the UI.
   Run: node server.js   →   http://localhost:8787
   ============================================================ */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFileSync, execFile } = require("child_process");
const crypto = require("crypto");

const HOME = os.homedir();
// Configurable for any machine. Defaults work out of the box.
const CODE = process.env.FD_CODE || path.join(HOME, "Documents", "Code");
const CLAUDE = path.join(HOME, ".claude");
const PROJECTS = path.join(CLAUDE, "projects");
// Claude Code encodes a project's cwd as the dir name (slashes/dots → dashes).
// The home "project" holds your global memory dir.
const HOME_ENC = HOME.replace(/[/.]/g, "-");
const MEMDIR = process.env.FD_MEMORY || path.join(PROJECTS, HOME_ENC, "memory");
const SKILLS = path.join(CLAUDE, "skills");
const LAUNCH = path.join(HOME, "Library", "LaunchAgents");
const SELF = __dirname;
const PUBLIC = path.join(SELF, "public");
const DATA = path.join(SELF, "data");
const LAYOUT = path.join(DATA, "layout.json");
const PORT = process.env.PORT || 8787;
const DEMO = process.env.DEMO === "1";
const UID = process.getuid ? process.getuid() : 501;

// Optional Obsidian vault. Set FD_VAULT to your vault path. We also check a few
// common locations — but deliberately do NOT scan ~/Documents/Code, because that
// folder is often iCloud-synced and stat-ing evicted dirs can block for a long time.
function detectVault() {
  if (process.env.FD_VAULT) return process.env.FD_VAULT;
  const candidates = ["Documents/Obsidian", "Obsidian", "Documents/vault", "vault", "Documents/Notes", "Notes"];
  for (const c of candidates) {
    const p = path.join(HOME, c);
    try { if (fs.existsSync(path.join(p, ".obsidian"))) return p; } catch (_) {}
  }
  return ""; // no vault → vault-backed widgets (Brain/Projects) simply stay empty
}
const VAULT = detectVault();

if (!fs.existsSync(DATA)) fs.mkdirSync(DATA, { recursive: true });

// ---------- access token (protects the public tunnel; localhost is exempt) ----------
const TOKEN_FILE = path.join(DATA, ".token");
let TOKEN = process.env.ATLAS_TOKEN || "";
if (!TOKEN) {
  try { TOKEN = fs.readFileSync(TOKEN_FILE, "utf8").trim(); } catch (_) {}
  if (!TOKEN) { TOKEN = crypto.randomBytes(18).toString("base64url"); try { fs.writeFileSync(TOKEN_FILE, TOKEN, { mode: 0o600 }); } catch (_) {} }
}
// A request is "remote" if it didn't arrive on localhost (i.e. came via the tunnel).
function isRemote(req) { const h = (req.headers.host || "").toLowerCase(); return !/^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(h); }
function authed(req, u) { if (!isRemote(req)) return true; const k = u.searchParams.get("key") || req.headers["x-atlas-key"]; return k && k === TOKEN; }

// ---------- tiny helpers ----------
const cache = {};
function cached(key, mtime, build) {
  if (cache[key] && cache[key].m === mtime) return cache[key].v;
  const v = build();
  cache[key] = { m: mtime, v };
  return v;
}
function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(body);
}
function safeUnder(root, p) {
  const r = path.resolve(p);
  return r === path.resolve(root) || r.startsWith(path.resolve(root) + path.sep);
}
function underHome(p) { return safeUnder(HOME, p); }
function readFirstLine(file, max = 200) {
  try {
    const txt = fs.readFileSync(file, "utf8");
    for (const ln of txt.split("\n")) {
      const t = ln.replace(/^#+\s*/, "").replace(/^---$/, "").trim();
      if (t && !t.startsWith("---")) return t.slice(0, max);
    }
  } catch (_) {}
  return "";
}
function frontmatter(file) {
  const out = {};
  try {
    const txt = fs.readFileSync(file, "utf8");
    const m = txt.match(/^---\n([\s\S]*?)\n---/);
    if (!m) return out;
    const lines = m[1].split("\n");
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const c = ln.indexOf(":");
      if (c <= 0 || /^\s/.test(ln)) continue;
      const key = ln.slice(0, c).trim();
      let val = ln.slice(c + 1).trim();
      if (val === "|" || val === ">" || val === "|-" || val === ">-") {
        // YAML block scalar: gather following indented lines
        const buf = [];
        while (i + 1 < lines.length && /^\s+/.test(lines[i + 1])) buf.push(lines[++i].trim());
        val = buf.join(" ").trim();
      }
      out[key] = val.replace(/^["']|["']$/g, "");
    }
  } catch (_) {}
  return out;
}
function walkJsonl(dir, acc, depth) {
  if (depth > 4) return;
  let ents = [];
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walkJsonl(p, acc, depth + 1);
    else if (e.name.endsWith(".jsonl")) { try { acc.push({ p, m: fs.statSync(p).mtimeMs }); } catch (_) {} }
  }
}

// ---------- sessions (Claude Code jsonl) ----------
function blockText(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    for (const b of content) if (b && b.type === "text" && b.text) return b.text;
  }
  return "";
}
function sessionSummary(file, mtime) {
  return cached("sum:" + file, mtime, () => {
    let txt;
    try { txt = fs.readFileSync(file, "utf8"); } catch (_) { return null; }
    let aiTitle = "", firstUser = "", cwd = "", branch = "", model = "", id = path.basename(file, ".jsonl");
    let start = "", end = "", count = 0;
    const lines = txt.split("\n");
    for (const ln of lines) {
      if (!ln) continue;
      let o; try { o = JSON.parse(ln); } catch (_) { continue; }
      if (o.timestamp) { if (!start) start = o.timestamp; end = o.timestamp; }
      if (o.cwd && !cwd) cwd = o.cwd;
      if (o.gitBranch && !branch) branch = o.gitBranch;
      if (o.sessionId) id = o.sessionId;
      if (o.type === "ai-title" && o.aiTitle) aiTitle = o.aiTitle;
      if (o.type === "user" || o.type === "assistant") {
        count++;
        if (o.type === "assistant" && o.message && o.message.model && !model) model = o.message.model;
        if (!firstUser && o.type === "user" && o.message) {
          const c = blockText(o.message.content);
          if (c && !c.startsWith("<") && !c.startsWith("Caveat")) firstUser = c.trim().slice(0, 100);
        }
      }
    }
    const title = aiTitle || firstUser || "(untitled session)";
    const project = cwd ? path.basename(cwd) : (branch && branch !== "HEAD" ? branch : "");
    return { id, file, title, project, cwd, branch, model: model.replace("claude-", ""), start, end, count, mtime, size: fs.statSync(file).size };
  });
}
function listSessions(limit) {
  const acc = [];
  walkJsonl(PROJECTS, acc, 0);
  acc.sort((a, b) => b.m - a.m);
  const top = acc.slice(0, limit || 120);
  return top.map((f) => sessionSummary(f.p, f.m)).filter(Boolean);
}
function sessionTranscript(id) {
  const acc = [];
  walkJsonl(PROJECTS, acc, 0);
  const hit = acc.find((f) => path.basename(f.p, ".jsonl") === id) ||
    acc.find((f) => { try { return fs.readFileSync(f.p, "utf8").includes('"sessionId":"' + id + '"'); } catch (_) { return false; } });
  if (!hit) return null;
  const msgs = [];
  let meta = {};
  for (const ln of fs.readFileSync(hit.p, "utf8").split("\n")) {
    if (!ln) continue;
    let o; try { o = JSON.parse(ln); } catch (_) { continue; }
    if (o.cwd) meta.cwd = o.cwd;
    if (o.gitBranch) meta.branch = o.gitBranch;
    if (o.type === "ai-title" && o.aiTitle) meta.title = o.aiTitle;
    if ((o.type === "user" || o.type === "assistant") && o.message) {
      const t = blockText(o.message.content);
      if (t && !t.startsWith("Caveat")) msgs.push({ role: o.type, text: t.slice(0, 4000), ts: o.timestamp || "" });
    }
  }
  return { id, meta, messages: msgs.slice(-160), file: hit.p };
}

// ---------- vault / projects / memory / skills ----------
function countDir(dir, ext) {
  let n = 0;
  (function w(d, depth) {
    if (depth > 5) return;
    let e; try { e = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return; }
    for (const x of e) { const p = path.join(d, x.name); if (x.isDirectory()) w(p, depth + 1); else if (!ext || x.name.endsWith(ext)) n++; }
  })(dir, 0);
  return n;
}
function recentNotes(folder, limit) {
  const dir = path.join(VAULT, folder);
  const acc = [];
  (function w(d, depth) {
    if (depth > 3) return;
    let e; try { e = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return; }
    for (const x of e) {
      const p = path.join(d, x.name);
      if (x.isDirectory()) w(p, depth + 1);
      else if (x.name.endsWith(".md")) { try { acc.push({ p, m: fs.statSync(p).mtimeMs }); } catch (_) {} }
    }
  })(dir, 0);
  acc.sort((a, b) => b.m - a.m);
  return acc.slice(0, limit || 30).map((f) => ({
    name: path.basename(f.p, ".md"), path: f.p, mtime: f.m,
    rel: path.relative(VAULT, f.p), title: readFirstLine(f.p),
  }));
}
function listProjects(limit) {
  const dir = path.join(VAULT, "20-Projects");
  let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) {}
  const dirs = ents.filter((e) => e.isDirectory()).map((e) => {
    const p = path.join(dir, e.name);
    let m = 0; try { m = fs.statSync(p).mtimeMs; } catch (_) {}
    return { name: e.name, path: p, m };
  });
  dirs.sort((a, b) => b.m - a.m);
  return dirs.slice(0, limit || 80).map((d) => {
    const idx = path.join(d.path, "_index.md");
    return { name: d.name, path: d.path, mtime: d.m, title: fs.existsSync(idx) ? readFirstLine(idx) : d.name, hasIndex: fs.existsSync(idx) };
  });
}
function listMemory() {
  let ents = []; try { ents = fs.readdirSync(MEMDIR); } catch (_) {}
  return ents.filter((f) => f.endsWith(".md") && f !== "MEMORY.md").map((f) => {
    const fp = path.join(MEMDIR, f);
    const fm = frontmatter(fp);
    let links = [];
    try { links = [...new Set((fs.readFileSync(fp, "utf8").match(/\[\[([a-zA-Z0-9_-]+)\]\]/g) || []).map((x) => x.slice(2, -2)))]; } catch (_) {}
    return { id: f.replace(/\.md$/, ""), name: fm.name || f.replace(/\.md$/, ""), description: fm.description || readFirstLine(fp), type: fm.type || "", path: fp, links };
  });
}
function listSkills() {
  let ents = []; try { ents = fs.readdirSync(SKILLS, { withFileTypes: true }); } catch (_) {}
  return ents.filter((e) => e.isDirectory()).map((e) => {
    const md = path.join(SKILLS, e.name, "SKILL.md");
    const fm = fs.existsSync(md) ? frontmatter(md) : {};
    return { name: fm.name || e.name, description: (fm.description || "").slice(0, 220), path: path.join(SKILLS, e.name) };
  }).sort((a, b) => a.name.localeCompare(b.name));
}
function listRepos() {
  // NOTE: ~/Documents/Code is iCloud. Do NOT probe inside each dir (e.g. existsSync(.git))
  // upfront — that materializes evicted dirs and blocks the event loop across 160+ repos.
  // Git-ness is resolved lazily by /api/repo when a repo is opened.
  let ents = []; try { ents = fs.readdirSync(CODE, { withFileTypes: true }); } catch (_) {}
  return ents.filter((e) => e.isDirectory() && !e.name.startsWith(".")).map((e) => {
    const p = path.join(CODE, e.name);
    let m = 0; try { m = fs.statSync(p).mtimeMs; } catch (_) {}
    return { name: e.name, path: p, mtime: m };
  }).sort((a, b) => b.mtime - a.mtime);
}
function repoDetail(name) {
  const p = path.join(CODE, name);
  if (!safeUnder(CODE, p) || !fs.existsSync(p)) return null;
  const out = { name, path: p, git: fs.existsSync(path.join(p, ".git")) };
  if (out.git) {
    try { out.branch = execFileSync("git", ["-C", p, "branch", "--show-current"], { encoding: "utf8" }).trim(); } catch (_) {}
    try { out.last = execFileSync("git", ["-C", p, "log", "-1", "--format=%h · %s · %cr"], { encoding: "utf8" }).trim(); } catch (_) {}
    try { out.dirty = execFileSync("git", ["-C", p, "status", "--porcelain"], { encoding: "utf8" }).split("\n").filter(Boolean).length; } catch (_) {}
  }
  try { out.files = fs.readdirSync(p).filter((f) => !f.startsWith(".")).slice(0, 40); } catch (_) {}
  return out;
}

// ---------- routines (launchd) ----------
function listRoutines() {
  // Your scheduled / always-on launchd agents (skip Apple system jobs).
  let ents = []; try { ents = fs.readdirSync(LAUNCH); } catch (_) {}
  const wanted = ents.filter((f) => f.endsWith(".plist") && !/^com\.apple\./.test(f)).slice(0, 60);
  let running = "";
  try { running = execFileSync("launchctl", ["list"], { encoding: "utf8" }); } catch (_) {}
  return wanted.map((f) => {
    const file = path.join(LAUNCH, f);
    let plist = {};
    try { plist = JSON.parse(execFileSync("plutil", ["-convert", "json", "-o", "-", file], { encoding: "utf8" })); } catch (_) {}
    const label = plist.Label || f.replace(/\.plist$/, "");
    let cadence = "", kind = "service";
    if (plist.StartInterval) { cadence = "every " + Math.round(plist.StartInterval / 60) + " min"; kind = "automation"; }
    else if (plist.StartCalendarInterval) {
      const c = Array.isArray(plist.StartCalendarInterval) ? plist.StartCalendarInterval[0] : plist.StartCalendarInterval;
      cadence = "daily " + String(c.Hour ?? 0).padStart(2, "0") + ":" + String(c.Minute ?? 0).padStart(2, "0"); kind = "automation";
    } else if (plist.RunAtLoad) cadence = "at load / service";
    const on = running.includes("\t" + label) || running.includes(label);
    return { label, cadence, on, kind, file };
  }).sort((a, b) => (a.kind === b.kind ? a.label.localeCompare(b.label) : a.kind.localeCompare(b.kind)));
}

// ---------- overview ----------
function overview() {
  const acc = []; walkJsonl(PROJECTS, acc, 0);
  return {
    sessions: acc.length,
    vaultSessions: countDir(path.join(VAULT, "10-Sessions"), ".md"),
    projects: (() => { try { return fs.readdirSync(path.join(VAULT, "20-Projects"), { withFileTypes: true }).filter((e) => e.isDirectory()).length; } catch (_) { return 0; } })(),
    notes: countDir(path.join(VAULT, "30-Knowledge"), ".md"),
    repos: (() => { try { return fs.readdirSync(CODE, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith(".")).length; } catch (_) { return 0; } })(),
    skills: (() => { try { return fs.readdirSync(SKILLS, { withFileTypes: true }).filter((e) => e.isDirectory()).length; } catch (_) { return 0; } })(),
    memories: (() => { try { return fs.readdirSync(MEMDIR).filter((f) => f.endsWith(".md") && f !== "MEMORY.md").length; } catch (_) { return 0; } })(),
    routines: listRoutines().length,
  };
}

// ---------- connections (MCP servers = agent connectors) ----------
function listConnections() {
  const seen = {};
  const add = (name, scope, cfg) => {
    if (!name) return;
    const t = cfg && (cfg.type || (cfg.url ? "http/sse" : cfg.command ? "stdio" : "")) || "";
    const key = name;
    if (!seen[key]) seen[key] = { name, scope, transport: t, target: (cfg && (cfg.url || cfg.command)) || "" };
  };
  try {
    const j = JSON.parse(fs.readFileSync(path.join(HOME, ".claude.json"), "utf8"));
    Object.entries(j.mcpServers || {}).forEach(([n, c]) => add(n, "global", c));
    Object.entries(j.projects || {}).forEach(([proj, v]) => Object.entries((v && v.mcpServers) || {}).forEach(([n, c]) => add(n, "project:" + path.basename(proj), c)));
  } catch (_) {}
  try {
    const d = JSON.parse(fs.readFileSync(path.join(HOME, "Library/Application Support/Claude/claude_desktop_config.json"), "utf8"));
    Object.entries(d.mcpServers || {}).forEach(([n, c]) => add(n, "desktop", c));
  } catch (_) {}
  return Object.values(seen).sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- this machine ----------
function machineStats() {
  const la = os.loadavg(), cpus = os.cpus().length;
  return {
    host: os.hostname(), platform: os.platform() + " " + os.release(), arch: os.arch(),
    cpus, load: la.map((x) => +(x).toFixed(2)), loadPct: Math.min(100, Math.round((la[0] / cpus) * 100)),
    totalmem: os.totalmem(), freemem: os.freemem(), memPct: Math.round((1 - os.freemem() / os.totalmem()) * 100),
    uptime: os.uptime(),
  };
}

// ---------- branches (lazy git over recent repos, timeout-guarded) ----------
function listBranches(limit) {
  const repos = listRepos().slice(0, limit || 14);
  return repos.map((r) => {
    return cached("br:" + r.path, r.mtime, () => {
      const o = { name: r.name, path: r.path };
      try { o.branch = execFileSync("git", ["-C", r.path, "branch", "--show-current"], { encoding: "utf8", timeout: 1500 }).trim(); } catch (_) { o.branch = null; }
      if (o.branch != null && o.branch !== "") {
        try { o.last = execFileSync("git", ["-C", r.path, "log", "-1", "--format=%s · %cr"], { encoding: "utf8", timeout: 1500 }).trim(); } catch (_) {}
        try { o.dirty = execFileSync("git", ["-C", r.path, "status", "--porcelain"], { encoding: "utf8", timeout: 1500 }).split("\n").filter(Boolean).length; } catch (_) {}
      }
      return o;
    });
  }).filter((b) => b.branch); // only real git repos
}

// ---------- file explorer / viewer (VS Code-ish) ----------
function listFiles(p) {
  const dir = p ? path.resolve(p) : CODE;
  if (!underHome(dir)) return { error: "outside home" };
  let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return { error: String(e.message || e) }; }
  const items = ents.filter((e) => !e.name.startsWith(".") || e.name === ".claude").map((e) => {
    const fp = path.join(dir, e.name); let m = 0, size = 0;
    try { const st = fs.statSync(fp); m = st.mtimeMs; size = st.size; } catch (_) {}
    return { name: e.name, path: fp, dir: e.isDirectory(), mtime: m, size };
  }).sort((a, b) => (a.dir !== b.dir ? (a.dir ? -1 : 1) : a.name.localeCompare(b.name)));
  return { dir, parent: path.dirname(dir), items: items.slice(0, 400) };
}
function readFile(p) {
  const f = path.resolve(p || "");
  if (!underHome(f)) return { error: "outside home" };
  let st; try { st = fs.statSync(f); } catch (e) { return { error: "not found" }; }
  if (st.isDirectory()) return { error: "is a directory" };
  if (st.size > 600000) return { path: f, content: "(file too large to preview — " + (st.size / 1e6).toFixed(1) + "MB)", lines: 0, big: true };
  let buf; try { buf = fs.readFileSync(f); } catch (e) { return { error: String(e.message || e) }; }
  if (buf.includes(0)) return { path: f, content: "(binary file)", lines: 0, binary: true };
  const content = buf.toString("utf8").slice(0, 200000);
  return { path: f, name: path.basename(f), content, lines: content.split("\n").length, ext: path.extname(f).slice(1) };
}

// ---------- global search ----------
function search(q) {
  q = (q || "").toLowerCase().trim(); if (q.length < 2) return [];
  const out = [];
  listSessions(150).forEach((s) => { if ((s.title || "").toLowerCase().includes(q) || (s.project || "").toLowerCase().includes(q)) out.push({ kind: "session", title: s.title, sub: s.project, ref: s.id }); });
  listRepos().forEach((r) => { if (r.name.toLowerCase().includes(q)) out.push({ kind: "repo", title: r.name, sub: "repo", ref: r.name }); });
  listProjects(120).forEach((p) => { if (p.name.toLowerCase().includes(q)) out.push({ kind: "project", title: p.name, sub: "vault project", ref: p.name }); });
  listMemory().forEach((m) => { if ((m.name + " " + (m.description || "")).toLowerCase().includes(q)) out.push({ kind: "memory", title: m.name, sub: "memory", ref: m.path }); });
  listSkills().forEach((s) => { if ((s.name + " " + (s.description || "")).toLowerCase().includes(q)) out.push({ kind: "skill", title: "/" + s.name, sub: "skill", ref: s.path }); });
  recentNotes("10-Sessions", 200).concat(recentNotes("30-Knowledge", 200)).forEach((n) => { if (n.name.toLowerCase().includes(q)) out.push({ kind: "note", title: n.name, sub: "vault note", ref: n.path }); });
  return out.slice(0, 60);
}

// ---------- git diff (stat) ----------
function gitDiff(name) {
  const p = path.join(CODE, name);
  if (!safeUnder(CODE, p)) return { error: "bad repo" };
  const o = { name, path: p };
  try { o.stat = execFileSync("git", ["-C", p, "diff", "--stat", "--stat-width=60"], { encoding: "utf8", timeout: 2500 }).trim(); } catch (e) { o.stat = ""; }
  try { o.staged = execFileSync("git", ["-C", p, "diff", "--cached", "--stat", "--stat-width=60"], { encoding: "utf8", timeout: 2500 }).trim(); } catch (_) {}
  try { o.status = execFileSync("git", ["-C", p, "status", "--porcelain"], { encoding: "utf8", timeout: 2500 }).trim().split("\n").filter(Boolean).slice(0, 40); } catch (_) {}
  return o;
}

// ---------- todos (tasks/todo.md across repos) ----------
function listTodos() {
  const out = [];
  let ents = []; try { ents = fs.readdirSync(CODE, { withFileTypes: true }); } catch (_) {}
  ents.filter((e) => e.isDirectory() && !e.name.startsWith(".")).forEach((e) => {
    for (const rel of ["tasks/todo.md", "TODO.md", "todo.md"]) {
      const f = path.join(CODE, e.name, rel);
      let st; try { st = fs.statSync(f); } catch (_) { continue; }
      let open = 0, done = 0, first = "";
      try { const t = fs.readFileSync(f, "utf8"); open = (t.match(/^\s*- \[ \]/gm) || []).length; done = (t.match(/^\s*- \[x\]/gmi) || []).length; first = readFirstLine(f); } catch (_) {}
      out.push({ repo: e.name, path: f, mtime: st.mtimeMs, open, done, title: first });
      break;
    }
  });
  return out.sort((a, b) => b.mtime - a.mtime).slice(0, 40);
}

// ---------- agents council (~/.claude/agents) ----------
function listAgents() {
  const dirs = [path.join(CLAUDE, "agents"), path.join(CODE, "atlas/.claude/agents")];
  const out = [];
  dirs.forEach((d, di) => {
    let ents = []; try { ents = fs.readdirSync(d); } catch (_) {}
    ents.filter((f) => f.endsWith(".md")).forEach((f) => {
      const fm = frontmatter(path.join(d, f));
      out.push({ name: fm.name || f.replace(/\.md$/, ""), description: (fm.description || "").slice(0, 160), model: fm.model || "", tools: fm.tools || "", scope: di ? "workspace" : "global", path: path.join(d, f) });
    });
  });
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- settings / manage ----------
function readSettings() {
  const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return {}; } };
  const s = read(path.join(CLAUDE, "settings.json")), l = read(path.join(CLAUDE, "settings.local.json"));
  const hookEvents = Object.keys(s.hooks || {}).concat(Object.keys(l.hooks || {}));
  const allow = ((s.permissions && s.permissions.allow) || []).concat((l.permissions && l.permissions.allow) || []);
  return {
    hooks: [...new Set(hookEvents)],
    plugins: Object.keys(s.enabledPlugins || l.enabledPlugins || {}),
    marketplaces: Object.keys(s.extraKnownMarketplaces || {}),
    permissionsAllow: allow.length,
    env: Object.keys(s.env || {}),
    effort: s.effortLevel || l.effortLevel || "",
    files: [path.join(CLAUDE, "settings.json"), path.join(CLAUDE, "settings.local.json")].filter(fs.existsSync),
  };
}

// ---------- tunnels (cloudflared ingress, if any) ----------
function listTunnels() {
  const dir = path.join(HOME, ".cloudflared");
  const files = [];
  try { (function w(d, depth) { if (depth > 2) return; fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const p = path.join(d, e.name); if (e.isDirectory()) w(p, depth + 1); else if (/\.ya?ml$/.test(e.name)) files.push(p); }); })(dir, 0); } catch (_) { return []; }
  const out = [], seen = {};
  files.forEach((cf) => { let txt = ""; try { txt = fs.readFileSync(cf, "utf8"); } catch (_) { return; } const re = /hostname:\s*(\S+)[\s\S]*?service:\s*https?:\/\/(?:127\.0\.0\.1|localhost):(\d+)/g; let m; while ((m = re.exec(txt))) { if (!seen[m[1]]) { seen[m[1]] = 1; out.push({ host: m[1], port: +m[2], url: "https://" + m[1] }); } } });
  return out;
}

// ---------- cloud routines (~/.claude/scheduled-tasks) ----------
function listScheduled() {
  const dir = path.join(CLAUDE, "scheduled-tasks");
  let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) {}
  return ents.filter((e) => e.isDirectory()).map((e) => {
    const md = path.join(dir, e.name, "SKILL.md");
    const fm = fs.existsSync(md) ? frontmatter(md) : {};
    let m = 0; try { m = fs.statSync(md).mtimeMs; } catch (_) {}
    return { name: fm.name || e.name, description: (fm.description || "").slice(0, 140), mtime: m, path: path.join(dir, e.name) };
  }).sort((a, b) => b.mtime - a.mtime);
}

// ---------- activity heatmap (sessions per day) ----------
function heatmap() {
  const acc = []; walkJsonl(PROJECTS, acc, 0);
  const days = {}; const now = Date.now(), span = 112 * 86400000;
  acc.forEach((f) => { if (now - f.m > span) return; const d = new Date(f.m); const k = d.toISOString().slice(0, 10); days[k] = (days[k] || 0) + 1; });
  return days;
}

// ---------- PRs (gh) + worktrees (git) — lazy per repo ----------
function listPRs(name) {
  const p = path.join(CODE, name); if (!safeUnder(CODE, p)) return [];
  try { return JSON.parse(execFileSync("gh", ["pr", "list", "--json", "number,title,state,headRefName,isDraft,author", "--limit", "20"], { cwd: p, encoding: "utf8", timeout: 6000 })); } catch (_) { return []; }
}
function listWorktrees(name) {
  const p = path.join(CODE, name); if (!safeUnder(CODE, p)) return [];
  let out = ""; try { out = execFileSync("git", ["-C", p, "worktree", "list", "--porcelain"], { encoding: "utf8", timeout: 2500 }); } catch (_) { return []; }
  const wts = []; let cur = {};
  out.split("\n").forEach((ln) => {
    if (ln.startsWith("worktree ")) { if (cur.path) wts.push(cur); cur = { path: ln.slice(9) }; }
    else if (ln.startsWith("branch ")) cur.branch = ln.slice(7).replace("refs/heads/", "");
    else if (ln.startsWith("HEAD ")) cur.head = ln.slice(5, 12);
    else if (ln === "detached") cur.branch = "(detached)";
  });
  if (cur.path) wts.push(cur);
  return wts.map((w) => ({ ...w, name: path.basename(w.path) }));
}

// ---------- rtk token-killer savings ----------
function rtkGain() {
  try { return { text: execFileSync("rtk", ["gain"], { encoding: "utf8", timeout: 3000 }).replace(/\x1b\[[0-9;]*m/g, "").slice(0, 1200) }; } catch (e) { return { text: "", error: "rtk unavailable" }; }
}

// ---------- layout persistence ----------
function getLayout() { try { return JSON.parse(fs.readFileSync(LAYOUT, "utf8")); } catch (_) { return null; } }
function setLayout(obj) { fs.writeFileSync(LAYOUT, JSON.stringify(obj, null, 2)); return true; }

// ---------- gated actions ----------
const shq = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'"; // single-quote for shell
function termRun(cmd, cb) { // run a command in a new Terminal window
  const script = `tell application "Terminal"\nactivate\ndo script ${JSON.stringify(cmd)}\nend tell`;
  execFile("osascript", ["-e", script], (e) => cb(e ? { ok: false, error: String(e.message || e) } : { ok: true }));
}
function runAction(a, cb) {
  const t = a.type;
  const ok = (cmd, args) => execFile(cmd, args, (e) => cb(e ? { ok: false, error: String(e.message || e) } : { ok: true }));
  try {
    if (t === "terminal") { const p = a.path || HOME; if (!underHome(p)) return cb({ ok: false, error: "path outside home" }); return ok("open", ["-a", "Terminal", p]); }
    if (t === "finder" || t === "reveal") { if (!underHome(a.path)) return cb({ ok: false, error: "path outside home" }); return ok("open", ["-R", a.path]); }
    if (t === "vscode") { if (!underHome(a.path)) return cb({ ok: false, error: "path outside home" }); return ok("open", ["-a", "Visual Studio Code", a.path]); }
    if (t === "obsidian") { if (!underHome(a.path) || !safeUnder(VAULT, a.path)) return cb({ ok: false, error: "not a vault path" }); return ok("open", ["obsidian://open?path=" + encodeURIComponent(a.path)]); }
    if (t === "open") { if (!underHome(a.path)) return cb({ ok: false, error: "path outside home" }); return ok("open", [a.path]); }
    if (t === "runRoutine") {
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]{2,80}$/.test(a.label || "")) return cb({ ok: false, error: "bad label" });
      return ok("launchctl", ["kickstart", "-k", `gui/${UID}/${a.label}`]);
    }
    // ---- Claude Code: start a new session / resume one, in a real Terminal ----
    if (t === "claude") {
      const p = a.path || HOME; if (!underHome(p)) return cb({ ok: false, error: "path outside home" });
      return termRun(`cd ${shq(p)} && claude`, cb);
    }
    if (t === "resume") {
      const p = a.path || HOME; if (!underHome(p)) return cb({ ok: false, error: "path outside home" });
      if (!/^[A-Za-z0-9-]{6,40}$/.test(a.id || "")) return cb({ ok: false, error: "bad session id" });
      return termRun(`cd ${shq(p)} && claude --resume ${a.id}`, cb);
    }
    cb({ ok: false, error: "unknown action" });
  } catch (e) { cb({ ok: false, error: String(e) }); }
}

// ---------- static ----------
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
function serveStatic(req, res) {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/landing.html";
  if (p === "/app") p = "/index.html";
  const file = path.join(PUBLIC, p);
  if (!safeUnder(PUBLIC, file) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache, no-store, must-revalidate" });
  const stream = fs.createReadStream(file);
  stream.on("error", (e) => { try { res.destroy(); } catch (_) {} console.error("static read error", file, e.message); });
  stream.pipe(res);
}

// ---------- demo mode (DEMO=1): synthetic data, no disk reads ----------
function demoFor(pathname, q) {
  if (!DEMO) return undefined;
  const now = Date.now(), h = 3600e3;
  const S = (id, t, p, m, c, ago) => ({ id: "demo-" + id, title: t, project: p, model: m, count: c, end: new Date(now - ago).toISOString(), mtime: now - ago, cwd: "/Users/you/Code/" + p, file: "/demo/" + id + ".jsonl", size: 40000 + c * 800 });
  const sessions = [
    S("s1", "Add dark-mode toggle to settings", "my-app", "opus-4-7", 84, 0.4 * h),
    S("s2", "Fix flaky checkout test", "my-app", "sonnet-4-6", 52, 2 * h),
    S("s3", "Design the onboarding flow", "marketing-site", "opus-4-7", 121, 5 * h),
    S("s4", "Migrate API to TypeScript", "api-server", "sonnet-4-6", 210, 26 * h),
    S("s5", "Write release notes for v2", "my-app", "haiku-4-5", 18, 30 * h),
    S("s6", "Refactor auth middleware", "api-server", "opus-4-7", 96, 50 * h),
    S("s7", "Add charts to the dashboard", "dashboard", "sonnet-4-6", 73, 74 * h),
    S("s8", "Investigate memory leak", "api-server", "opus-4-7", 140, 100 * h),
    S("s9", "Set up CI pipeline", "infra", "sonnet-4-6", 44, 150 * h),
    S("s10", "Polish the landing page", "marketing-site", "haiku-4-5", 31, 200 * h),
  ];
  const repos = ["my-app", "api-server", "dashboard", "marketing-site", "infra", "cli-tools", "docs", "playground"].map((n, i) => ({ name: n, path: "/Users/you/Code/" + n, mtime: now - i * 12 * h }));
  const branches = repos.slice(0, 6).map((r, i) => ({ name: r.name, path: r.path, branch: i % 3 ? "main" : "feat/" + ["dark-mode", "ts-migration", "ci"][i % 3], last: "commit · " + (i + 1) + "h ago", dirty: i % 2 ? i : 0 }));
  const mem = [
    { id: "m1", name: "Prefer small PRs", type: "feedback", description: "Ship small, reviewable changes.", links: ["m2"], path: "/demo/m1.md" },
    { id: "m2", name: "Stack: TS + Vite + Postgres", type: "project", description: "Default stack for new services.", links: ["m1", "m3"], path: "/demo/m2.md" },
    { id: "m3", name: "Run tests before commit", type: "feedback", description: "Always green before pushing.", links: ["m2"], path: "/demo/m3.md" },
    { id: "m4", name: "Who I am", type: "user", description: "Solo dev shipping a SaaS.", links: ["m2"], path: "/demo/m4.md" },
    { id: "m5", name: "Deploy via GitHub Actions", type: "reference", description: "CI deploys on tag.", links: ["m2"], path: "/demo/m5.md" },
    { id: "m6", name: "Design tokens", type: "reference", description: "Use the shared token set.", links: ["m1"], path: "/demo/m6.md" },
  ];
  const map = {
    "/api/overview": () => ({ sessions: sessions.length, vaultSessions: 0, projects: repos.length, notes: 0, repos: repos.length, skills: 9, memories: mem.length, routines: 5 }),
    "/api/sessions": () => sessions,
    "/api/repos": () => repos,
    "/api/branches": () => branches,
    "/api/memory": () => mem,
    "/api/skills": () => ["build", "review", "test", "ship", "investigate", "refactor", "document", "plan", "design"].map((n) => ({ name: n, description: "A reusable agent move for " + n + ".", path: "/demo/skills/" + n })),
    "/api/routines": () => [
      { label: "com.you.session-capture", cadence: "every 15 min", on: true, kind: "automation", file: "" },
      { label: "com.you.nightly-backup", cadence: "daily 02:00", on: true, kind: "automation", file: "" },
      { label: "com.you.dev-server", cadence: "at load / service", on: true, kind: "service", file: "" },
      { label: "com.you.weekly-report", cadence: "daily 09:00", on: false, kind: "automation", file: "" },
    ],
    "/api/projects": () => repos.map((r) => ({ name: r.name, path: r.path, mtime: r.mtime, title: r.name + " — project notes", hasIndex: true })),
    "/api/agents": () => [
      { name: "code-reviewer", description: "Reviews diffs for correctness and clarity.", model: "sonnet", tools: "", scope: "global", path: "/demo/agents/code-reviewer.md" },
      { name: "test-writer", description: "Writes and fixes tests.", model: "sonnet", tools: "", scope: "global", path: "/demo/agents/test-writer.md" },
      { name: "architect", description: "Plans larger changes.", model: "opus", tools: "", scope: "global", path: "/demo/agents/architect.md" },
    ],
    "/api/settings": () => ({ hooks: ["SessionStart", "PreToolUse", "PostToolUse"], plugins: ["example-plugin"], marketplaces: [], permissionsAllow: 12, env: ["EDITOR"], effort: "high", files: [] }),
    "/api/tunnels": () => [],
    "/api/scheduled": () => [{ name: "daily-digest", description: "Summarize yesterday's work.", mtime: now, path: "" }, { name: "inbox-triage", description: "Triage new issues each morning.", mtime: now, path: "" }],
    "/api/heatmap": () => { const d = {}; for (let i = 0; i < 80; i++) { if (Math.random() > 0.4) { const dt = new Date(now - i * 86400e3); d[dt.toISOString().slice(0, 10)] = 1 + Math.floor(Math.random() * 9); } } return d; },
    "/api/connections": () => [{ name: "github", scope: "global", transport: "stdio", target: "mcp-github" }, { name: "postgres", scope: "project:api-server", transport: "stdio", target: "mcp-postgres" }],
    "/api/machine": () => ({ host: "your-mac", platform: "darwin 24.0.0", arch: "arm64", cpus: 10, load: [1.2, 1.4, 1.1], loadPct: 14, totalmem: 17179869184, freemem: 6442450944, memPct: 62, uptime: 93600 }),
    "/api/todos": () => repos.slice(0, 4).map((r, i) => ({ repo: r.name, path: r.path + "/tasks/todo.md", mtime: now - i * h, open: 2 + i, done: 5 + i * 2, title: "Tasks for " + r.name })),
    "/api/vault": () => [],
    "/api/rtk": () => ({ text: "RTK savings (demo)\n  commands proxied: 1,284\n  tokens saved: ~2.1M\n  est. savings: 71%" }),
    "/api/session": () => ({ id: q.get("id"), meta: { cwd: "/Users/you/Code/my-app" }, messages: [{ role: "user", text: "Add a dark mode toggle to the settings page.", ts: "" }, { role: "assistant", text: "I'll add a theme toggle that persists to localStorage and flips a `data-theme` attribute. Starting with the settings component…", ts: "" }] }),
    "/api/search": () => { const term = (q.get("q") || "").toLowerCase(); return [...sessions.map((s) => ({ kind: "session", title: s.title, sub: s.project, ref: s.id })), ...repos.map((r) => ({ kind: "repo", title: r.name, sub: "repo", ref: r.name }))].filter((x) => x.title.toLowerCase().includes(term)).slice(0, 30); },
    "/api/files": () => ({ dir: "/Users/you/Code", parent: "/Users/you", items: repos.map((r) => ({ name: r.name, path: r.path, dir: true, mtime: r.mtime, size: 0 })) }),
    "/api/prs": () => [], "/api/worktrees": () => [], "/api/file": () => ({ name: "demo.txt", path: "/demo/demo.txt", content: "// demo file\nexport const hello = 'world';\n", lines: 2, ext: "ts" }), "/api/diff": () => ({ name: q.get("name"), path: "", stat: " src/app.ts | 12 +++++---\n 1 file changed", status: [] }),
  };
  return map[pathname] ? map[pathname]() : undefined;
}

// ---------- router ----------
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://localhost");
  const q = u.searchParams;
  const remote = isRemote(req);
  if (remote && !authed(req, u)) {
    if (u.pathname.startsWith("/api/")) return send(res, 401, { error: "unauthorized — append ?key=<token>" });
    res.writeHead(401, { "Content-Type": "text/html" });
    return res.end(`<body style="font-family:system-ui;background:#07080c;color:#aab0bf;display:grid;place-items:center;height:100vh;margin:0"><div style="text-align:center"><div style="font-size:40px">🔒</div><h2 style="color:#f4f5f8">FlightDeck is private</h2><p>Append your access key to the URL: <code style="color:#8b76ff">?key=…</code></p></div></body>`);
  }
  if (!u.pathname.startsWith("/api/")) return serveStatic(req, res);
  if (DEMO && u.pathname !== "/api/layout" && u.pathname !== "/api/action" && u.pathname !== "/api/ping") {
    try { const d = demoFor(u.pathname, q); if (d !== undefined) return send(res, 200, d); } catch (_) {}
  }
  try {
    switch (u.pathname) {
      case "/api/ping": return send(res, 200, { ok: 1, t: Date.now() });
      case "/api/overview": return send(res, 200, overview());
      case "/api/sessions": return send(res, 200, listSessions(+q.get("limit") || 120));
      case "/api/session": { const s = sessionTranscript(q.get("id")); return s ? send(res, 200, s) : send(res, 404, { error: "not found" }); }
      case "/api/repos": return send(res, 200, listRepos());
      case "/api/repo": { const r = repoDetail(q.get("name")); return r ? send(res, 200, r) : send(res, 404, { error: "not found" }); }
      case "/api/memory": return send(res, 200, listMemory());
      case "/api/skills": return send(res, 200, listSkills());
      case "/api/routines": return send(res, 200, listRoutines());
      case "/api/projects": return send(res, 200, listProjects(+q.get("limit") || 80));
      case "/api/connections": return send(res, 200, listConnections());
      case "/api/machine": return send(res, 200, machineStats());
      case "/api/branches": return send(res, 200, listBranches(+q.get("limit") || 14));
      case "/api/files": return send(res, 200, listFiles(q.get("path")));
      case "/api/file": return send(res, 200, readFile(q.get("path")));
      case "/api/search": return send(res, 200, search(q.get("q")));
      case "/api/diff": return send(res, 200, gitDiff(q.get("name")));
      case "/api/todos": return send(res, 200, listTodos());
      case "/api/agents": return send(res, 200, listAgents());
      case "/api/settings": return send(res, 200, readSettings());
      case "/api/tunnels": return send(res, 200, listTunnels());
      case "/api/scheduled": return send(res, 200, listScheduled());
      case "/api/heatmap": return send(res, 200, heatmap());
      case "/api/prs": return send(res, 200, listPRs(q.get("name")));
      case "/api/worktrees": return send(res, 200, listWorktrees(q.get("name")));
      case "/api/rtk": return send(res, 200, rtkGain());
      case "/api/vault": return send(res, 200, recentNotes(q.get("folder") || "10-Sessions", +q.get("limit") || 30));
      case "/api/layout":
        if (req.method === "POST") { let b = ""; req.on("data", (c) => b += c); req.on("end", () => { try { setLayout(JSON.parse(b)); send(res, 200, { ok: true }); } catch (e) { send(res, 400, { error: String(e) }); } }); return; }
        return send(res, 200, getLayout() || { contexts: {}, root: "root" });
      case "/api/action": {
        if (remote) return send(res, 403, { ok: false, error: "actions are local-only (disabled over the tunnel)" });
        let b = ""; req.on("data", (c) => b += c); req.on("end", () => { let a = {}; try { a = JSON.parse(b); } catch (_) {} runAction(a, (r) => send(res, r.ok ? 200 : 400, r)); }); return;
      }
      default: return send(res, 404, { error: "no route" });
    }
  } catch (e) { send(res, 500, { error: String(e && e.message || e) }); }
});

server.on("error", (e) => {
  if (e.code === "EADDRINUSE") { console.error(`Port ${PORT} already in use — FlightDeck is already running. Exiting.`); process.exit(1); }
  console.error("server error:", e); process.exit(1);
});
server.listen(PORT, "127.0.0.1", () => {
  console.log(`FlightDeck → http://localhost:${PORT}  (landing)`);
  console.log(`        http://localhost:${PORT}/app  (the canvas)`);
  console.log(`        remote access key: ${TOKEN}`);
  console.log(`        (localhost is exempt; tunnel needs ?key=<token>; actions stay local-only)`);
});
