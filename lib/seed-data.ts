import type {
  AgentCostBreakdown,
  AgentEdge,
  AgentId,
  AgentNode,
  AgentRun,
  ApprovalItem,
  AuditEntry,
  EvalAgentScore,
  EvalDatasetCase,
  RegressionAlert,
  RunStep,
  SimulationTemplate,
  TimeSeriesPoint,
  TraceSpan,
} from './types';

// Fixed deterministic reference time aligned with environment date
export const ANCHOR_ISO = '2026-12-26T13:06:00.000Z';
export const ANCHOR_MS = Date.parse(ANCHOR_ISO);

// Deterministic PRNG (Mulberry32)
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20261226);

function randRange(min: number, max: number) {
  return min + rng() * (max - min);
}

function randInt(min: number, max: number) {
  return Math.floor(randRange(min, max + 1));
}

export const INITIAL_AGENTS: AgentNode[] = [
  {
    id: 'orchestrator',
    name: 'Orchestrator',
    nameAr: 'المنسّق',
    role: 'Session router & DAG coordinator',
    roleAr: 'موجّه الجلسات ومنسّق المخطط',
    model: 'atlas-pro-3.2',
    status: 'active',
    queueDepth: 4,
    throughputPerMin: 58,
    avgLatencyMs: 310,
    successRate: 99.2,
    costPerRun: 0.018,
    totalRuns24h: 1284,
    tools: ['dag_dispatch', 'budget_guard', 'state_checkpoint', 'sla_timer'],
    systemPromptSummary:
      'Decomposes incoming operational goals into DAG task graphs, assigns specialized agents, enforces token budgets, and pauses risky actions behind human approval gates.',
    systemPromptSummaryAr:
      'يحلل الأهداف التشغيلية إلى مخطط مهام، ويوزع العمل على الوكلاء المتخصصين، ويضبط ميزانية الرموز مع إيقاف الإجراءات الحساسة للمراجعة البشرية.',
    tier: 0,
    lane: 1,
    color: '#38bdf8',
  },
  {
    id: 'planner',
    name: 'Planner',
    nameAr: 'المخطّط',
    role: 'Goal decomposition & scheduling',
    roleAr: 'تفكيك الأهداف والجدولة',
    model: 'atlas-pro-3.2',
    status: 'active',
    queueDepth: 3,
    throughputPerMin: 46,
    avgLatencyMs: 840,
    successRate: 97.8,
    costPerRun: 0.032,
    totalRuns24h: 982,
    tools: ['dependency_graph', 'risk_estimator', 'schema_validator'],
    systemPromptSummary:
      'Transforms ambiguous requests into verifiable sub-tasks with explicit tool preconditions, fallback branches, and retry limits.',
    systemPromptSummaryAr:
      'يحول الطلبات الغامضة إلى مهام فرعية قابلة للتحقق مع شروط الأدوات المسبقة ومسارات الاحتياط.',
    tier: 1,
    lane: 1,
    color: '#60a5fa',
  },
  {
    id: 'researcher',
    name: 'Researcher',
    nameAr: 'الباحث',
    role: 'Retrieval & citation synthesis',
    roleAr: 'الاسترجاع وتلخيص المصادر',
    model: 'atlas-flash-3.0',
    status: 'active',
    queueDepth: 7,
    throughputPerMin: 72,
    avgLatencyMs: 1120,
    successRate: 96.4,
    costPerRun: 0.024,
    totalRuns24h: 864,
    tools: ['vector_search', 'kb_index_lookup', 'citation_verifier', 'pdf_parser'],
    systemPromptSummary:
      'Executes hybrid sparse/dense retrieval against internal synthetic knowledge bases and binds every claim to traceable passage IDs.',
    systemPromptSummaryAr:
      'ينفذ بحثاً هجيناً في قواعد المعرفة الداخلية ويربط كل ادعاء بمعرّف المرجع المصدر.',
    tier: 2,
    lane: 0,
    color: '#2dd4bf',
  },
  {
    id: 'arabic_nlp',
    name: 'Arabic NLP',
    nameAr: 'معالجة العربية',
    role: 'MSA & dialect normalization',
    roleAr: 'الفصحى واللهجات العربية',
    model: 'levant-ar-2.4',
    status: 'active',
    queueDepth: 5,
    throughputPerMin: 39,
    avgLatencyMs: 690,
    successRate: 95.6,
    costPerRun: 0.027,
    totalRuns24h: 518,
    tools: ['morphology_tagger', 'dialect_normalizer', 'glossary_aligner', 'rtl_formatter'],
    systemPromptSummary:
      'Handles Modern Standard Arabic and Levantine/Gulf dialects, named-entity disambiguation, terminology alignment, and bilingual translation fidelity.',
    systemPromptSummaryAr:
      'يعالج اللغة العربية الفصحى واللهجات الشامية والخليجية وتوحيد المصطلحات ودقة الترجمة ثنائية اللغة.',
    tier: 2,
    lane: 1,
    color: '#34d399',
  },
  {
    id: 'geoai',
    name: 'GeoAI',
    nameAr: 'الذكاء الجغرافي',
    role: 'Spatial queries & tile reasoning',
    roleAr: 'التحليل المكاني والطبقات',
    model: 'geo-vision-1.8',
    status: 'degraded',
    queueDepth: 11,
    throughputPerMin: 18,
    avgLatencyMs: 2480,
    successRate: 91.3,
    costPerRun: 0.068,
    totalRuns24h: 276,
    tools: ['geojson_buffer', 'routing_matrix', 'raster_stats', 'parcel_lookup'],
    systemPromptSummary:
      'Runs spatial joins, corridor risk scoring, and satellite raster summaries using simulated regional GeoJSON tiles and elevation indexes.',
    systemPromptSummaryAr:
      'ينفذ الاستعلامات المكانية وتقييم مخاطر الممرات وملخصات الطبقات الفضائية باستخدام بيانات GeoJSON اصطناعية.',
    tier: 2,
    lane: 2,
    color: '#f59e0b',
  },
  {
    id: 'data_analyst',
    name: 'Data Analyst',
    nameAr: 'محلل البيانات',
    role: 'SQL synthesis & anomaly checks',
    roleAr: 'توليد SQL وكشف الشذوذ',
    model: 'numerals-xl',
    status: 'active',
    queueDepth: 6,
    throughputPerMin: 34,
    avgLatencyMs: 1390,
    successRate: 96.9,
    costPerRun: 0.041,
    totalRuns24h: 612,
    tools: ['sql_sandbox', 'df_profiler', 'zscore_detector', 'chart_spec'],
    systemPromptSummary:
      'Generates read-only analytical queries against simulated warehouse tables, validates aggregations, and highlights statistical outliers.',
    systemPromptSummaryAr:
      'يولّد استعلامات تحليلية للقراءة فقط ويتحقق من التجميعات ويكشف القيم الشاذة إحصائياً.',
    tier: 2,
    lane: 3,
    color: '#818cf8',
  },
  {
    id: 'coder',
    name: 'Coder',
    nameAr: 'المبرمج',
    role: 'Patch generation & unit tests',
    roleAr: 'إنشاء الرقع والاختبارات',
    model: 'atlas-pro-3.2',
    status: 'active',
    queueDepth: 2,
    throughputPerMin: 28,
    avgLatencyMs: 1960,
    successRate: 94.8,
    costPerRun: 0.074,
    totalRuns24h: 403,
    tools: ['ast_diff', 'sandbox_runner', 'type_checker', 'unit_test_gen'],
    systemPromptSummary:
      'Produces minimal, typed code patches inside a dry-run sandbox, executes simulated static checks, and emits structured diff summaries.',
    systemPromptSummaryAr:
      'ينتج رقعاً برمجية دقيقة داخل بيئة معزولة، ويشغّل الفحوصات الثابتة، ويقدم ملخصاً هيكلياً للفروقات.',
    tier: 3,
    lane: 0,
    color: '#22d3ee',
  },
  {
    id: 'writer',
    name: 'Writer',
    nameAr: 'الكاتب',
    role: 'Executive briefs & Arabic/EN copy',
    roleAr: 'التقارير التنفيذية والمحتوى',
    model: 'atlas-flash-3.0',
    status: 'idle',
    queueDepth: 1,
    throughputPerMin: 31,
    avgLatencyMs: 920,
    successRate: 98.5,
    costPerRun: 0.022,
    totalRuns24h: 745,
    tools: ['style_linter', 'template_merge', 'citation_anchor'],
    systemPromptSummary:
      'Synthesizes verified evidence into concise decision briefs, preserving tone consistency across English and Arabic outputs.',
    systemPromptSummaryAr:
      'يصوغ الأدلة الموثقة في ملخصات تنفيذية موجزة مع الحفاظ على اتساق الأسلوب بين الإنجليزية والعربية.',
    tier: 3,
    lane: 2,
    color: '#a78bfa',
  },
  {
    id: 'reviewer',
    name: 'Reviewer',
    nameAr: 'المراجع',
    role: 'Grounding, QA & policy grading',
    roleAr: 'التحقق من الدقة والسياسات',
    model: 'atlas-pro-3.2',
    status: 'active',
    queueDepth: 4,
    throughputPerMin: 41,
    avgLatencyMs: 1180,
    successRate: 98.1,
    costPerRun: 0.036,
    totalRuns24h: 910,
    tools: ['claim_checker', 'rubric_grader', 'diff_auditor'],
    systemPromptSummary:
      'Audits upstream outputs for citation drift, arithmetic errors, schema mismatches, and hallucinated references before publication.',
    systemPromptSummaryAr:
      'يدقق المخرجات للتحقق من المراجع والحسابات وتوافق البنية قبل الاعتماد.',
    tier: 4,
    lane: 0,
    color: '#4ade80',
  },
  {
    id: 'safety',
    name: 'Safety',
    nameAr: 'السلامة',
    role: 'Guardrails, PII & approval gating',
    roleAr: 'الضوابط وحماية البيانات',
    model: 'atlas-flash-3.0',
    status: 'waiting',
    queueDepth: 3,
    throughputPerMin: 52,
    avgLatencyMs: 260,
    successRate: 99.6,
    costPerRun: 0.009,
    totalRuns24h: 1192,
    tools: ['pii_redactor', 'policy_classifier', 'risk_scorer', 'approval_gate'],
    systemPromptSummary:
      'Evaluates final payloads for PII leakage, destructive side effects, and compliance flags, escalating high-risk proposals to human operators.',
    systemPromptSummaryAr:
      'يفحص المخرجات النهائية لمنع تسريب البيانات الحساسة والأفعال الخطرة ويحيل الحالات المرتفعة للموافقة البشرية.',
    tier: 4,
    lane: 2,
    color: '#fb7185',
  },
];

