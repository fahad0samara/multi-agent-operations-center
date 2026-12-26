'use client';

import React from 'react';
import {
  Activity,
  CheckCircle2,
  CheckSquare,
  ListChecks,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { useOpsCenter } from '../OpsCenterProvider';
import { AgentGraph } from '../AgentGraph';
import { getTranslations } from '@/lib/i18n';
import {
  AGENT_MAP,
  formatCost,
  formatDuration,
  SIMULATION_TEMPLATES,
} from '@/lib/seed-data';

export function SimulateView() {
  const {
    language,
    sim,
    setSimTemplate,
    setSimOutcomeMode,
    setSimSpeed,
    startSimulation,
    stopSimulation,
    resetSimulation,
    setActiveModule,
    openTraceForRun,
  } = useOpsCenter();
  const t = getTranslations(language);

  const activeTemplate =
    SIMULATION_TEMPLATES.find((tpl) => tpl.id === sim.templateId) ||
    SIMULATION_TEMPLATES[0];

  const totalDur = Math.max(
    activeTemplate.steps.reduce((s, st) => s + st.baseDurationMs + 90, 0),
    1
  );

  return (
    <div className="space-y-4">
      {/* Control deck */}
      <div className="ops-panel p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {SIMULATION_TEMPLATES.map((tpl) => {
            const selected = tpl.id === sim.templateId;
            return (
              <button
                key={tpl.id}
                type="button"
                disabled={sim.running}
                onClick={() => setSimTemplate(tpl.id)}
                className={`rounded-xl border p-3.5 text-start transition-colors disabled:opacity-60 ${
                  selected
                    ? 'border-sky-500/50 bg-sky-500/[0.08]'
                    : 'border-white/[0.08] bg-[#0a0f16] hover:border-white/[0.18]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-slate-100">
                    {language === 'ar' ? tpl.titleAr : tpl.title}
                  </span>
                  <span className="font-mono text-[10px] uppercase text-slate-400">
                    {tpl.language}
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400 line-clamp-2">
                  {language === 'ar' ? tpl.descriptionAr : tpl.description}
                </p>
                <div className="mt-2 font-mono text-[11px] text-slate-500">
                  {tpl.agents.length} agents · {tpl.steps.length} steps
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom action row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5">
          <div className="flex flex-wrap items-center gap-3">
            {/* Outcome profile */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.05em] text-slate-400">
                {t.simulate.outcomeMode}
              </span>
              <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0a0f16] p-0.5">
                {([
                  { id: 'nominal', label: t.simulate.modeNominal },
                  { id: 'approval', label: t.simulate.modeApproval },
                  { id: 'failure', label: t.simulate.modeFailure },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={sim.running}
                    onClick={() => setSimOutcomeMode(m.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap disabled:opacity-50 ${
                      sim.outcomeMode === m.id
                        ? 'bg-sky-500/15 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Speed */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.05em] text-slate-400">
                {t.simulate.speed}
              </span>
              <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0a0f16] p-0.5">
                {([1, 2, 4] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSimSpeed(sp)}
                    className={`rounded-md px-2.5 py-1 font-mono text-[11px] ${
                      sim.speed === sp
                        ? 'bg-white/[0.12] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {sim.running ? (
              <button
                type="button"
                onClick={stopSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-[12.5px] font-semibold text-rose-200 hover:bg-rose-500/25"
              >
                <Square className="h-3.5 w-3.5" />
                <span>{t.simulate.stop}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startSimulation}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-[12.5px] font-semibold text-slate-950 hover:bg-sky-400"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{t.simulate.start}</span>
              </button>
            )}
            <button
              type="button"
              onClick={resetSimulation}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-[12px] text-slate-300 hover:bg-white/[0.08]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.simulate.reset}</span>
            </button>
          </div>
        </div>

        {/* Completion callout */}
        {sim.finishedRunId && !sim.running && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-[12.5px]">
            <div className="flex items-center gap-2 text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                <span className="font-mono font-semibold">{sim.finishedRunId}</span> —{' '}
                {sim.waitingApproval
                  ? t.simulate.approvalCreated
                  : t.simulate.savedBanner}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveModule('runs')}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11.5px] font-medium text-emerald-200 hover:bg-emerald-500/20"
              >
                <ListChecks className="h-3.5 w-3.5" />
                <span>{t.simulate.openInRuns}</span>
              </button>
              <button
                type="button"
                onClick={() => openTraceForRun(sim.finishedRunId!)}
                className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11.5px] font-medium text-sky-200 hover:bg-sky-500/20"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>{t.simulate.openInTraces}</span>
              </button>
              {sim.waitingApproval && (
                <button
                  type="button"
                  onClick={() => setActiveModule('approvals')}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11.5px] font-medium text-amber-200 hover:bg-amber-500/20"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                  <span>{t.simulate.openApprovals}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Thin progress bar */}
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={`h-full transition-all duration-300 ${
              sim.failedAgentId
                ? 'bg-rose-400'
                : sim.waitingApproval
                ? 'bg-amber-400'
                : 'bg-sky-400'
            }`}
            style={{ width: `${sim.progressPct}%` }}
          />
        </div>
      </div>

      {/* Live animating Agent Graph */}
      <AgentGraph minHeight={430} compact />

      {/* Step Ticker + Live Trace Waterfall side by side */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Step Ticker */}
        <section className="ops-panel flex flex-col xl:col-span-5">
          <div className="border-b border-white/[0.08] px-4 py-2.5 text-[13px] font-semibold text-slate-100">
            {t.simulate.liveTicker}
          </div>
          <div className="max-h-[280px] overflow-y-auto p-3 font-mono text-[11.5px] space-y-1.5">
            {sim.logs.length === 0 ? (
              <p className="font-sans text-[12.5px] text-slate-400 py-8 text-center px-4">
                {t.simulate.waitingTicker}
              </p>
            ) : (
              sim.logs.map((entry, idx) => (
                <div
                  key={`${entry.timestamp}-${idx}`}
                  className={`flex items-start gap-2 rounded px-2 py-1 ${
                    entry.level === 'error'
                      ? 'bg-rose-500/10 text-rose-300'
                      : entry.level === 'warn'
                      ? 'bg-amber-500/10 text-amber-200'
                      : 'text-slate-300'
                  }`}
                >
                  <span className="shrink-0 text-slate-500">{entry.timestamp}</span>
                  <span
                    className="shrink-0 font-semibold"
                    style={{ color: AGENT_MAP[entry.agentId].color }}
                  >
                    {entry.agentId}
                  </span>
                  <span className="min-w-0 break-words">{entry.text}</span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Live Trace Waterfall */}
        <section className="ops-panel flex flex-col xl:col-span-7">
          <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5">
            <h2 className="text-[13px] font-semibold text-slate-100">
              {t.simulate.liveTrace}
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-slate-400">
              {sim.liveSpans.length} / {activeTemplate.steps.length} spans
            </span>
          </div>
          <div className="max-h-[280px] overflow-y-auto divide-y divide-white/[0.06]">
            {sim.liveSpans.length === 0 ? (
              <p className="text-[12.5px] text-slate-400 py-10 text-center px-4">
                {t.simulate.waitingTicker}
              </p>
            ) : (
              sim.liveSpans.map((sp) => {
                const leftPct = (sp.startOffsetMs / totalDur) * 100;
                const widthPct = Math.max(4, (sp.durationMs / totalDur) * 100);
                const barColor =
                  sp.status === 'error'
                    ? '#fb7185'
                    : sp.status === 'waiting'
                    ? '#fbbf24'
                    : AGENT_MAP[sp.agentId].color;

                return (
                  <div key={sp.id} className="grid grid-cols-12 items-center gap-2 px-4 py-2 text-[11.5px]">
                    <div className="col-span-4 truncate font-mono text-slate-200">
                      {sp.name}
                    </div>
                    <div className="col-span-5">
                      <div className="relative h-4 w-full overflow-hidden rounded bg-white/[0.04]">
                        <div
                          className="absolute top-0.5 bottom-0.5 rounded-[2px]"
                          style={{
                            left: `${Math.min(leftPct, 96)}%`,
                            width: `${Math.min(widthPct, 100 - leftPct)}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                    </div>
                    <div className="col-span-3 flex justify-end gap-2 font-mono tabular-nums text-slate-400">
                      <span>{formatDuration(sp.durationMs)}</span>
                      <span>{formatCost(sp.cost)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
