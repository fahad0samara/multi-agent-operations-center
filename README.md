# Multi-Agent Operations Center

> **SYNTHETIC DEMO DATA DISCLAIMER**
> This application displays **100% synthetic, deterministic simulated data** generated locally in the browser using a seeded PRNG (`Mulberry32`). There are **no live LLM calls, no API keys, no external backends, and no real agent executions**. Operator actions (approvals, rejections, edits, and simulated runs) are persisted locally in `localStorage` and can be reset at any time from the Export menu or `Cmd-K` command palette.

## Architecture Overview

Built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **lucide-react**, and **motion/react** (`reducedMotion="user"`). All charts and the 10-agent orchestration DAG are rendered as crisp, responsive custom SVGs with zero runtime telemetry dependencies.

```
app/
  layout.tsx        # Fonts (Plus Jakarta Sans, JetBrains Mono, IBM Plex Sans Arabic) & metadata
  globals.css       # Dark ops design tokens, reduced-motion-safe SVG edge animations
  page.tsx          # Entry route mounting OpsCenterApp
lib/
  types.ts          # Domain TypeScript contracts for agents, DAG, runs, spans, evals, approvals
  seed-data.ts      # Deterministic Mulberry32 seed generator (10 agents, 17 edges, 24 runs, evals, 14d metrics)
  i18n.ts           # Complete English / Arabic RTL dictionary
  export.ts         # Formula-safe CSV & JSON download utilities
components/
  OpsCenterProvider.tsx  # Shared state, cross-filters, localStorage persistence, live simulation engine
  OpsShell.tsx           # Persistent amber banner, sidebar, mobile drawer, Cmd-K trigger, cross-filter bar
  AgentGraph.tsx         # Interactive 10-agent SVG DAG (hierarchical/radial, zoom/pan, animated dashes)
  AgentDrawer.tsx        # Slide-over inspector (tools, system prompt summary, metrics, recent runs)
  RunDetailDrawer.tsx    # Slide-over step timeline / Gantt chart with Jump-to-Trace action
  CommandPalette.tsx     # Keyboard-driven Cmd-K / Ctrl-K launcher
  StatusPill.tsx         # Accessible icon + text semantic indicators
  charts/
    Sparkline.tsx        # Full-width gradient sparklines for the 4-across KPI strip
    Charts.tsx           # Cost/Latency combo, Spend attribution, p50/p95/p99 lines, Token mix, Budget gauge, Eval radar
  views/
    OverviewView.tsx     # 104px KPI strip, min 460px hero DAG, live run feed, approval preview, cost/latency chart
    GraphView.tsx        # Expanded 540px DAG + clickable fleet index table
    RunsView.tsx         # Filterable runs ledger with search & CSV/JSON export
    TracesView.tsx       # Span waterfall (LLM / tool / retrieval) with error highlighting & JSON detail
    EvaluationView.tsx   # Regression alerts, 4-axis radar, grouped score bars, dataset results table
    ApprovalsView.tsx    # SLA countdown cards, working Approve / Reject / Edit actions, persistent audit log
    CostLatencyView.tsx  # Stacked spend bars (agent/model), latency percentiles, token mix, interactive budget gauge
    SimulateView.tsx     # Live local simulation engine animating DAG + step ticker + trace waterfall
```

## Modules

1. **Overview**: Compact 4-across KPI strip (`Active Runs`, `Success Rate`, `p95 Latency`, `Cost Today`), hero interactive agent DAG above the fold, live run feed, approval queue preview, and 14-day cost/latency chart.
2. **Agent Graph**: Interactive directed acyclic graph of 10 specialized agents (`Orchestrator`, `Planner`, `Researcher`, `Arabic NLP`, `GeoAI`, `Data Analyst`, `Coder`, `Writer`, `Reviewer`, `Safety`) with hierarchical/radial layout toggle, zoom/pan, animated flow dashes, throughput labels, and node inspector drawer.
3. **Runs**: Cross-filterable execution table with search, status/agent/date filters, CSV/JSON export, and click-through step timeline / Gantt drawer.
4. **Traces**: Run-selectable span waterfall separating `LLM`, `Tool`, and `Retrieval` spans with error highlighting and expandable structured payload detail panels.
5. **Evaluation**: Multi-dimensional quality scores (`Accuracy`, `Groundedness`, `Safety`, `Arabic Fluency`) rendered as an interactive comparison radar and grouped bars, regression alerts, and eval dataset results with CSV export.
6. **Human Approval Queue**: Risk-labeled approval cards with live SLA countdowns, working `Approve` / `Reject` / `Edit & Approve` flows that mutate run status and append to a persistent Audit Log (exportable as JSON).
7. **Cost & Latency**: Spend attribution stacked bars toggled by agent or model, `p50`/`p95`/`p99` latency curves, 14-day token mix, and an interactive daily budget gauge with 75%/90% threshold alerts.
8. **Simulate Run**: Pick a goal template and outcome profile (`Nominal`, `Approval Gate`, `Tool Failure`), choose playback speed (`1x`/`2x`/`4x`), watch live execution animate across the DAG, step ticker, and trace waterfall, and inspect the resulting run directly in `Runs`, `Traces`, and `Approvals`.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Press `⌘K` (or `Ctrl+K`) to jump across modules, agents, runs, exports, and English/Arabic RTL mode.
