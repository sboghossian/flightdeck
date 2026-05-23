# FlightDeck — Component Catalog

FlightDeck is a canvas of **components** (widgets) you drag, resize, connect, nest, and arrange.
Every box below is a draggable component, grounded on your real local data.

Mix and match: drag any of them onto the canvas, resize, connect, and nest.

Legend: ✅ live in FlightDeck · 🔜 building this pass · 💡 catalog (real data exists, not yet wired) · 🎭 was mock-only in Helm, needs a real derivation

---

## 1. Fleet & sessions (Helm core)
- ✅ **Sessions** — recent Claude Code sessions (jsonl `aiTitle`, project, model, msg count)
- ✅ **Live / Active** — sessions touched in the last 3h, one-click resume (Cockpit "Watchtower")
- ✅ **Agents (by model)** — sessions grouped by Opus/Sonnet/Haiku
- ✅ **Fleet graph / Constellation** — sessions as nodes, linked by shared project, YOU at center
- 🔜 **Fleet board (kanban)** — sessions in lanes (Live / Today / This week / Older) — Helm cockpit
- 🔜 **Council (agent definitions)** — `~/.claude/agents/*.md` + workspace `.claude/agents/` (name, model, tools, description)
- 💡 **Sub-agents** — sub-agent spawns within a session (Cockpit)
- 💡 **Attention rail** — "needs you" triage above the fleet (Helm) → dirty repos + paused routines + idle sessions
- 💡 **Replay scrubber** — step backwards through a session's checkpoints (Helm/Cockpit)
- 💡 **PILOT card** — next best action suggestion (Cockpit)

## 2. Today / activity / inbox (Helm + Cockpit)
- ✅ **Today** — chronological timeline of today's sessions + notes
- ✅ **Inbox** — uncommitted git work needing triage (Helm inbox / Cockpit "needs-you")
- ✅ **Feed** (sidebar) — recent sessions + notes, draggable to pin
- 🔜 **Heatmap** — activity heatmap (sessions/day, last ~16 weeks) — Cockpit
- 🔜 **Stats grid** — streak, active days, peak hour, favorite model, week count — Cockpit
- 💡 **Activity feed** — live event stream (Cockpit)
- 💡 **Notifications** — desktop-style alerts (Cockpit "Now")
- 💡 **Greeting** — time-aware hello (Cockpit)

## 3. Code & repos (VS Code editor)
- ✅ **Files** — real file explorer, drill in, open file as a code-view tab
- ✅ **Repos** — `~/Documents/Code/*` with lazy git
- ✅ **Branches** — git branch / last commit / dirty count
- ✅ **Changes (diff)** — `git diff --stat` per dirty repo, as a tab
- ✅ **Search** — live global search (sessions/repos/vault/memory/skills)
- ✅ **Todos** — `tasks/todo.md` across repos (open/done counts)
- ✅ **Projects** — vault `20-Projects/`
- 🔜 **Worktrees** — `git worktree list` per repo (Helm worktrees, Cockpit gitdir parsing)
- 🔜 **Reviews / PRs** — `gh pr list` across repos with remotes (Helm review queue)
- 💡 **File code-view** — syntax-highlighted file (have plain code-view; add highlighting)
- 💡 **Plans** — plan files + RPI research/plan/implement docs

## 4. Knowledge / memory / brain
- ✅ **Memory** — `~/.claude/.../memory/*.md` (name, type, description)
- 🔜 **Memory graph** — node-link graph from `[[wikilinks]]` (Cockpit Obsidian graph energy)
- ✅ **Brain** — vault PARA breakdown + counts
- ✅ **Skills** — `~/.claude/skills/*/SKILL.md` library
- 💡 **Prompts** — prompt library / last-prompt entries (Cockpit)
- 💡 **Obsidian vault graph** — full d3-force vault graph (Cockpit, 28k nodes — needs LOD)
- 💡 **CLAUDE.md stack** — the cascade of CLAUDE.md files in scope (Cockpit)
- 💡 **Chat** — claude.ai conversations from `claude-data-export/` (Cockpit)
- 💡 **Tutorial / Recommendations** — "you ran /qa 4× — try…" cards (Cockpit)

