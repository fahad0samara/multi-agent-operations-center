'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AGENT_MAP,
  ANCHOR_MS,
  findEdgeId,
  INITIAL_AGENTS,
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOG,
  INITIAL_EDGES,
  INITIAL_RUNS,
  SIMULATION_TEMPLATES,
} from '@/lib/seed-data';
import type {
  ActiveFilters,
  AgentEdge,
  AgentId,
  AgentNode,
  AgentRun,
  ApprovalItem,
  AuditEntry,
  Language,
  LiveSimState,
  ModuleId,
  RunStep,
  TraceSpan,
} from '@/lib/types';

const STORAGE_KEY = 'maoc_ops_state_v1';

interface PersistedSlice {
  runs: AgentRun[];
  approvals: ApprovalItem[];
  auditLog: AuditEntry[];
  dailyBudget: number;
  language: Language;
  simCounter: number;
}

const DEFAULT_SIM: LiveSimState = {
  running: false,
  templateId: SIMULATION_TEMPLATES[0].id,
  runId: null,
  currentStepIndex: -1,
  completedStepIndexes: [],
  activeEdgeIds: [],
  activeAgentIds: [],
  failedAgentId: null,
  waitingApproval: false,
  outcomeMode: 'nominal',
  speed: 1,
  progressPct: 0,
  liveSpans: [],
  logs: [],
  finishedRunId: null,
};

interface OpsCenterContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  agents: AgentNode[];
  edges: AgentEdge[];
  runs: AgentRun[];
  filteredRuns: AgentRun[];
  approvals: ApprovalItem[];
  pendingApprovalsCount: number;
  auditLog: AuditEntry[];
  dailyBudget: number;
  setDailyBudget: (val: number) => void;
  filters: ActiveFilters;
  updateFilters: (patch: Partial<ActiveFilters>) => void;
  clearFilters: () => void;
  hasActiveFilters: boolean;
  selectedAgentId: AgentId | null;
  setSelectedAgentId: (id: AgentId | null) => void;
  selectedRunId: string | null;
  setSelectedRunId: (id: string | null) => void;
  traceRunId: string;
  setTraceRunId: (id: string) => void;
  openTraceForRun: (id: string) => void;
  cmdOpen: boolean;
  setCmdOpen: (open: boolean) => void;
  approveItem: (id: string) => void;
  rejectItem: (id: string) => void;
  editAndApproveItem: (id: string, editedAction: string) => void;
  resetDemoData: () => void;
  sim: LiveSimState;
  setSimTemplate: (templateId: string) => void;
  setSimOutcomeMode: (mode: LiveSimState['outcomeMode']) => void;
  setSimSpeed: (speed: LiveSimState['speed']) => void;
  startSimulation: () => void;
  stopSimulation: () => void;
  resetSimulation: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const OpsCenterContext = createContext<OpsCenterContextValue | null>(null);