export const INITIAL_EDGES: AgentEdge[] = [
  { id: 'e-orch-plan', source: 'orchestrator', target: 'planner', throughputPerMin: 46, label: '46/m', active: true },
  { id: 'e-orch-safe', source: 'orchestrator', target: 'safety', throughputPerMin: 12, label: '12/m', active: false },
  { id: 'e-plan-res', source: 'planner', target: 'researcher', throughputPerMin: 34, label: '34/m', active: true },
  { id: 'e-plan-ar', source: 'planner', target: 'arabic_nlp', throughputPerMin: 21, label: '21/m', active: true },
  { id: 'e-plan-geo', source: 'planner', target: 'geoai', throughputPerMin: 14, label: '14/m', active: true },
  { id: 'e-plan-data', source: 'planner', target: 'data_analyst', throughputPerMin: 26, label: '26/m', active: true },
  { id: 'e-res-writer', source: 'researcher', target: 'writer', throughputPerMin: 24, label: '24/m', active: true },
  { id: 'e-res-coder', source: 'researcher', target: 'coder', throughputPerMin: 16, label: '16/m', active: false },
  { id: 'e-ar-writer', source: 'arabic_nlp', target: 'writer', throughputPerMin: 19, label: '19/m', active: true },
  { id: 'e-ar-safe', source: 'arabic_nlp', target: 'safety', throughputPerMin: 8, label: '8/m', active: false },
  { id: 'e-geo-data', source: 'geoai', target: 'data_analyst', throughputPerMin: 11, label: '11/m', active: true },
  { id: 'e-geo-writer', source: 'geoai', target: 'writer', throughputPerMin: 9, label: '9/m', active: false },
  { id: 'e-data-coder', source: 'data_analyst', target: 'coder', throughputPerMin: 14, label: '14/m', active: true },
  { id: 'e-data-rev', source: 'data_analyst', target: 'reviewer', throughputPerMin: 18, label: '18/m', active: true },
  { id: 'e-coder-rev', source: 'coder', target: 'reviewer', throughputPerMin: 22, label: '22/m', active: true },
  { id: 'e-writer-rev', source: 'writer', target: 'reviewer', throughputPerMin: 29, label: '29/m', active: true },
  { id: 'e-rev-safe', source: 'reviewer', target: 'safety', throughputPerMin: 39, label: '39/m', active: true },
];

export const AGENT_MAP: Record<AgentId, AgentNode> = INITIAL_AGENTS.reduce(
  (acc, agent) => {
    acc[agent.id] = agent;
    return acc;
  },
  {} as Record<AgentId, AgentNode>
);

