'use client';

import React from 'react';
import { Filter, Wrench, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useOpsCenter } from './OpsCenterProvider';
import { getTranslations } from '@/lib/i18n';
import { formatCost, formatDuration, formatRelativeTime } from '@/lib/seed-data';
import { AgentStatusText, RunStatusBadge } from './StatusPill';

export function AgentDrawer() {
  const {
    language,
    agents,
    runs,
    selectedAgentId,
    setSelectedAgentId,
    setSelectedRunId,
    updateFilters,
    setActiveModule,
  } = useOpsCenter();
  const t = getTranslations(language);
  const agent = selectedAgentId ? agents.find((a) => a.id === selectedAgentId) : null;

  const recentRuns = agent
    ? runs.filter((r) => r.agents.includes(agent.id)).slice(0, 6)
    : [];

  return (
    <AnimatePresence>
      {agent && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSelectedAgentId(null)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: language === 'ar' ? -420 : 420, opacity: 0.8 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: language === 'ar' ? -420 : 420, opacity: 0.8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed inset-y-0 z-50 flex w-full max-w-[420px] flex-col border-white/[0.1] bg-[#0d121a] shadow-2xl ${
              language === 'ar' ? 'left-0 border-r' : 'right-0 border-l'
            }`}
            aria-label={agent.name}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: agent.color }}
                  />
                  <h2 className="text-[18px] font-semibold tracking-tight text-white truncate">
                    {language === 'ar' ? agent.nameAr : agent.name}
                  </h2>
                  <AgentStatusText status={agent.status} label={t.status[agent.status]} />
                </div>
                <p className="mt-1 text-[13px] text-slate-400">
                  {language === 'ar' ? agent.roleAr : agent.role}
                </p>
                <div className="mt-1.5 font-mono text-[12px] text-slate-400">
                  {agent.id} · {agent.model}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAgentId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label={t.graph.inspector.close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Quick cross-filter action */}
              <button
                type="button"
                onClick={() => {
                  updateFilters({ agentId: agent.id });
                  setSelectedAgentId(null);
                  setActiveModule('runs');
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[12px] font-medium text-sky-300 hover:bg-sky-500/20 transition-colors"
              >
                <Filter className="h-3.5 w-3.5" />
                <span>{t.graph.inspector.filterByAgent}</span>
              </button>

              {/* Stats grid */}
              <section>
                <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                  {t.graph.inspector.metrics}
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: t.graph.inspector.avgLatency, value: formatDuration(agent.avgLatencyMs) },
                    { label: t.graph.inspector.successRate, value: `${agent.successRate.toFixed(1)}%` },
                    { label: t.graph.inspector.costPerRun, value: formatCost(agent.costPerRun) },
                    { label: t.graph.inspector.throughput, value: `${agent.throughputPerMin}/m` },
                    { label: t.graph.inspector.queueDepth, value: String(agent.queueDepth) },
                    { label: t.graph.inspector.runs24h, value: String(agent.totalRuns24h) },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"
                    >
                      <div className="text-[10px] uppercase tracking-[0.05em] text-slate-400 truncate">
                        {item.label}
                      </div>
                      <div className="mt-1 font-mono text-[14px] font-semibold tabular-nums text-slate-100">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* System prompt summary */}
              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                  {t.graph.inspector.promptSummary}
                </h3>
                <p className="rounded-lg border border-white/[0.07] bg-[#090d13] px-3.5 py-3 text-[13px] leading-relaxed text-slate-300">
                  {language === 'ar'
                    ? agent.systemPromptSummaryAr
                    : agent.systemPromptSummary}
                </p>
              </section>

              {/* Tools */}
              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                  {t.graph.inspector.tools}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {agent.tools.map((tool) => (
                    <span
                      key={tool}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[12px] text-slate-200"
                    >
                      <Wrench className="h-3 w-3 text-slate-400" />
                      {tool}
                    </span>
                  ))}
                </div>
              </section>

              {/* Recent Runs */}
              <section>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                  {t.graph.inspector.recentRuns}
                </h3>
                <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.07] bg-[#0a0f16]">
                  {recentRuns.map((run) => (
                    <button
                      key={run.id}
                      type="button"
                      onClick={() => {
                        setSelectedAgentId(null);
                        setSelectedRunId(run.id);
                      }}
                      className="flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-start hover:bg-white/[0.04] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[12px] text-sky-300">
                            {run.id}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {formatRelativeTime(run.startedAt, language)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[12.5px] text-slate-300">
                          {language === 'ar' ? run.goalAr : run.goal}
                        </p>
                      </div>
                      <RunStatusBadge status={run.status} label={t.status[run.status]} />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