export function OpsCenterProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [runs, setRuns] = useState<AgentRun[]>(INITIAL_RUNS);
  const [approvals, setApprovals] = useState<ApprovalItem[]>(INITIAL_APPROVALS);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(INITIAL_AUDIT_LOG);
  const [dailyBudget, setDailyBudget] = useState<number>(85);
  const [simCounter, setSimCounter] = useState<number>(1);
  const [hydrated, setHydrated] = useState(false);

  const [filters, setFilters] = useState<ActiveFilters>({
    agentId: 'all',
    status: 'all',
    dateRange: 'all',
    search: '',
  });

  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(null);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [traceRunId, setTraceRunId] = useState<string>(INITIAL_RUNS[4].id); // starts on a run with an error span for rich first impression
  const [cmdOpen, setCmdOpen] = useState(false);
  const [sim, setSim] = useState<LiveSimState>(DEFAULT_SIM);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const simTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Load persisted slice safely on client mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedSlice>;
          if (Array.isArray(parsed.runs) && parsed.runs.length > 0) setRuns(parsed.runs);
          if (Array.isArray(parsed.approvals)) setApprovals(parsed.approvals);
          if (Array.isArray(parsed.auditLog)) setAuditLog(parsed.auditLog);
          if (typeof parsed.dailyBudget === 'number' && parsed.dailyBudget >= 20) {
            setDailyBudget(parsed.dailyBudget);
          }
          if (parsed.language === 'en' || parsed.language === 'ar') {
            setLanguageState(parsed.language);
          }
          if (typeof parsed.simCounter === 'number') setSimCounter(parsed.simCounter);
        }
      } catch {
        // Ignore malformed storage
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist updates after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedSlice = {
        runs,
        approvals,
        auditLog,
        dailyBudget,
        language,
        simCounter,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, runs, approvals, auditLog, dailyBudget, language, simCounter]);

  // Keep <html> lang and dir synced for full Arabic RTL
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  // Global Cmd-K / Ctrl-K keyboard shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setSelectedAgentId(null);
        setSelectedRunId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (simTimerRef.current) window.clearTimeout(simTimerRef.current);
    };
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const updateFilters = useCallback((patch: Partial<ActiveFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({ agentId: 'all', status: 'all', dateRange: 'all', search: '' });
  }, []);

  const hasActiveFilters =
    filters.agentId !== 'all' ||
    filters.status !== 'all' ||
    filters.dateRange !== 'all' ||
    filters.search.trim().length > 0;

  const filteredRuns = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const maxAgeHours =
      filters.dateRange === '24h'
        ? 24
        : filters.dateRange === '7d'
        ? 24 * 7
        : filters.dateRange === '30d'
        ? 24 * 30
        : Infinity;

    return runs.filter((run) => {
      if (filters.agentId !== 'all' && !run.agents.includes(filters.agentId)) {
        return false;
      }
      if (filters.status !== 'all' && run.status !== filters.status) {
        return false;
      }
      if (maxAgeHours < Infinity) {
        const ageHours = (ANCHOR_MS - Date.parse(run.startedAt)) / (1000 * 3600);
        // Always include user-simulated runs in current window
        if (!run.isSimulatedByUser && ageHours > maxAgeHours) return false;
      }
      if (query) {
        const hay = `${run.id} ${run.goal} ${run.goalAr} ${run.agents.join(' ')} ${run.status}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [runs, filters]);

  const pendingApprovalsCount = useMemo(
    () => approvals.filter((a) => a.status === 'pending').length,
    [approvals]
  );

  const openTraceForRun = useCallback((id: string) => {
    setTraceRunId(id);
    setSelectedRunId(null);
    setActiveModule('traces');
  }, []);

  const appendAudit = useCallback(
    (action: AuditEntry['action'], targetId: string, detail: string) => {
      const entry: AuditEntry = {
        id: `aud-${Date.now().toString(36)}`,
        timestamp: new Date().toISOString(),
        actor: 'ops-lead@sim.local',
        action,
        targetId,
        detail,
      };
      setAuditLog((prev) => [entry, ...prev]);
    },
    []
  );

  const approveItem = useCallback(
    (id: string) => {
      const target = approvals.find((a) => a.id === id);
      if (!target || target.status !== 'pending') return;
      setApprovals((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'approved' } : a))
      );
      setRuns((prev) =>
        prev.map((r) =>
          r.id === target.runId && r.status === 'waiting-approval'
            ? { ...r, status: 'succeeded' }
            : r
        )
      );
      appendAudit('approved', id, `Approved action for ${target.runId}: ${target.title}`);
      showToast(language === 'ar' ? `تمت الموافقة على ${id}` : `Approved ${id} · audit log updated`);
    },
    [approvals, appendAudit, language, showToast]
  );

  const rejectItem = useCallback(
    (id: string) => {
      const target = approvals.find((a) => a.id === id);
      if (!target || target.status !== 'pending') return;
      setApprovals((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'rejected' } : a))
      );
      setRuns((prev) =>
        prev.map((r) =>
          r.id === target.runId && r.status === 'waiting-approval'
            ? { ...r, status: 'failed' }
            : r
        )
      );
      appendAudit('rejected', id, `Rejected action for ${target.runId}: ${target.title}`);
      showToast(language === 'ar' ? `تم رفض ${id}` : `Rejected ${id} · audit log updated`);
    },
    [approvals, appendAudit, language, showToast]
  );

  const editAndApproveItem = useCallback(
    (id: string, editedAction: string) => {
      const target = approvals.find((a) => a.id === id);
      if (!target || target.status !== 'pending') return;
      setApprovals((prev) =>
        prev.map((a) =>
          a.id === id
            ? { ...a, status: 'edited', editedAction: editedAction.trim() }
            : a
        )
      );
      setRuns((prev) =>
        prev.map((r) =>
          r.id === target.runId && r.status === 'waiting-approval'
            ? { ...r, status: 'succeeded' }
            : r
        )
      );
      appendAudit(
        'edited',
        id,
        `Edited & approved ${target.runId}: "${editedAction.trim()}"`
      );
      showToast(
        language === 'ar' ? `تم تعديل والموافقة على ${id}` : `Edited & approved ${id}`
      );
    },
    [approvals, appendAudit, language, showToast]
  );

  const resetDemoData = useCallback(() => {
    if (simTimerRef.current) window.clearTimeout(simTimerRef.current);
    setRuns(INITIAL_RUNS);
    setApprovals(INITIAL_APPROVALS);
    setAuditLog([
      {
        id: `aud-${Date.now().toString(36)}`,
        timestamp: new Date().toISOString(),
        actor: 'ops-lead@sim.local',
        action: 'reset',
        targetId: 'workspace',
        detail: 'Reset workspace to deterministic synthetic seed data.',
      },
      ...INITIAL_AUDIT_LOG,
    ]);
    setDailyBudget(85);
    setSimCounter(1);
    setSim(DEFAULT_SIM);
    setTraceRunId(INITIAL_RUNS[4].id);
    clearFilters();
    showToast(language === 'ar' ? 'تمت إعادة تعيين البيانات التجريبية' : 'Demo data reset to seeded state');
  }, [clearFilters, language, showToast]);

  // Live simulation controls
  const setSimTemplate = useCallback((templateId: string) => {
    setSim((prev) => (prev.running ? prev : { ...prev, templateId, finishedRunId: null }));
  }, []);

  const setSimOutcomeMode = useCallback((outcomeMode: LiveSimState['outcomeMode']) => {
    setSim((prev) => (prev.running ? prev : { ...prev, outcomeMode }));
  }, []);

  const setSimSpeed = useCallback((speed: LiveSimState['speed']) => {
    setSim((prev) => ({ ...prev, speed }));
  }, []);

  const stopSimulation = useCallback(() => {
    if (simTimerRef.current) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    setSim((prev) => ({
      ...prev,
      running: false,
      activeEdgeIds: [],
      activeAgentIds: [],
    }));
  }, []);

  const resetSimulation = useCallback(() => {
    if (simTimerRef.current) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    setSim((prev) => ({
      ...DEFAULT_SIM,
      templateId: prev.templateId,
      outcomeMode: prev.outcomeMode,
      speed: prev.speed,
    }));
  }, []);

  // Store refs for simulation loop so speed changes apply smoothly
  const simSpeedRef = useRef<LiveSimState['speed']>(1);
  useEffect(() => {
    simSpeedRef.current = sim.speed;
  }, [sim.speed]);

  const startSimulation = useCallback(() => {
    if (simTimerRef.current) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }

    const template =
      SIMULATION_TEMPLATES.find((t) => t.id === sim.templateId) || SIMULATION_TEMPLATES[0];
    const outcomeMode = sim.outcomeMode;
    const runId = `sim-${String(1000 + simCounter).padStart(4, '0')}`;
    setSimCounter((c) => c + 1);

    const totalSteps = template.steps.length;
    const failAtIndex = outcomeMode === 'failure' ? Math.max(2, totalSteps - 3) : -1;
    const builtSpans: TraceSpan[] = [];
    const builtSteps: RunStep[] = [];
    let offsetMs = 0;

    setSim({
      running: true,
      templateId: template.id,
      runId,
      currentStepIndex: 0,
      completedStepIndexes: [],
      activeEdgeIds: [],
      activeAgentIds: [template.steps[0].agentId],
      failedAgentId: null,
      waitingApproval: false,
      outcomeMode,
      speed: simSpeedRef.current,
      progressPct: 6,
      liveSpans: [],
      logs: [
        {
          timestamp: new Date().toISOString().slice(11, 19),
          agentId: 'orchestrator',
          text: `Initialized synthetic run ${runId} (${template.title})`,
          level: 'info',
        },
      ],
      finishedRunId: null,
    });

    const runStep = (idx: number) => {
      const stepTpl = template.steps[idx];
      const prevAgentId = idx > 0 ? template.steps[idx - 1].agentId : null;
      const edgeId = prevAgentId ? findEdgeId(prevAgentId, stepTpl.agentId) : null;
      const isFail = idx === failAtIndex;
      const isWaitGate = outcomeMode === 'approval' && idx === totalSteps - 1;

      const stepDur = stepTpl.baseDurationMs;
      const stepTokens = stepTpl.baseTokensIn + stepTpl.baseTokensOut;
      const stepCost = Number((AGENT_MAP[stepTpl.agentId].costPerRun * 1.05).toFixed(4));
      const errMsg = isFail
        ? `SimulatedTimeout: ${stepTpl.toolHint} exceeded latency budget (4500ms)`
        : undefined;

      // Mark active edge + node entering
      setSim((prev) => ({
        ...prev,
        currentStepIndex: idx,
        activeEdgeIds: edgeId ? [edgeId] : [],
        activeAgentIds: [stepTpl.agentId],
        progressPct: Math.round(((idx + 0.45) / totalSteps) * 100),
        logs: [
          ...prev.logs,
          {
            timestamp: new Date().toISOString().slice(11, 19),
            agentId: stepTpl.agentId,
            text: `Executing ${stepTpl.label} (${stepTpl.spanName})`,
            level: 'info',
          },
        ],
      }));

      const delayMs = Math.max(240, Math.round(stepDur / simSpeedRef.current));
      simTimerRef.current = window.setTimeout(() => {
        const span: TraceSpan = {
          id: `${runId}-sp-${idx + 1}`,
          runId,
          parentId: idx === 0 ? null : `${runId}-sp-1`,
          agentId: stepTpl.agentId,
          name: stepTpl.spanName,
          kind: stepTpl.spanKind,
          startOffsetMs: offsetMs,
          durationMs: stepDur,
          tokensIn: stepTpl.baseTokensIn,
          tokensOut: stepTpl.baseTokensOut,
          cost: stepCost,
          status: isFail ? 'error' : isWaitGate ? 'waiting' : 'ok',
          errorMessage: errMsg,
          attributes: {
            model: AGENT_MAP[stepTpl.agentId].model,
            tool: stepTpl.toolHint,
            simulated: true,
            outcome_profile: outcomeMode,
          },
          payloadPreview: {
            input: JSON.stringify({ run_id: runId, step: idx + 1, tool: stepTpl.toolHint }, null, 2),
            output: isFail
              ? JSON.stringify({ error: errMsg }, null, 2)
              : JSON.stringify({ status: isWaitGate ? 'paused_for_approval' : 'ok', summary: stepTpl.outputPreview }, null, 2),
          },
        };
        builtSpans.push(span);

        const stepRecord: RunStep = {
          id: `${runId}-s${idx + 1}`,
          agentId: stepTpl.agentId,
          label: stepTpl.label,
          labelAr: stepTpl.labelAr,
          startOffsetMs: offsetMs,
          durationMs: stepDur,
          tokens: stepTokens,
          cost: stepCost,
          status: isFail ? 'failed' : isWaitGate ? 'waiting-approval' : 'succeeded',
          errorMessage: errMsg,
        };
        builtSteps.push(stepRecord);
        offsetMs += stepDur + 90;

        if (isFail || isWaitGate || idx === totalSteps - 1) {
          const finalStatus: AgentRun['status'] = isFail
            ? 'failed'
            : isWaitGate
            ? 'waiting-approval'
            : 'succeeded';

          const newRun: AgentRun = {
            id: runId,
            goal: template.title,
            goalAr: template.titleAr,
            agents: template.agents,
            status: finalStatus,
            durationMs: offsetMs,
            tokens: builtSteps.reduce((s, st) => s + st.tokens, 0),
            cost: Number(builtSteps.reduce((s, st) => s + st.cost, 0).toFixed(4)),
            startedAt: new Date().toISOString(),
            environment: 'staging-sim',
            language: template.language,
            steps: builtSteps,
            spans: builtSpans,
            isSimulatedByUser: true,
          };

          setRuns((prev) => [newRun, ...prev]);
          setTraceRunId(runId);

          if (isWaitGate && template.approvalGate) {
            const newApproval: ApprovalItem = {
              id: `apr-${runId.slice(-4)}`,
              runId,
              agentId: stepTpl.agentId,
              title: template.approvalGate.title,
              titleAr: template.approvalGate.titleAr,
              proposedAction: template.approvalGate.proposedAction,
              proposedActionAr: template.approvalGate.proposedActionAr,
              riskLevel: template.approvalGate.riskLevel,
              reasoningSummary: template.approvalGate.reasoning,
              reasoningSummaryAr: template.approvalGate.reasoningAr,
              slaDeadlineAt: new Date(Date.now() + 25 * 60 * 1000).toISOString(),
              status: 'pending',
              createdAt: new Date().toISOString(),
            };
            setApprovals((prev) => [newApproval, ...prev]);
          }

          appendAudit(
            'simulated',
            runId,
            `Simulated ${template.title} → ${finalStatus}`
          );

          setSim((prev) => ({
            ...prev,
            running: false,
            completedStepIndexes: [...prev.completedStepIndexes, idx],
            activeEdgeIds: [],
            activeAgentIds: isWaitGate ? [stepTpl.agentId] : [],
            failedAgentId: isFail ? stepTpl.agentId : null,
            waitingApproval: isWaitGate,
            progressPct: isFail ? prev.progressPct : 100,
            liveSpans: [...builtSpans],
            finishedRunId: runId,
            logs: [
              ...prev.logs,
              {
                timestamp: new Date().toISOString().slice(11, 19),
                agentId: stepTpl.agentId,
                text: isFail
                  ? `FAILED: ${errMsg}`
                  : isWaitGate
                  ? `Paused at human approval gate (${runId} added to Approvals & Runs).`
                  : `Completed ${runId} · saved to Runs & Traces.`,
                level: isFail ? 'error' : isWaitGate ? 'warn' : 'info',
              },
            ],
          }));

          showToast(
            language === 'ar'
              ? `اكتملت المحاكاة ${runId}`
              : `Simulation ${runId} saved to Runs & Traces`
          );
          return;
        }

        setSim((prev) => ({
          ...prev,
          completedStepIndexes: [...prev.completedStepIndexes, idx],
          liveSpans: [...builtSpans],
          progressPct: Math.round(((idx + 1) / totalSteps) * 100),
          logs: [
            ...prev.logs,
            {
              timestamp: new Date().toISOString().slice(11, 19),
              agentId: stepTpl.agentId,
              text: stepTpl.outputPreview,
              level: 'info',
            },
          ],
        }));

        runStep(idx + 1);
      }, delayMs);
    };

    runStep(0);
  }, [sim.templateId, sim.outcomeMode, simCounter, appendAudit, language, showToast]);

  // Overlay live queue changes subtly onto agent nodes during simulation
  const agents = useMemo(() => {
    if (!sim.running && !sim.failedAgentId && !sim.waitingApproval) return INITIAL_AGENTS;
    return INITIAL_AGENTS.map((a) => {
      if (sim.failedAgentId === a.id) return { ...a, status: 'degraded' as const };
      if (sim.activeAgentIds.includes(a.id)) {
        return {
          ...a,
          status: sim.waitingApproval ? ('waiting' as const) : ('active' as const),
          queueDepth: a.queueDepth + 1,
        };
      }
      return a;
    });
  }, [sim.running, sim.activeAgentIds, sim.failedAgentId, sim.waitingApproval]);

  const edges = useMemo(() => {
    if (sim.activeEdgeIds.length === 0) return INITIAL_EDGES;
    return INITIAL_EDGES.map((e) =>
      sim.activeEdgeIds.includes(e.id) ? { ...e, active: true } : e
    );
  }, [sim.activeEdgeIds]);

  const value = useMemo<OpsCenterContextValue>(
    () => ({
      language,
      setLanguage,
      activeModule,
      setActiveModule,
      agents,
      edges,
      runs,
      filteredRuns,
      approvals,
      pendingApprovalsCount,
      auditLog,
      dailyBudget,
      setDailyBudget,
      filters,
      updateFilters,
      clearFilters,
      hasActiveFilters,
      selectedAgentId,
      setSelectedAgentId,
      selectedRunId,
      setSelectedRunId,
      traceRunId,
      setTraceRunId,
      openTraceForRun,
      cmdOpen,
      setCmdOpen,
      approveItem,
      rejectItem,
      editAndApproveItem,
      resetDemoData,
      sim,
      setSimTemplate,
      setSimOutcomeMode,
      setSimSpeed,
      startSimulation,
      stopSimulation,
      resetSimulation,
      toast,
      showToast,
    }),
    [
      language,
      setLanguage,
      activeModule,
      agents,
      edges,
      runs,
      filteredRuns,
      approvals,
      pendingApprovalsCount,
      auditLog,
      dailyBudget,
      filters,
      updateFilters,
      clearFilters,
      hasActiveFilters,
      selectedAgentId,
      selectedRunId,
      traceRunId,
      openTraceForRun,
      cmdOpen,
      approveItem,
      rejectItem,
      editAndApproveItem,
      resetDemoData,
      sim,
      setSimTemplate,
      setSimOutcomeMode,
      setSimSpeed,
      startSimulation,
      stopSimulation,
      resetSimulation,
      toast,
      showToast,
    ]
  );

  return (
    <OpsCenterContext.Provider value={value}>{children}</OpsCenterContext.Provider>
  );
}

export function useOpsCenter() {
  const ctx = useContext(OpsCenterContext);
  if (!ctx) throw new Error('useOpsCenter must be used inside OpsCenterProvider');
  return ctx;
}