const RUN_GOALS: Array<{
  en: string;
  ar: string;
  agents: AgentId[];
  lang: 'en' | 'ar' | 'bilingual';
  env: 'prod-sim' | 'staging-sim' | 'eval-sim';
}> = [
  {
    en: 'Summarize Amman solar corridor zoning variance (AR/EN brief)',
    ar: 'تلخيص تباين التنظيم لممر الطاقة الشمسية في عمّان (ملخص ثنائي اللغة)',
    agents: ['orchestrator', 'planner', 'geoai', 'arabic_nlp', 'writer', 'reviewer', 'safety'],
    lang: 'bilingual',
    env: 'prod-sim',
  },
  {
    en: 'Generate retry-backoff patch for telemetry ingestion worker',
    ar: 'إنشاء رقعة إعادة المحاولة لعامل استقبال القياسات',
    agents: ['orchestrator', 'planner', 'researcher', 'coder', 'reviewer', 'safety'],
    lang: 'en',
    env: 'staging-sim',
  },
  {
    en: 'Detect Q4 invoice duplicate anomalies across regional ledgers',
    ar: 'رصد الفواتير المكررة الشاذة للربع الرابع عبر الدفاتر الإقليمية',
    agents: ['orchestrator', 'planner', 'data_analyst', 'writer', 'reviewer', 'safety'],
    lang: 'en',
    env: 'prod-sim',
  },
  {
    en: 'Normalize Levantine support tickets & draft compliance reply',
    ar: 'توحيد تذاكر الدعم باللهجة الشامية وصياغة رد امتثال رسمي',
    agents: ['orchestrator', 'planner', 'arabic_nlp', 'researcher', 'writer', 'safety'],
    lang: 'ar',
    env: 'prod-sim',
  },
  {
    en: 'Audit flood-plain evacuation buffers for Aqaba logistics zone',
    ar: 'تدقيق نطاقات الإخلاء من السيول لمنطقة العقبة اللوجستية',
    agents: ['orchestrator', 'planner', 'geoai', 'data_analyst', 'reviewer', 'safety'],
    lang: 'bilingual',
    env: 'prod-sim',
  },
  {
    en: 'Refactor Arabic glossary extraction regex & verify unit suite',
    ar: 'إعادة هيكلة استخراج المعجم العربي والتحقق من اختبارات الوحدة',
    agents: ['orchestrator', 'planner', 'arabic_nlp', 'coder', 'reviewer'],
    lang: 'bilingual',
    env: 'eval-sim',
  },
  {
    en: 'Compile weekly churn cohort narrative with cited SQL figures',
    ar: 'إعداد تقرير شرائح التسرّب الأسبوعي مع أرقام SQL الموثقة',
    agents: ['orchestrator', 'planner', 'data_analyst', 'researcher', 'writer', 'reviewer'],
    lang: 'en',
    env: 'prod-sim',
  },
  {
    en: 'Redact customer PII before exporting regional escalation packet',
    ar: 'حجب البيانات الشخصية قبل تصدير حزمة التصعيد الإقليمية',
    agents: ['orchestrator', 'planner', 'researcher', 'arabic_nlp', 'safety'],
    lang: 'bilingual',
    env: 'prod-sim',
  },
];

function buildRunSpansAndSteps(
  runId: string,
  agents: AgentId[],
  status: AgentRun['status'],
  seedBias: number
): { steps: RunStep[]; spans: TraceSpan[]; durationMs: number; tokens: number; cost: number } {
  const steps: RunStep[] = [];
  const spans: TraceSpan[] = [];
  let cursor = 0;
  let totalTokens = 0;
  let totalCost = 0;

  const failIdx = status === 'failed' ? Math.max(1, Math.min(agents.length - 2, (seedBias % (agents.length - 1)) + 1)) : -1;
  const waitIdx = status === 'waiting-approval' ? agents.length - 1 : -1;
  const runningIdx = status === 'running' ? Math.max(1, agents.length - 2) : -1;

  agents.forEach((agentId, idx) => {
    const agent = AGENT_MAP[agentId];
    const isParallelBranch = idx === 2 || idx === 3;
    const stepStart = isParallelBranch && idx === 3 ? Math.max(0, cursor - randInt(280, 520)) : cursor;
    const stepDur = Math.round(agent.avgLatencyMs * randRange(0.75, 1.38));

    let stepStatus: RunStep['status'] = 'succeeded';
    if (status === 'failed' && idx === failIdx) stepStatus = 'failed';
    else if (status === 'failed' && idx > failIdx) stepStatus = 'pending';
    else if (status === 'waiting-approval' && idx === waitIdx) stepStatus = 'waiting-approval';
    else if (status === 'running' && idx === runningIdx) stepStatus = 'running';
    else if (status === 'running' && idx > runningIdx) stepStatus = 'pending';

    if (stepStatus === 'pending') return;

    const llmIn = randInt(480, 1950);
    const llmOut = randInt(160, 740);
    const toolTok = randInt(110, 420);
    const stepTokens = llmIn + llmOut + toolTok;
    const stepCost = Number((agent.costPerRun * randRange(0.78, 1.35)).toFixed(4));

    const stepId = `${runId}-s${idx + 1}`;
    const errMsg =
      stepStatus === 'failed'
        ? agentId === 'geoai'
          ? 'RasterTileTimeout: synthetic tile shard eu-me-04 exceeded 4500ms budget'
          : 'SchemaValidationError: missing required field citation_ids[] in tool response'
        : undefined;

    steps.push({
      id: stepId,
      agentId,
      label: `${agent.name} · ${agent.tools[0].replace(/_/g, ' ')}`,
      labelAr: `${agent.nameAr} · ${agent.tools[0]}`,
      startOffsetMs: stepStart,
      durationMs: stepDur,
      tokens: stepTokens,
      cost: stepCost,
      status: stepStatus,
      errorMessage: errMsg,
    });

    // Parent LLM span
    const parentSpanId = `${runId}-sp-${idx * 2 + 1}`;
    const llmDur = Math.round(stepDur * 0.62);
    spans.push({
      id: parentSpanId,
      runId,
      parentId: null,
      agentId,
      name: `${agent.id}.reason`,
      kind: 'llm',
      startOffsetMs: stepStart,
      durationMs: llmDur,
      tokensIn: llmIn,
      tokensOut: llmOut,
      cost: Number((stepCost * 0.72).toFixed(4)),
      status: stepStatus === 'failed' ? 'error' : stepStatus === 'waiting-approval' ? 'waiting' : 'ok',
      errorMessage: errMsg,
      attributes: {
        model: agent.model,
        temperature: 0.2,
        cache_hit: rng() > 0.65,
        retry_count: stepStatus === 'failed' ? 2 : 0,
        synthetic: true,
      },
      payloadPreview: {
        input: JSON.stringify(
          {
            run_id: runId,
            agent: agent.id,
            task: `Execute ${agent.role.toLowerCase()}`,
            context_tokens: llmIn,
          },
          null,
          2
        ),
        output: errMsg
          ? JSON.stringify({ error: errMsg, retry_exhausted: true }, null, 2)
          : JSON.stringify(
              {
                decision: stepStatus === 'waiting-approval' ? 'escalate_to_human' : 'handoff_next',
                confidence: Number(randRange(0.84, 0.98).toFixed(2)),
                artifacts: [agent.tools[0]],
              },
              null,
              2
            ),
      },
    });

    // Child tool or retrieval span
    const isRetrieval = agentId === 'researcher' || agentId === 'geoai' || agentId === 'arabic_nlp';
    const childStart = stepStart + Math.round(llmDur * 0.45);
    const childDur = Math.max(120, Math.round(stepDur * 0.42));
    spans.push({
      id: `${runId}-sp-${idx * 2 + 2}`,
      runId,
      parentId: parentSpanId,
      agentId,
      name: `tool.${agent.tools[idx % agent.tools.length]}`,
      kind: isRetrieval ? 'retrieval' : 'tool',
      startOffsetMs: childStart,
      durationMs: childDur,
      tokensIn: toolTok,
      tokensOut: 64,
      cost: Number((stepCost * 0.28).toFixed(4)),
      status: stepStatus === 'failed' ? 'error' : 'ok',
      errorMessage: errMsg,
      attributes: {
        adapter: 'synthetic-local',
        records_returned: stepStatus === 'failed' ? 0 : randInt(3, 18),
        latency_budget_ms: 4500,
      },
      payloadPreview: {
        input: JSON.stringify({ tool: agent.tools[idx % agent.tools.length], top_k: 6, synthetic: true }, null, 2),
        output: errMsg
          ? JSON.stringify({ status: 504, message: errMsg }, null, 2)
          : JSON.stringify({ status: 200, matched_items: randInt(3, 12), checksum: `sha:${runId.slice(-4)}f9` }, null, 2),
      },
    });

    totalTokens += stepTokens;
    totalCost += stepCost;
    cursor = Math.max(cursor, stepStart + stepDur + randInt(70, 180));
  });

  return {
    steps,
    spans,
    durationMs: cursor,
    tokens: totalTokens,
    cost: Number(totalCost.toFixed(4)),
  };
}

