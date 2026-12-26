'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckSquare,
  Coins,
  Download,
  GitFork,
  Languages,
  LayoutDashboard,
  ListChecks,
  Menu,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useOpsCenter } from './OpsCenterProvider';
import { OverviewView } from './views/OverviewView';
import { GraphView } from './views/GraphView';
import { RunsView } from './views/RunsView';
import { TracesView } from './views/TracesView';
import { EvaluationView } from './views/EvaluationView';
import { ApprovalsView } from './views/ApprovalsView';
import { CostLatencyView } from './views/CostLatencyView';
import { SimulateView } from './views/SimulateView';
import { getTranslations } from '@/lib/i18n';
import {
  exportAuditJson,
  exportEvalCsv,
  exportRunsCsv,
  exportRunsJson,
} from '@/lib/export';
import { INITIAL_EVAL_CASES } from '@/lib/seed-data';
import type { AgentId, DateRangeKey, ModuleId, RunStatus } from '@/lib/types';

export function OpsShell() {
  const {
    language,
    setLanguage,
    activeModule,
    setActiveModule,
    agents,
    filteredRuns,
    auditLog,
    pendingApprovalsCount,
    filters,
    updateFilters,
    clearFilters,
    hasActiveFilters,
    setCmdOpen,
    resetDemoData,
    sim,
    toast,
  } = useOpsCenter();

  const t = getTranslations(language);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const navItems: { id: ModuleId; label: string; icon: React.ReactNode; badge?: number; live?: boolean }[] = [
    { id: 'overview', label: t.nav.overview, icon: <LayoutDashboard className="h-4 w-4 shrink-0" /> },
    { id: 'graph', label: t.nav.graph, icon: <GitFork className="h-4 w-4 shrink-0" /> },
    { id: 'runs', label: t.nav.runs, icon: <ListChecks className="h-4 w-4 shrink-0" /> },
    { id: 'traces', label: t.nav.traces, icon: <Activity className="h-4 w-4 shrink-0" /> },
    { id: 'evaluation', label: t.nav.evaluation, icon: <BarChart3 className="h-4 w-4 shrink-0" /> },
    {
      id: 'approvals',
      label: t.nav.approvals,
      icon: <CheckSquare className="h-4 w-4 shrink-0" />,
      badge: pendingApprovalsCount,
    },
    { id: 'cost', label: t.nav.cost, icon: <Coins className="h-4 w-4 shrink-0" /> },
    {
      id: 'simulate',
      label: t.nav.simulate,
      icon: <Play className="h-4 w-4 shrink-0" />,
      live: sim.running,
    },
  ];

  const moduleMeta: Record<ModuleId, { title: string; subtitle: string }> = {
    overview: { title: t.appTitle, subtitle: t.overview.subtitle },
    graph: { title: t.graph.title, subtitle: t.graph.subtitle },
    runs: { title: t.runs.title, subtitle: t.runs.subtitle },
    traces: { title: t.traces.title, subtitle: t.traces.subtitle },
    evaluation: { title: t.evaluation.title, subtitle: t.evaluation.subtitle },
    approvals: { title: t.approvals.title, subtitle: t.approvals.subtitle },
    cost: { title: t.cost.title, subtitle: t.cost.subtitle },
    simulate: { title: t.simulate.title, subtitle: t.simulate.subtitle },
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#0a0e14]">
      {/* Brand mark */}
      <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-4">
        <button
          type="button"
          onClick={() => {
            setActiveModule('overview');
            setMobileNavOpen(false);
          }}
          className="flex items-center gap-2.5 text-start"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-500/15 text-sky-300 shrink-0">
            <GitFork className="h-4 w-4" />
          </span>
          <span className="text-[14px] font-semibold tracking-tight text-white whitespace-nowrap">
            {t.appName}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Primary">
        {navItems.map((item) => {
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveModule(item.id);
                setMobileNavOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-sky-500/14 text-sky-200 border border-sky-500/25'
                  : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className={active ? 'text-sky-300' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-amber-300">
                  {item.badge}
                </span>
              )}
              {item.live && (
                <span className="h-2 w-2 rounded-full bg-sky-400 shrink-0" aria-label="running" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom quick utility */}
      <div className="border-t border-white/[0.08] p-3">
        <button
          type="button"
          onClick={() => {
            setActiveModule('simulate');
            setMobileNavOpen(false);
          }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-3 py-2 text-[12.5px] font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap"
        >
          <Play className="h-3.5 w-3.5" />
          <span>{t.nav.simulate}</span>
        </button>
      </div>
    </div>
  );

  const renderActiveView = () => {
    switch (activeModule) {
      case 'overview':
        return <OverviewView />;
      case 'graph':
        return <GraphView />;
      case 'runs':
        return <RunsView />;
      case 'traces':
        return <TracesView />;
      case 'evaluation':
        return <EvaluationView />;
      case 'approvals':
        return <ApprovalsView />;
      case 'cost':
        return <CostLatencyView />;
      case 'simulate':
        return <SimulateView />;
      default:
        return <OverviewView />;
    }
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#080b10] text-[#e6ecf5]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[228px] lg:shrink-0 border-white/[0.08] ltr:border-r rtl:border-l">
        {renderSidebarContent()}
      </aside>

      {/* Mobile slide-over sidebar */}
      <AnimatePresence>
        {mobileNavOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 z-40 bg-black/70 lg:hidden"
            />
            <motion.aside
              initial={{ x: language === 'ar' ? 260 : -260 }}
              animate={{ x: 0 }}
              exit={{ x: language === 'ar' ? 260 : -260 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`fixed inset-y-0 z-50 w-[240px] border-white/[0.1] lg:hidden ${
                language === 'ar' ? 'right-0 border-l' : 'left-0 border-r'
              }`}
            >
              {renderSidebarContent()}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent compact amber synthetic demo banner */}
        <div
          role="status"
          className="sticky top-0 z-30 flex h-[24px] items-center justify-center gap-2 border-b border-amber-500/35 bg-[#1c1406]/95 px-3 text-[11px] font-semibold tracking-[0.04em] text-amber-200 backdrop-blur-sm"
        >
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span className="truncate">{t.demoBanner}</span>
        </div>

        {/* Slim top utility bar */}
        <header className="sticky top-[24px] z-20 flex h-11 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#090d13]/92 px-3.5 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-white/[0.08] p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Cmd-K trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="inline-flex h-8 w-[160px] sm:w-[230px] items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0e131b] px-2.5 text-[12px] text-slate-400 hover:border-white/[0.18] hover:text-slate-200 transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.topbar.searchPlaceholder}</span>
              </span>
              <kbd className="hidden sm:inline rounded border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Export menu */}
            <div ref={exportRef} className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((o) => !o)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0e131b] px-2.5 text-[12px] font-medium text-slate-200 hover:border-white/[0.2] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.topbar.export}</span>
              </button>

              {exportOpen && (
                <div className="absolute top-10 end-0 z-40 w-48 overflow-hidden rounded-xl border border-white/[0.12] bg-[#101621] p-1 shadow-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      exportRunsCsv(filteredRuns);
                      setExportOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[12px] text-slate-200 hover:bg-white/[0.06]"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-400" />
                    <span>{t.topbar.exportRunsCsv}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportRunsJson(filteredRuns);
                      setExportOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[12px] text-slate-200 hover:bg-white/[0.06]"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-400" />
                    <span>{t.topbar.exportRunsJson}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportEvalCsv(INITIAL_EVAL_CASES);
                      setExportOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[12px] text-slate-200 hover:bg-white/[0.06]"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-400" />
                    <span>{t.topbar.exportEvalCsv}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportAuditJson(auditLog);
                      setExportOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[12px] text-slate-200 hover:bg-white/[0.06]"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-400" />
                    <span>{t.topbar.exportAuditJson}</span>
                  </button>
                  <div className="my-1 border-t border-white/[0.08]" />
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      setExportOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-[12px] text-amber-300 hover:bg-amber-500/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{t.topbar.resetData}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Language / RTL toggle */}
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0e131b] px-2.5 text-[12px] font-medium text-slate-200 hover:border-white/[0.2] whitespace-nowrap"
              aria-label="Toggle language and RTL direction"
            >
              <Languages className="h-3.5 w-3.5 text-sky-300" />
              <span>{t.topbar.langToggle}</span>
            </button>
          </div>
        </header>

        {/* Main scrollable viewport */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3.5 py-2.5">
          {/* Compressed Title + Inline Cross-Filter Row (wraps only <760px) */}
          <div className="mb-2.5 flex flex-col gap-2 min-[760px]:flex-row min-[760px]:items-center min-[760px]:justify-between">
            <div className="min-w-0 flex-1">
              <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.025em] text-white truncate">
                {moduleMeta[activeModule].title}
              </h1>
              <p className="text-[12px] text-slate-400 truncate">
                {moduleMeta[activeModule].subtitle}
              </p>
            </div>

            {/* Cross-filters: inline right of title on >=760px */}
            <div className="flex flex-wrap min-[760px]:flex-nowrap items-center gap-1.5 shrink-0">
              <select
                value={filters.agentId}
                onChange={(e) =>
                  updateFilters({ agentId: e.target.value as AgentId | 'all' })
                }
                aria-label={t.filters.agent}
                className="h-7 rounded-lg border border-white/[0.1] bg-[#0e131b] px-2 text-[11.5px] text-slate-200 focus:border-sky-500/50 focus:outline-none max-w-[132px]"
              >
                <option value="all">{t.filters.allAgents}</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {language === 'ar' ? a.nameAr : a.name}
                  </option>
                ))}
              </select>

              <select
                value={filters.status}
                onChange={(e) =>
                  updateFilters({ status: e.target.value as RunStatus | 'all' })
                }
                aria-label={t.filters.status}
                className="h-7 rounded-lg border border-white/[0.1] bg-[#0e131b] px-2 text-[11.5px] text-slate-200 focus:border-sky-500/50 focus:outline-none max-w-[132px]"
              >
                <option value="all">{t.filters.allStatuses}</option>
                <option value="running">{t.status.running}</option>
                <option value="succeeded">{t.status.succeeded}</option>
                <option value="failed">{t.status.failed}</option>
                <option value="waiting-approval">{t.status['waiting-approval']}</option>
              </select>

              <div className="inline-flex h-7 items-center rounded-lg border border-white/[0.1] bg-[#0e131b] p-0.5">
                {([
                  { id: '24h', label: t.filters.range24h },
                  { id: '7d', label: t.filters.range7d },
                  { id: '30d', label: t.filters.range30d },
                  { id: 'all', label: t.filters.rangeAll },
                ] as { id: DateRangeKey; label: string }[]).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => updateFilters({ dateRange: r.id })}
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      filters.dateRange === r.id
                        ? 'bg-sky-500/18 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2 text-[11px] font-medium text-slate-300 hover:bg-white/[0.09] whitespace-nowrap"
                  aria-label={t.filters.clear}
                  title={t.filters.clear}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {renderActiveView()}
        </main>
      </div>

      {/* Subtle Toast feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-4 left-1/2 z-[80] -translate-x-1/2 rounded-lg border border-sky-500/35 bg-[#101826] px-4 py-2 text-[12.5px] font-medium text-sky-100 shadow-2xl whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
