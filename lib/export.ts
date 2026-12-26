import type { AgentRun, AuditEntry, EvalDatasetCase } from './types';

function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  // Guard against spreadsheet formula injection
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRunsCsv(runs: AgentRun[]) {
  const header = ['id', 'goal', 'agents', 'status', 'duration_ms', 'tokens', 'cost_usd', 'started_at', 'environment', 'language'];
  const rows = runs.map((r) =>
    [
      r.id,
      r.goal,
      r.agents.join(';'),
      r.status,
      r.durationMs,
      r.tokens,
      r.cost.toFixed(4),
      r.startedAt,
      r.environment,
      r.language,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  triggerDownload('ops-center-runs-synthetic.csv', [header.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8;');
}

export function exportRunsJson(runs: AgentRun[]) {
  const payload = {
    disclaimer: 'SYNTHETIC DEMO DATA — simulated agent runs, no live models',
    exportedAt: new Date().toISOString(),
    count: runs.length,
    runs,
  };
  triggerDownload('ops-center-runs-synthetic.json', JSON.stringify(payload, null, 2), 'application/json');
}

export function exportEvalCsv(cases: EvalDatasetCase[]) {
  const header = ['id', 'dataset', 'agent_id', 'language', 'prompt_summary', 'expected', 'score', 'passed', 'latency_ms', 'evaluated_at'];
  const rows = cases.map((c) =>
    [c.id, c.dataset, c.agentId, c.language, c.promptSummary, c.expected, c.score, c.passed, c.latencyMs, c.evaluatedAt]
      .map(escapeCsvCell)
      .join(',')
  );
  triggerDownload('ops-center-eval-synthetic.csv', [header.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8;');
}

export function exportAuditJson(entries: AuditEntry[]) {
  const payload = {
    disclaimer: 'SYNTHETIC DEMO DATA — simulated operator audit trail',
    exportedAt: new Date().toISOString(),
    count: entries.length,
    entries,
  };
  triggerDownload('ops-center-audit-synthetic.json', JSON.stringify(payload, null, 2), 'application/json');
}