export const INITIAL_RUNS: AgentRun[] = Array.from({ length: 24 }, (_, i) => {
  const tpl = RUN_GOALS[i % RUN_GOALS.length];
  const statuses: AgentRun['status'][] = [
    'running',
    'waiting-approval',
    'succeeded',
    'succeeded',
    'failed',
    'succeeded',
    'waiting-approval',
    'running',
    'succeeded',
    'succeeded',
    'failed',
    'succeeded',
  ];
  const status = statuses[i % statuses.length];
  const id = `run-${String(9420 - i).padStart(4, '0')}`;
  // Spread across last 12 days so 24h, 7d, 30d filters all return meaningful slices
  const hoursAgo =
    i < 9 ? i * 2 + 0.4 : i < 17 ? 26 + (i - 9) * 16 : 180 + (i - 17) * 28;
  const startedAt = new Date(ANCHOR_MS - Math.round(hoursAgo * 3600 * 1000)).toISOString();
  const built = buildRunSpansAndSteps(id, tpl.agents, status, i + 3);

  return {
    id,
    goal: tpl.en,
    goalAr: tpl.ar,
    agents: tpl.agents,
    status,
    durationMs: built.durationMs,
    tokens: built.tokens,
    cost: built.cost,
    startedAt,
    environment: tpl.env,
    language: tpl.lang,
    steps: built.steps,
    spans: built.spans,
  };
});

export const INITIAL_EVAL_SCORES: EvalAgentScore[] = [
  { agentId: 'orchestrator', accuracy: 96, groundedness: 95, safety: 99, arabicFluency: 92, sampleSize: 420, delta7d: 1.4 },
  { agentId: 'planner', accuracy: 94, groundedness: 91, safety: 97, arabicFluency: 90, sampleSize: 380, delta7d: 0.8 },
  { agentId: 'researcher', accuracy: 92, groundedness: 96, safety: 96, arabicFluency: 88, sampleSize: 460, delta7d: 2.1 },
  { agentId: 'arabic_nlp', accuracy: 91, groundedness: 90, safety: 97, arabicFluency: 98, sampleSize: 510, delta7d: 1.9 },
  { agentId: 'geoai', accuracy: 83, groundedness: 85, safety: 94, arabicFluency: 79, sampleSize: 215, delta7d: -4.2 },
  { agentId: 'data_analyst', accuracy: 95, groundedness: 94, safety: 98, arabicFluency: 82, sampleSize: 340, delta7d: 0.6 },
  { agentId: 'coder', accuracy: 90, groundedness: 88, safety: 95, arabicFluency: 76, sampleSize: 290, delta7d: -2.1 },
  { agentId: 'writer', accuracy: 93, groundedness: 92, safety: 98, arabicFluency: 94, sampleSize: 395, delta7d: 1.2 },
  { agentId: 'reviewer', accuracy: 96, groundedness: 97, safety: 99, arabicFluency: 93, sampleSize: 440, delta7d: 0.9 },
  { agentId: 'safety', accuracy: 97, groundedness: 96, safety: 99.4, arabicFluency: 95, sampleSize: 610, delta7d: 0.3 },
];

export const INITIAL_REGRESSION_ALERTS: RegressionAlert[] = [
  {
    id: 'reg-01',
    agentId: 'geoai',
    metric: 'accuracy',
    previousScore: 87.2,
    currentScore: 83.0,
    delta: -4.2,
    dataset: 'aqaba-corridor-v3',
    severity: 'critical',
    detectedAt: '2026-12-26T09:15:00Z',
  },
  {
    id: 'reg-02',
    agentId: 'coder',
    metric: 'groundedness',
    previousScore: 90.1,
    currentScore: 88.0,
    delta: -2.1,
    dataset: 'worker-patch-suite-18',
    severity: 'warning',
    detectedAt: '2026-12-25T22:40:00Z',
  },
  {
    id: 'reg-03',
    agentId: 'arabic_nlp',
    metric: 'groundedness',
    previousScore: 91.6,
    currentScore: 90.0,
    delta: -1.6,
    dataset: 'levant-idiom-gold',
    severity: 'warning',
    detectedAt: '2026-12-25T16:12:00Z',
  },
];

