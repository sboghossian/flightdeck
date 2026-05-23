# FlightDeck ⎈

**An open-source command deck for your Claude Code fleet.**
Plug in your `~/.claude` and see every session, agent, routine, skill, repo, and memory
on one live, customizable canvas. Local-first. Zero dependencies. Light by default.

![FlightDeck canvas](docs/screenshot-canvas.png)

---

## Why

Claude Code writes a ton of state to disk — sessions, token usage, memory, skills,
sub-agents — that the CLI never shows you. FlightDeck reads it (plus your repos, git
branches, and launchd jobs) and lays it out on one infinite canvas you arrange yourself.
Part mission-control, part editor, part second brain.

## Quick start

```bash
git clone https://github.com/sboghossian/flightdeck
cd flightdeck
node server.js          # Node ≥ 18, no npm install needed
# open http://localhost:8787
```

That's it. It reads **your** machine: `~/.claude/projects` (sessions), `~/.claude/skills`,
`~/.claude/agents`, your launchd agents, and `~/Documents/Code` (repos + git). Nothing is
uploaded — the server binds to `127.0.0.1` only.

**Just want to look first?** Run the demo with fake data:

```bash
npm run demo            # or: DEMO=1 node server.js
```

## What you get

A canvas of **drag-and-drop components** — add them from the left rail, move/resize/rename,
connect them with typed links, and double-click any card to open it as its own nested tab.

| Component | Reads |
|---|---|
| **Fleet board** | your Claude sessions as a kanban (Live / Today / This week / Older) |
| **Live** | sessions active in the last 3h — resume any in one click |
| **Constellation** | sessions as a live graph, linked by project |
| **Models / Council** | sessions by model · your `~/.claude/agents` definitions |
| **Today / Heatmap / Stats** | timeline · activity heatmap · streak & favorite model |
| **Files / Repos / Branches / Changes / Worktrees / Reviews** | file explorer · repos · git branch/diff · `gh` PRs |
| **Memory / Brain graph** | your memory files + a force-directed graph of their `[[links]]` |
| **Skills / Routines / Scheduled** | your skill library · launchd & cloud routines (run now) |
| **Connectors / Machine / Tunnels / Manage / Usage** | MCP servers · live Mac stats · cloudflared ingress · settings.json · model mix |
| **Search · ⌘K · Web embed · Notes** | global search · command palette · embed any local dashboard · sticky notes |

![Dark mode](docs/screenshot-dark.png)

## Use it like an editor

- **Tabs** — double-click a session/repo to open it as a tab (its own canvas; maps inside maps).
- **`+`** — start a new Claude Code session in any repo, straight from the canvas.
- **Resume** — every session card can resume itself (`claude --resume`) in a terminal.
- **Act** — open in VS Code / Obsidian / Terminal, reveal in Finder, run a routine — all human-gated.
- **Theme** — light by default; toggle dark in the top bar (`☾`). `⌘K` opens the command palette.
- Everything you arrange is saved locally to `data/layout.json`.

## Configuration (all optional)

| Env var | Default | What |
|---|---|---|
| `PORT` | `8787` | port to serve on |
| `FD_CODE` | `~/Documents/Code` | where your repos live |
| `FD_VAULT` | auto-detect | path to an Obsidian vault (enables Brain / Projects widgets) |
| `FD_MEMORY` | `~/.claude/projects/<home>/memory` | your Claude memory dir |
| `DEMO` | off | `DEMO=1` serves synthetic sample data |

## Privacy & safety

- **Local-only.** Binds to `127.0.0.1`. Your data never leaves your machine.
- **Read-first.** The only side-effecting endpoint is `/api/action`, whitelisted to
  `terminal / finder / vscode / obsidian / open / runRoutine / claude / resume`, every path
  validated under `$HOME`, and anything that *executes* is confirmed in the UI first.
- **Optional remote.** If you put it behind a tunnel, a token gate kicks in for non-localhost
  requests and **actions are blocked remotely** (read-only).

## Architecture

Zero npm dependencies — just Node's stdlib. `server.js` reads your files and exposes a tiny
JSON API; `public/app.js` is the canvas engine (widgets, tabs, nested maps, connectors, the
live layer); `public/app.css` is the theme. See [COMPONENTS.md](COMPONENTS.md) for the full
catalog and how to add your own component.

## License

MIT © Stephane Boghossian. PRs welcome.