## 5. Cost & tokens
- ✅ **Usage** — model mix + transcript volume (honest proxy)
- 💡 **Tokens** — real token burn + sparkline (parse jsonl `usage`) (Cockpit)
- 💡 **Cost detail** — $/hr, cache-hit rate, cost-by-tool, budget caps, daily-cap warning (Cockpit)
- 💡 **Context fill** — context-window fill gauge per session (Cockpit/Helm)
- 🔜 **RTK savings** — `rtk gain` token-killer analytics
- 💡 **Tool histogram / tool decisions** — which tools, how often, accept/deny (Cockpit)

## 6. Automation & agents
- ✅ **Routines** — your launchd agents (cadence + live state, run now)
- 🔜 **Scheduled (cloud)** — `~/.claude/scheduled-tasks/*/SKILL.md` (name, cadence hint, run)
- ✅ **Approvals** — paused automations / your human gate
- 💡 **Approve + revert** — pending actions w/ pre-action fs snapshot + sha256 revert (Cockpit/LeCun)
- 💡 **Watchtower** — every session touched in the last hour, color-coded (≈ Live)

## 7. System & infra (Cockpit "Mac" + Helm "Machines")
- ✅ **Machine** — this Mac: CPU load, memory, cores, uptime + mesh note
- 🔜 **Tunnels** — cloudflared ingress hostnames (subdomain → local port)
- ✅ **Connectors** — MCP servers (`~/.claude.json`, desktop config)
- 🔜 **Settings / Manage** — `~/.claude/settings.json`: hooks, MCP, plugins, permissions, marketplaces
- 💡 **Mac health detail** — disk, battery (cycles/health), network rx/tx, Bluetooth battery (Cockpit)
- 💡 **App time today** — per-app focus tracker + hourly bars (Cockpit)
- 💡 **Machines mesh** — both Macs over Tailscale, sync health (Helm)
- 💡 **Disk usage** — `~/.claude` + repos disk footprint (Cockpit Config)

## 8. Canvas primitives & meta
- ✅ **Note** — editable sticky
- ✅ **Overview** — the big counts
- ✅ **Typed connectors** — handoff / forked / inspires / depends / remembers / link (drag a node's ◦)
- ✅ **Tabs** — VS Code-style; double-click a card → its own canvas; `+` = new Claude session / canvas
- ✅ **Nested canvases** — maps inside maps, breadcrumb
- 🔜 **Live layer / roamers** — real routines drift across the canvas; active sessions pulse (the live Helm FlightDeck)
- 🔜 **⌘K command palette** — search everything + run actions
- 💡 **Group / frame** — box several nodes into a labeled frame
- 💡 **Layout presets** — saved named arrangements (Cockpit drag-reorder presets)
- 💡 **Themes** — auto / dark / light / high-contrast AA+ (Cockpit)
- 💡 **Help (?)** — plain-language explanation of every component + its data source (Cockpit)
- 💡 **Web embed** — iframe any local dashboard (roadmap, brain-viz) as a node

---

## How customization works
- **Add**: drag a component from the sidebar onto the canvas (or click it).
- **Arrange**: move / resize / rename / delete; drag a node's `◦` port onto another to wire a typed connector.
- **Drill**: double-click a card to open it as a tab — its own full, nested canvas.
- **Persist**: every layout (+ tabs + nested maps) is saved to `data/layout.json`.
- **Act**: open in VS Code / Obsidian / Terminal, run a routine, start or resume a Claude session — all human-gated, local-only.

Each component is just a `type` in `public/atlas.js` (`renderWidget`) backed by a `/api/*` reader in `server.js`.
To add one: register it in `PALETTE`, give it an `ICON`/`COLOR`, write its `w<Name>()` renderer, and (if it needs data) a tiny zero-dep endpoint.