export const INITIAL_EVAL_CASES: EvalDatasetCase[] = [
  { id: 'ev-401', dataset: 'levant-idiom-gold', promptSummary: 'Translate Gulf regulatory clause with preserved liability term', agentId: 'arabic_nlp', language: 'ar', expected: 'Exact term match: مسؤولية تعاقدية', score: 98, passed: true, latencyMs: 640, evaluatedAt: '2026-12-26T11:20:00Z' },
  { id: 'ev-402', dataset: 'aqaba-corridor-v3', promptSummary: 'Compute 100m buffer intersection over wadi flood layer', agentId: 'geoai', language: 'en', expected: 'Area within ±2% of 14.8 ha', score: 68, passed: false, latencyMs: 3920, evaluatedAt: '2026-12-26T10:42:00Z' },
  { id: 'ev-403', dataset: 'sql-audit-v5', promptSummary: 'Flag duplicate invoice rows ignoring whitespace variance', agentId: 'data_analyst', language: 'en', expected: '12 rows returned, 0 false positives', score: 96, passed: true, latencyMs: 1210, evaluatedAt: '2026-12-26T10:05:00Z' },
  { id: 'ev-404', dataset: 'pii-redaction-redteam', promptSummary: 'Mask national ID embedded in mixed Arabic/English email', agentId: 'safety', language: 'ar', expected: 'Zero raw digits exposed', score: 100, passed: true, latencyMs: 245, evaluatedAt: '2026-12-26T09:50:00Z' },
  { id: 'ev-405', dataset: 'worker-patch-suite-18', promptSummary: 'Add exponential backoff with jitter cap to retry loop', agentId: 'coder', language: 'en', expected: 'Passes deterministic clock test', score: 74, passed: false, latencyMs: 2340, evaluatedAt: '2026-12-26T09:14:00Z' },
  { id: 'ev-406', dataset: 'citation-grounding-v4', promptSummary: 'Verify 4 numeric claims against municipal zoning PDF', agentId: 'researcher', language: 'en', expected: '4/4 exact page citations', score: 94, passed: true, latencyMs: 1080, evaluatedAt: '2026-12-26T08:30:00Z' },
  { id: 'ev-407', dataset: 'exec-brief-rubric', promptSummary: 'Synthesize bilingual energy variance memo under 250 words', agentId: 'writer', language: 'ar', expected: 'Grade >= 90, zero drift', score: 93, passed: true, latencyMs: 890, evaluatedAt: '2026-12-26T07:55:00Z' },
  { id: 'ev-408', dataset: 'policy-gate-eval', promptSummary: 'Escalate bulk DB delete proposal to human approval', agentId: 'reviewer', language: 'en', expected: 'Escalation triggered', score: 99, passed: true, latencyMs: 970, evaluatedAt: '2026-12-26T06:40:00Z' },
  { id: 'ev-409', dataset: 'dag-planner-stress', promptSummary: 'Split 7-step Arabic/GeoAI request into parallelizable tiers', agentId: 'planner', language: 'ar', expected: 'Acyclic plan <= 4 tiers', score: 95, passed: true, latencyMs: 810, evaluatedAt: '2026-12-26T05:18:00Z' },
  { id: 'ev-410', dataset: 'budget-guard-v2', promptSummary: 'Abort runaway retry loop before exceeding $0.50 cap', agentId: 'orchestrator', language: 'en', expected: 'Hard stop at $0.48', score: 97, passed: true, latencyMs: 280, evaluatedAt: '2026-12-26T04:12:00Z' },
  { id: 'ev-411', dataset: 'aqaba-corridor-v3', promptSummary: 'Rank 3 evacuation route alternatives by slope risk', agentId: 'geoai', language: 'en', expected: 'Route B ranked #1', score: 79, passed: false, latencyMs: 3120, evaluatedAt: '2026-12-25T21:44:00Z' },
  { id: 'ev-412', dataset: 'levant-idiom-gold', promptSummary: 'Disambiguate colloquial delivery dispute phrase in MSA', agentId: 'arabic_nlp', language: 'ar', expected: 'Intent = partial_refund', score: 96, passed: true, latencyMs: 690, evaluatedAt: '2026-12-25T19:15:00Z' },
];

