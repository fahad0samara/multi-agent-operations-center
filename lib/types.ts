export type Language = 'en' | 'ar';

export type ModuleId =
  | 'overview'
  | 'graph'
  | 'runs'
  | 'traces'
  | 'evaluation'
  | 'approvals'
  | 'cost'
  | 'simulate';

export type AgentId =
  | 'orchestrator'
  | 'planner'
  | 'researcher'
  | 'arabic_nlp'
  | 'geoai'
  | 'data_analyst'
  | 'coder'
  | 'writer'
  | 'reviewer'
  | 'safety';

export type AgentStatus = 'active' | 'idle' | 'degraded' | 'waiting';

export type RunStatus =
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'waiting-approval';

export type DateRangeKey = '24h' | '7d' | '30d' | 'all';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type SpanKind = 'llm' | 'tool' | 'retrieval';

export interface AgentNode {
  id: AgentId;
  name: string;
  nameAr: string;
  role: string;
  roleAr: string;
  model: string;
  status: AgentStatus;
  queueDepth: number;
  throughputPerMin: number;
  avgLatencyMs: number;
  successRate: number;
  costPerRun: number;
  totalRuns24h: number;
  tools: string[];
  systemPromptSummary: string;
  systemPromptSummaryAr: string;
  tier: number; // hierarchical DAG column 0..4
  lane: number; // vertical row within tier
  color: string;
}

export interface AgentEdge {
  id: string;
  source: AgentId;
  target: AgentId;
  throughputPerMin: number;
  label: string;
  active: boolean;
}

export interface RunStep {
  id: string;
  agentId: AgentId;
  label: string;
  labelAr: string;
  startOffsetMs: number;
  durationMs: number;
  tokens: number;
  cost: number;
  status: 'succeeded' | 'failed' | 'running' | 'waiting-approval' | 'pending';
  errorMessage?: string;
}

export interface TraceSpan {
  id: string;
  runId: string;
  parentId: string | null;
  agentId: AgentId;
  name: string;
  kind: SpanKind;
  startOffsetMs: number;
  durationMs: number;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  status: 'ok' | 'error' | 'waiting';
  errorMessage?: string;
  attributes: Record<string, string | number | boolean>;
  payloadPreview: {
    input: string;
    output: string;
  };
}

export interface AgentRun {
  id: string;
  goal: string;
  goalAr: string;
  agents: AgentId[];
  status: RunStatus;
  durationMs: number;
  tokens: number;
  cost: number;
  startedAt: string; // ISO string
  environment: 'prod-sim' | 'staging-sim' | 'eval-sim';
  language: 'en' | 'ar' | 'bilingual';
  steps: RunStep[];
  spans: TraceSpan[];
  isSimulatedByUser?: boolean;
}

export interface EvalAgentScore {
  agentId: AgentId;
  accuracy: number;
  groundedness: number;
  safety: number;
  arabicFluency: number;
  sampleSize: number;
  delta7d: number;
}

export interface EvalDatasetCase {
  id: string;
  dataset: string;
  promptSummary: string;
  agentId: AgentId;
  language: 'en' | 'ar';
  expected: string;
  score: number;
  passed: boolean;
  latencyMs: number;
  evaluatedAt: string;
}

export interface RegressionAlert {
  id: string;
  agentId: AgentId;
  metric: 'accuracy' | 'groundedness' | 'safety' | 'arabicFluency';
  previousScore: number;
  currentScore: number;
  delta: number;
  dataset: string;
  severity: 'warning' | 'critical';
  detectedAt: string;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'edited';

export interface ApprovalItem {
  id: string;
  runId: string;
  agentId: AgentId;
  title: string;
  titleAr: string;
  proposedAction: string;
  proposedActionAr: string;
  riskLevel: RiskLevel;
  reasoningSummary: string;
  reasoningSummaryAr: string;
  slaDeadlineAt: string; // ISO timestamp
  status: ApprovalStatus;
  createdAt: string;
  editedAction?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: 'approved' | 'rejected' | 'edited' | 'simulated' | 'reset';
  targetId: string;
  detail: string;
}

export interface TimeSeriesPoint {
  label: string; // e.g. 'Dec 13'
  isoDate: string;
  cost: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  tokensIn: number;
  tokensOut: number;
  tokensCached: number;
  tokensReasoning: number;
  runs: number;
  successRate: number;
}

export interface AgentCostBreakdown {
  agentId: AgentId;
  model: string;
  cost: number;
  tokens: number;
  runs: number;
}

export interface SimulationTemplate {
  id: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  language: 'en' | 'ar' | 'bilingual';
  agents: AgentId[];
  steps: {
    agentId: AgentId;
    label: string;
    labelAr: string;
    spanKind: SpanKind;
    spanName: string;
    baseDurationMs: number;
    baseTokensIn: number;
    baseTokensOut: number;
    toolHint: string;
    outputPreview: string;
  }[];
  approvalGate?: {
    title: string;
    titleAr: string;
    proposedAction: string;
    proposedActionAr: string;
    riskLevel: RiskLevel;
    reasoning: string;
    reasoningAr: string;
  };
}

export interface ActiveFilters {
  agentId: AgentId | 'all';
  status: RunStatus | 'all';
  dateRange: DateRangeKey;
  search: string;
}

export interface LiveSimState {
  running: boolean;
  templateId: string;
  runId: string | null;
  currentStepIndex: number;
  completedStepIndexes: number[];
  activeEdgeIds: string[];
  activeAgentIds: AgentId[];
  failedAgentId: AgentId | null;
  waitingApproval: boolean;
  outcomeMode: 'nominal' | 'approval' | 'failure';
  speed: 1 | 2 | 4;
  progressPct: number;
  liveSpans: TraceSpan[];
  logs: { timestamp: string; agentId: AgentId; text: string; level: 'info' | 'warn' | 'error' }[];
  finishedRunId: string | null;
}
