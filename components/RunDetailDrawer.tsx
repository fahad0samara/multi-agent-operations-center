'use client';

import React from 'react';
import { Activity, AlertCircle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useOpsCenter } from './OpsCenterProvider';
import { getTranslations } from '@/lib/i18n';
import { AGENT_MAP, formatCost, formatDuration, formatTokens } from '@/lib/seed-data';
import { RunStatusBadge } from './StatusPill';

export function RunDetailDrawer() {
  const {
    language,
    runs,
    selectedRunId,
    setSelectedRunId,
    openTraceForRun,
    setSelectedAgentId,
  } = useOpsCenter();
  const t = getTranslations(language);
  const run = selectedRunId ? runs.find((r) => r.id === selectedRunId) : null;

  const totalDur = run ? Math.max(run.durationMs, ...run.steps.map((s) => s.startOffsetMs + s.durationMs), 1) : 1;

  return (
    <AnimatePresence>
      {run && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSelectedRunId(null)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: language === 'ar' ? -560 : 560, opacity: 0.8 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: language === 'ar' ? -560 : 560, opacity: 0.8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed inset-y-0 z-50 flex w-full max-w-[580px] flex-col border-white/[0.1] bg-[#0d121a] shadow-2xl ${
              language === 'ar' ? 'left-0 border-r' : 'right-0 border-l'
            }`}
            aria-label={run.id}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[13px] font-semibold text-sky-300">
                    {run.id}
                  </span>
                  <RunStatusBadge status={run.status} label={t.status[run.status]} />
                  <span className="text-[11px] text-slate-400">
                    {run.environment} · {run.language.toUpperCase()}
                  </span>
                </div>
                <h2 className="mt-1.5 text-[16px] font-semibold text-slate-100 leading-snug">
                  {language === 'ar' ? run.goalAr : run.goal}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRunId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {/* Summary strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                  <div className="text-[10px] uppercase tracking-[0.06em] text-slate-400">
                    {t.runs.drawer.totalDuration}
                  </div>
                  <div className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-white">
                    {formatDuration(run.durationMs)}
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                  <div className="text-[10px] uppercase tracking-[0.06em] text-slate-400">
                    {t.runs.drawer.totalTokens}
                  </div>
                  <div className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-white">
                    {formatTokens(run.tokens)}
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                  <div className="text-[10px] uppercase tracking-[0.06em] text-slate-400">
                    {t.runs.drawer.totalCost}
                  </div>
                  <div className="mt-1 font-mono text-[15px] font-semibold tabular-nums text-white">
                    {formatCost(run.cost)}
                  </div>
                </div>
              </div>

              {/* Jump to trace */}
              <button
                type="button"
                onClick={() => openTraceForRun(run.id)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/12 px-4 py-2 text-[12.5px] font-medium text-sky-300 hover:bg-sky-500/20 transition-colors"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>{t.runs.drawer.openTrace}</span>
              </button>

              {/* Step Timeline / Gantt */}
              <section>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                    {t.runs.drawer.timeline}
                  </h3>
                  <div className="flex items-center gap-4 font-mono text-[10px] text-slate-500 tabular-nums">
                    <span>0ms</span>
                    <span>{formatDuration(Math.round(totalDur / 2))}</span>
                    <span>{formatDuration(totalDur)}</span>
                  </div>
                </div>

                <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#090d13]">
                  {run.steps.map((step) => {
                    const agent = AGENT_MAP[step.agentId];
                    const leftPct = (step.startOffsetMs / totalDur) * 100;
                    const widthPct = Math.max(4, (step.durationMs / totalDur) * 100);
                    const barColor =
                      step.status === 'failed'
                        ? '#fb7185'
                        : step.status === 'waiting-approval'
                        ? '#fbbf24'
                        : step.status === 'running'
                        ? '#38bdf8'
                        : agent.color;

                    return (
                      <div key={step.id} className="px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2 text-[12px]">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRunId(null);
                              setSelectedAgentId(step.agentId);
                            }}
                            className="font-medium text-slate-200 hover:text-sky-300 truncate text-start"
                          >
                            {language === 'ar' ? step.labelAr : step.label}
                          </button>
                          <div className="flex items-center gap-2.5 shrink-0 font-mono text-[11px] tabular-nums text-slate-400">
                            <span>{formatDuration(step.durationMs)}</span>
                            <span>{formatTokens(step.tokens)}</span>
                            <span>{formatCost(step.cost)}</span>
                          </div>
                        </div>

                        {/* Gantt track */}
                        <div className="relative mt-2 h-4 w-full overflow-hidden rounded bg-white/[0.04]">
                          <div
                            className="absolute top-0.5 bottom-0.5 rounded-[3px] transition-all"
                            style={{
                              left: `${Math.min(leftPct, 96)}%`,
                              width: `${Math.min(widthPct, 100 - leftPct)}%`,
                              backgroundColor: barColor,
                              opacity: 0.85,
                            }}
                          />
                        </div>

                        {step.errorMessage && (
                          <div className="mt-1.5 flex items-start gap-1.5 rounded bg-rose-500/10 px-2.5 py-1.5 font-mono text-[11px] text-rose-300">
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{step.errorMessage}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