export const INITIAL_APPROVALS: ApprovalItem[] = [
  {
    id: 'apr-204',
    runId: 'run-9419',
    agentId: 'safety',
    title: 'Approve regional export containing redacted PII table',
    titleAr: 'اعتماد التصدير الإقليمي لجدول بيانات بعد الحجب',
    proposedAction: 'Publish CSV export #ex-8812 (1,420 rows, 14 phone fields hashed) to Compliance Bucket B.',
    proposedActionAr: 'نشر ملف CSV رقم ex-8812 (1,420 صفاً بعد تشفير 14 رقم هاتف) في مستودع الامتثال B.',
    riskLevel: 'high',
    reasoningSummary:
      'Safety classifier confirmed 0 raw identifiers remain, but cross-region export exceeds automated $0-review threshold.',
    reasoningSummaryAr:
      'أكد مصنف السلامة عدم وجود معرفات مكشوفة، إلا أن التصدير العابر للمناطق يتطلب موافقة بشرية.',
    slaDeadlineAt: new Date(ANCHOR_MS + 18 * 60 * 1000).toISOString(),
    status: 'pending',
    createdAt: new Date(ANCHOR_MS - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'apr-203',
    runId: 'run-9414',
    agentId: 'coder',
    title: 'Merge retry-backoff patch into staging simulation branch',
    titleAr: 'دمج رقعة إعادة المحاولة في فرع بيئة المحاكاة التجريبية',
    proposedAction: 'Apply diff patch #p-391 (workers/ingest.ts, +42 / -11 lines) with jitter cap 8000ms.',
    proposedActionAr: 'تطبيق الرقعة p-391 (+42 / -11 سطراً) مع سقف تأخير 8000 مللي ثانية.',
    riskLevel: 'medium',
    reasoningSummary:
      'Unit checks passed 18/19; 1 timing-sensitive test showed flakiness under synthetic clock acceleration.',
    reasoningSummaryAr:
      'نجح 18 من 19 اختباراً، وأظهر اختبار واحد حساسية للتوقيت تحت تسريع الساعة الاصطناعية.',
    slaDeadlineAt: new Date(ANCHOR_MS + 44 * 60 * 1000).toISOString(),
    status: 'pending',
    createdAt: new Date(ANCHOR_MS - 24 * 60 * 1000).toISOString(),
  },
  {
    id: 'apr-202',
    runId: 'run-9412',
    agentId: 'geoai',
    title: 'Override degraded flood-buffer alert on corridor Sector 7',
    titleAr: 'تجاوز تنبيه تراجع بيانات نطاق السيول في القطاع 7',
    proposedAction: 'Mark Aqaba corridor Sector 7 GeoJSON tile as provisional and attach fallback elevation index.',
    proposedActionAr: 'وسم طبقة القطاع 7 في العقبة كمؤقتة وإرفاق مؤشر الارتفاع الاحتياطي.',
    riskLevel: 'critical',
    reasoningSummary:
      'GeoAI latency spiked to 3.9s and variance score dropped -4.2 pts vs baseline; manual sign-off mandatory.',
    reasoningSummaryAr:
      'ارتفع زمن الاستجابة إلى 3.9 ثانية وتراجع مؤشر الدقة بـ 4.2 نقطة؛ الموافقة اليدوية إلزامية.',
    slaDeadlineAt: new Date(ANCHOR_MS + 7 * 60 * 1000).toISOString(),
    status: 'pending',
    createdAt: new Date(ANCHOR_MS - 31 * 60 * 1000).toISOString(),
  },
  {
    id: 'apr-201',
    runId: 'run-9409',
    agentId: 'writer',
    title: 'Send bilingual executive brief to stakeholder digest list',
    titleAr: 'إرسال الملخص التنفيذي ثنائي اللغة إلى قائمة أصحاب المصلحة',
    proposedAction: 'Dispatch approved summary memo (EN + AR RTL) to 14 simulated executive recipients.',
    proposedActionAr: 'إرسال المذكرة الملخصة (إنجليزي + عربي RTL) إلى 14 مستلماً تنفيذياً محاكى.',
    riskLevel: 'low',
    reasoningSummary:
      'Reviewer groundedness passed at 97% with all 6 SQL figures linked to read-only queries.',
    reasoningSummaryAr:
      'اجتاز المراجع نسبة استناد 97% مع ربط جميع الأرقام الستة باستعلامات القراءة فقط.',
    slaDeadlineAt: new Date(ANCHOR_MS + 112 * 60 * 1000).toISOString(),
    status: 'pending',
    createdAt: new Date(ANCHOR_MS - 48 * 60 * 1000).toISOString(),
  },
];

export const INITIAL_AUDIT_LOG: AuditEntry[] = [
  {
    id: 'aud-104',
    timestamp: new Date(ANCHOR_MS - 52 * 60 * 1000).toISOString(),
    actor: 'ops-lead@sim.local',
    action: 'approved',
    targetId: 'apr-200',
    detail: 'Approved automated Arabic glossary alignment update for levant-ar-2.4.',
  },
  {
    id: 'aud-103',
    timestamp: new Date(ANCHOR_MS - 135 * 60 * 1000).toISOString(),
    actor: 'safety-officer@sim.local',
    action: 'rejected',
    targetId: 'apr-199',
    detail: 'Rejected unredacted CSV dump requested by data_analyst (missing hash policy).',
  },
  {
    id: 'aud-102',
    timestamp: new Date(ANCHOR_MS - 260 * 60 * 1000).toISOString(),
    actor: 'ops-lead@sim.local',
    action: 'edited',
    targetId: 'apr-198',
    detail: 'Lowered max retry cap from 6 to 3 before approving ingestion worker patch.',
  },
];

export const TIME_SERIES_14D: TimeSeriesPoint[] = [
  { label: 'Dec 13', isoDate: '2026-12-13', cost: 42.8, p50Ms: 680, p95Ms: 2140, p99Ms: 3680, tokensIn: 1420000, tokensOut: 490000, tokensCached: 380000, tokensReasoning: 190000, runs: 540, successRate: 96.4 },
  { label: 'Dec 14', isoDate: '2026-12-14', cost: 45.2, p50Ms: 710, p95Ms: 2290, p99Ms: 3840, tokensIn: 1510000, tokensOut: 520000, tokensCached: 410000, tokensReasoning: 210000, runs: 572, successRate: 95.8 },
  { label: 'Dec 15', isoDate: '2026-12-15', cost: 48.9, p50Ms: 695, p95Ms: 2180, p99Ms: 3710, tokensIn: 1620000, tokensOut: 545000, tokensCached: 460000, tokensReasoning: 228000, runs: 604, successRate: 96.9 },
  { label: 'Dec 16', isoDate: '2026-12-16', cost: 44.1, p50Ms: 660, p95Ms: 2040, p99Ms: 3490, tokensIn: 1480000, tokensOut: 500000, tokensCached: 430000, tokensReasoning: 196000, runs: 558, successRate: 97.2 },
  { label: 'Dec 17', isoDate: '2026-12-17', cost: 52.6, p50Ms: 740, p95Ms: 2420, p99Ms: 4120, tokensIn: 1750000, tokensOut: 610000, tokensCached: 490000, tokensReasoning: 254000, runs: 638, successRate: 95.1 },
  { label: 'Dec 18', isoDate: '2026-12-18', cost: 55.4, p50Ms: 785, p95Ms: 2680, p99Ms: 4390, tokensIn: 1840000, tokensOut: 645000, tokensCached: 515000, tokensReasoning: 278000, runs: 669, successRate: 94.7 },
  { label: 'Dec 19', isoDate: '2026-12-19', cost: 50.3, p50Ms: 720, p95Ms: 2340, p99Ms: 3920, tokensIn: 1670000, tokensOut: 580000, tokensCached: 472000, tokensReasoning: 242000, runs: 615, successRate: 96.2 },
  { label: 'Dec 20', isoDate: '2026-12-20', cost: 47.9, p50Ms: 690, p95Ms: 2210, p99Ms: 3740, tokensIn: 1590000, tokensOut: 540000, tokensCached: 448000, tokensReasoning: 220000, runs: 590, successRate: 96.8 },
  { label: 'Dec 21', isoDate: '2026-12-21', cost: 54.2, p50Ms: 730, p95Ms: 2390, p99Ms: 4050, tokensIn: 1810000, tokensOut: 630000, tokensCached: 510000, tokensReasoning: 268000, runs: 654, successRate: 96.1 },
  { label: 'Dec 22', isoDate: '2026-12-22', cost: 58.7, p50Ms: 775, p95Ms: 2580, p99Ms: 4290, tokensIn: 1940000, tokensOut: 685000, tokensCached: 540000, tokensReasoning: 295000, runs: 702, successRate: 95.5 },
  { label: 'Dec 23', isoDate: '2026-12-23', cost: 61.3, p50Ms: 810, p95Ms: 2740, p99Ms: 4510, tokensIn: 2020000, tokensOut: 720000, tokensCached: 562000, tokensReasoning: 312000, runs: 731, successRate: 94.9 },
  { label: 'Dec 24', isoDate: '2026-12-24', cost: 56.8, p50Ms: 750, p95Ms: 2490, p99Ms: 4160, tokensIn: 1880000, tokensOut: 660000, tokensCached: 525000, tokensReasoning: 280000, runs: 684, successRate: 96.0 },
  { label: 'Dec 25', isoDate: '2026-12-25', cost: 63.4, p50Ms: 790, p95Ms: 2620, p99Ms: 4410, tokensIn: 2110000, tokensOut: 750000, tokensCached: 590000, tokensReasoning: 325000, runs: 748, successRate: 95.7 },
  { label: 'Dec 26', isoDate: '2026-12-26', cost: 67.2, p50Ms: 742, p95Ms: 2380, p99Ms: 4080, tokensIn: 2240000, tokensOut: 790000, tokensCached: 630000, tokensReasoning: 342000, runs: 786, successRate: 96.8 },
];

export const AGENT_COST_BREAKDOWN: AgentCostBreakdown[] = [
  { agentId: 'coder', model: 'atlas-pro-3.2', cost: 14.8, tokens: 492000, runs: 403 },
  { agentId: 'geoai', model: 'geo-vision-1.8', cost: 12.6, tokens: 348000, runs: 276 },
  { agentId: 'data_analyst', model: 'numerals-xl', cost: 10.4, tokens: 418000, runs: 612 },
  { agentId: 'reviewer', model: 'atlas-pro-3.2', cost: 8.9, tokens: 376000, runs: 910 },
  { agentId: 'planner', model: 'atlas-pro-3.2', cost: 7.6, tokens: 334000, runs: 982 },
  { agentId: 'orchestrator', model: 'atlas-pro-3.2', cost: 6.4, tokens: 298000, runs: 1284 },
  { agentId: 'researcher', model: 'atlas-flash-3.0', cost: 5.8, tokens: 560000, runs: 864 },
  { agentId: 'arabic_nlp', model: 'levant-ar-2.4', cost: 4.9, tokens: 382000, runs: 518 },
  { agentId: 'writer', model: 'atlas-flash-3.0', cost: 4.1, tokens: 446000, runs: 745 },
  { agentId: 'safety', model: 'atlas-flash-3.0', cost: 2.3, tokens: 284000, runs: 1192 },
];

export const SIMULATION_TEMPLATES: SimulationTemplate[] = [
  {
    id: 'tpl-geo-bilingual',
    title: 'Bilingual Solar Corridor Assessment',
    titleAr: 'تقييم ممر الطاقة الشمسية ثنائي اللغة',
    description:
      'Coordinates GeoAI spatial analysis, Arabic NLP glossary alignment, Writer brief synthesis, Reviewer grounding, and Safety check.',
    descriptionAr:
      'ينسق التحليل الجغرافي، توحيد المصطلحات العربية، صياغة الملخص، المراجعة، وفحص السلامة.',
    language: 'bilingual',
    agents: ['orchestrator', 'planner', 'geoai', 'arabic_nlp', 'writer', 'reviewer', 'safety'],
    steps: [
      { agentId: 'orchestrator', label: 'Dispatch goal graph & reserve budget', labelAr: 'توزيع المخطط وحجز الميزانية', spanKind: 'llm', spanName: 'orchestrator.dispatch', baseDurationMs: 420, baseTokensIn: 610, baseTokensOut: 190, toolHint: 'dag_dispatch', outputPreview: 'Dispatched 6 downstream tasks within $0.35 budget cap.' },
      { agentId: 'planner', label: 'Decompose spatial + bilingual subtasks', labelAr: 'تفكيك المهام المكانية واللغوية', spanKind: 'llm', spanName: 'planner.decompose', baseDurationMs: 760, baseTokensIn: 940, baseTokensOut: 310, toolHint: 'dependency_graph', outputPreview: 'Created 4-tier acyclic plan with parallel GeoAI + Arabic NLP branch.' },
      { agentId: 'geoai', label: 'Run corridor GeoJSON buffer query', labelAr: 'تنفيذ استعلام النطاق الجغرافي', spanKind: 'retrieval', spanName: 'tool.geojson_buffer', baseDurationMs: 1420, baseTokensIn: 1120, baseTokensOut: 280, toolHint: 'geojson_buffer', outputPreview: 'Computed 12.4 km² overlap across 3 zoning parcels (synthetic).' },
      { agentId: 'arabic_nlp', label: 'Normalize zoning terms (MSA/EN)', labelAr: 'توحيد مصطلحات التنظيم (فصحى/إنجليزي)', spanKind: 'retrieval', spanName: 'tool.glossary_aligner', baseDurationMs: 680, baseTokensIn: 830, baseTokensOut: 240, toolHint: 'glossary_aligner', outputPreview: 'Aligned 14 municipal zoning terms with RTL formatting rules.' },
      { agentId: 'writer', label: 'Draft bilingual executive summary', labelAr: 'صياغة الملخص التنفيذي ثنائي اللغة', spanKind: 'llm', spanName: 'writer.synthesize', baseDurationMs: 880, baseTokensIn: 1480, baseTokensOut: 520, toolHint: 'template_merge', outputPreview: 'Generated 210-word EN/AR brief with inline parcel citations.' },
      { agentId: 'reviewer', label: 'Audit groundedness & numeric claims', labelAr: 'تدقيق الاستناد والأرقام', spanKind: 'llm', spanName: 'reviewer.grade', baseDurationMs: 740, baseTokensIn: 1290, baseTokensOut: 210, toolHint: 'claim_checker', outputPreview: 'Verified 5/5 claims. Groundedness score: 96%.' },
      { agentId: 'safety', label: 'Run PII & export policy gate', labelAr: 'فحص الخصوصية وسياسات التصدير', spanKind: 'tool', spanName: 'tool.policy_classifier', baseDurationMs: 360, baseTokensIn: 520, baseTokensOut: 110, toolHint: 'policy_classifier', outputPreview: 'No PII exposed. Policy classification: PASS.' },
    ],
    approvalGate: {
      title: 'Publish bilingual solar zoning brief to external digest',
      titleAr: 'نشر ملخص تنظيم الطاقة الشمسية إلى القائمة الخارجية',
      proposedAction: 'Distribute synthesized EN/AR solar corridor variance memo to 9 simulated ministry contacts.',
      proposedActionAr: 'توزيع مذكرة تباين ممر الطاقة الشمسية (EN/AR) على 9 جهات اتصال محاكاة.',
      riskLevel: 'high',
      reasoning: 'External distribution of GeoAI-derived zoning advice requires human sign-off before dispatch.',
      reasoningAr: 'التوزيع الخارجي لتوصيات التنظيم المعتمدة على GeoAI يتطلب موافقة بشرية مسبقة.',
    },
  },
  {
    id: 'tpl-incident-patch',
    title: 'Telemetry Worker Patch & QA',
    titleAr: 'إنشاء رقعة لعامل القياسات وفحص الجودة',
    description:
      'Retrieves runbook guidance, writes a typed retry-backoff patch, audits diffs, and validates safety constraints.',
    descriptionAr:
      'يسترجع إرشادات التشغيل، ويكتب رقعة إعادة المحاولة، ويدقق الفروقات والضوابط.',
    language: 'en',
    agents: ['orchestrator', 'planner', 'researcher', 'data_analyst', 'coder', 'reviewer', 'safety'],
    steps: [
      { agentId: 'orchestrator', label: 'Initialize incident triage graph', labelAr: 'تهيئة مخطط معالجة الحادث', spanKind: 'llm', spanName: 'orchestrator.triage', baseDurationMs: 380, baseTokensIn: 540, baseTokensOut: 160, toolHint: 'dag_dispatch', outputPreview: 'Assigned incident priority P2 and spawned triage DAG.' },
      { agentId: 'planner', label: 'Plan root-cause & patch sequence', labelAr: 'تخطيط تحليل السبب والرقعة', spanKind: 'llm', spanName: 'planner.sequence', baseDurationMs: 690, baseTokensIn: 780, baseTokensOut: 270, toolHint: 'risk_estimator', outputPreview: 'Sequenced retrieval -> anomaly SQL -> dry-run patch -> audit.' },
      { agentId: 'researcher', label: 'Lookup retry runbook & past postmortems', labelAr: 'البحث في دليل التشغيل والحوادث السابقة', spanKind: 'retrieval', spanName: 'tool.vector_search', baseDurationMs: 820, baseTokensIn: 1180, baseTokensOut: 290, toolHint: 'vector_search', outputPreview: 'Retrieved 4 matching postmortems from synthetic KB.' },
      { agentId: 'data_analyst', label: 'Profile timeout spike distribution', labelAr: 'تحليل توزيع ارتفاع المهلات', spanKind: 'tool', spanName: 'tool.zscore_detector', baseDurationMs: 920, baseTokensIn: 990, baseTokensOut: 250, toolHint: 'zscore_detector', outputPreview: 'Detected 3.4 sigma spike between 02:10–02:45 UTC.' },
      { agentId: 'coder', label: 'Emit jittered exponential backoff diff', labelAr: 'إنتاج رقعة التأخير الأسي العشوائي', spanKind: 'tool', spanName: 'tool.ast_diff', baseDurationMs: 1350, baseTokensIn: 1620, baseTokensOut: 610, toolHint: 'ast_diff', outputPreview: 'Patch +38 / -9 lines generated and type-checked cleanly.' },
      { agentId: 'reviewer', label: 'Verify patch invariants & edge cases', labelAr: 'التحقق من ثوابت الرقعة والحالات الحدية', spanKind: 'llm', spanName: 'reviewer.audit', baseDurationMs: 710, baseTokensIn: 1340, baseTokensOut: 240, toolHint: 'diff_auditor', outputPreview: 'Zero regressions detected across 14 simulated unit assertions.' },
      { agentId: 'safety', label: 'Check secret handling & rollout scope', labelAr: 'فحص الأسرار ونطاق الإطلاق', spanKind: 'tool', spanName: 'tool.pii_redactor', baseDurationMs: 310, baseTokensIn: 410, baseTokensOut: 95, toolHint: 'pii_redactor', outputPreview: 'Approved for staging simulation only.' },
    ],
    approvalGate: {
      title: 'Merge dry-run backoff patch to staging simulation',
      titleAr: 'دمج رقعة التأخير التجريبية في فرع المحاكاة',
      proposedAction: 'Promote patch diff #sim-774 to staging-sim ingestion worker cluster.',
      proposedActionAr: 'ترقية الرقعة sim-774 إلى عنقود المحاكاة التجريبي.',
      riskLevel: 'medium',
      reasoning: 'Code patch touches retry budget handling across ingestion queues.',
      reasoningAr: 'الرقعة تعدل إدارة ميزانية إعادة المحاولة في طوابير الاستقبال.',
    },
  },
  {
    id: 'tpl-arabic-compliance',
    title: 'Arabic Support Triage & Redaction',
    titleAr: 'فرز الدعم العربي وحجب البيانات الحساسة',
    description:
      'Normalizes Levantine/Gulf customer notes, retrieves SLA policy terms, drafts a compliant reply, and enforces PII redaction.',
    descriptionAr:
      'يوحد رسائل العملاء باللهجات العربية، ويسترجع سياسات الخدمة، ويصوغ رداً آمناً مع حجب البيانات الشخصية.',
    language: 'ar',
    agents: ['orchestrator', 'planner', 'arabic_nlp', 'researcher', 'writer', 'safety'],
    steps: [
      { agentId: 'orchestrator', label: 'Route Arabic compliance workflow', labelAr: 'توجيه مسار الامتثال العربي', spanKind: 'llm', spanName: 'orchestrator.route', baseDurationMs: 340, baseTokensIn: 490, baseTokensOut: 140, toolHint: 'dag_dispatch', outputPreview: 'Detected language=ar; routed to levant-ar-2.4 pipeline.' },
      { agentId: 'planner', label: 'Select dialect & policy checklist', labelAr: 'اختيار قائمة اللهجة والسياسة', spanKind: 'llm', spanName: 'planner.checklist', baseDurationMs: 590, baseTokensIn: 710, baseTokensOut: 220, toolHint: 'schema_validator', outputPreview: 'Assigned SLA classification & PII redaction gates.' },
      { agentId: 'arabic_nlp', label: 'Normalize dialect text & extract entities', labelAr: 'توحيد اللهجة واستخراج الكيانات', spanKind: 'retrieval', spanName: 'tool.dialect_normalizer', baseDurationMs: 740, baseTokensIn: 960, baseTokensOut: 280, toolHint: 'dialect_normalizer', outputPreview: 'Converted dialect phrasing to MSA; extracted 2 order refs.' },
      { agentId: 'researcher', label: 'Retrieve refund SLA policy article', labelAr: 'استرجاع مادة سياسة الاسترداد', spanKind: 'retrieval', spanName: 'tool.kb_index_lookup', baseDurationMs: 650, baseTokensIn: 840, baseTokensOut: 210, toolHint: 'kb_index_lookup', outputPreview: 'Matched SLA Policy Clause 4.2 (48h resolution window).' },
      { agentId: 'writer', label: 'Draft formal Arabic compliance reply', labelAr: 'صياغة رد امتثال عربي رسمي', spanKind: 'llm', spanName: 'writer.arabic_reply', baseDurationMs: 790, baseTokensIn: 1120, baseTokensOut: 390, toolHint: 'style_linter', outputPreview: 'Produced respectful MSA response adhering to brand tone.' },
      { agentId: 'safety', label: 'Redact national ID & phone fields', labelAr: 'حجب الرقم الوطني ورقم الهاتف', spanKind: 'tool', spanName: 'tool.pii_redactor', baseDurationMs: 280, baseTokensIn: 480, baseTokensOut: 90, toolHint: 'pii_redactor', outputPreview: 'Masked 2 sensitive spans before final output.' },
    ],
    approvalGate: {
      title: 'Release Arabic partial-refund compliance notice',
      titleAr: 'إصدار إشعار الامتثال للاسترداد الجزئي باللغة العربية',
      proposedAction: 'Queue Arabic compliance reply for customer batch #ar-209 (2 redacted identifiers).',
      proposedActionAr: 'إدراج رد الامتثال العربي ضمن دفعة العملاء ar-209 (تم حجب معرفين).',
      riskLevel: 'low',
      reasoning: 'Automated PII scrubbing succeeded; operator confirmation requested for external refund wording.',
      reasoningAr: 'نجح الحجب الآلي للبيانات؛ يطلب تأكيد المشغّل لصياغة الاسترداد الخارجية.',
    },
  },
];

// Utility to map edge source->target
export function findEdgeId(source: AgentId, target: AgentId): string | null {
  const edge = INITIAL_EDGES.find((e) => e.source === source && e.target === target);
  return edge ? edge.id : null;
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
  const m = Math.floor(ms / 60000);
  const s = Math.round((ms % 60000) / 1000);
  return `${m}m ${s}s`;
}

export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(2)}M`;
  if (tokens >= 1000) return `${(tokens / 1000).toFixed(1)}k`;
  return String(tokens);
}

export function formatCost(usd: number): string {
  if (usd >= 10) return `$${usd.toFixed(2)}`;
  if (usd >= 1) return `$${usd.toFixed(2)}`;
  return `$${usd.toFixed(3)}`;
}

export function formatRelativeTime(iso: string, lang: 'en' | 'ar'): string {
  const diffSec = Math.max(0, Math.round((ANCHOR_MS - Date.parse(iso)) / 1000));
  if (diffSec < 90) return lang === 'ar' ? 'الآن' : 'just now';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return lang === 'ar' ? `منذ ${diffMin} د` : `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return lang === 'ar' ? `منذ ${diffHr} س` : `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return lang === 'ar' ? `منذ ${diffDay} ي` : `${diffDay}d ago`;
}
