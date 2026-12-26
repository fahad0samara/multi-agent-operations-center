'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, XCircle } from 'lucide-react';
import { useOpsCenter } from '../OpsCenterProvider';
import { EvalRadarChart } from '../charts/Charts';
import { getTranslations } from '@/lib/i18n';
import { exportEvalCsv } from '@/lib/export';
import {
  AGENT_MAP,
  formatDuration,
  INITIAL_EVAL_CASES,
  INITIAL_EVAL_SCORES,
  INITIAL_REGRESSION_ALERTS,
} from '@/lib/seed-data';
import type { AgentId } from '@/lib/types';

export function EvaluationView() {
  const { language, filters, setSelectedAgentId } = useOpsCenter();
  const t = getTranslations(language);

  const [radarAgents, setRadarAgents] = useState<AgentId[]>(['arabic_nlp', 'geoai']);

  const toggleRadarAgent = (id: AgentId) => {
    setRadarAgents((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const visibleScores = useMemo(() => {
    if (filters.agentId === 'all') return INITIAL_EVAL_SCORES;
    return INITIAL_EVAL_SCORES.filter((s) => s.agentId === filters.agentId);
  }, [filters.agentId]);

  const visibleCases = useMemo(() => {
    if (filters.agentId === 'all') return INITIAL_EVAL_CASES;
    return INITIAL_EVAL_CASES.filter((c) => c.agentId === filters.agentId);
  }, [filters.agentId]);

  const visibleAlerts = useMemo(() => {
    if (filters.agentId === 'all') return INITIAL_REGRESSION_ALERTS;
    return INITIAL_REGRESSION_ALERTS.filter((a) => a.agentId === filters.agentId);
  }, [filters.agentId]);

  return (
    <div className="space-y-4">
      {/* Regression Alerts strip */}
      {visibleAlerts.length > 0 && (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {visibleAlerts.map((alert) => {
            const agent = AGENT_MAP[alert.agentId];
            const isCrit = alert.severity === 'critical';
            return (
              <div
                key={alert.id}
                className={`ops-panel flex flex-col justify-between gap-2 p-3.5 ${
                  isCrit ? 'border-rose-500/35 bg-rose-500/[0.06]' : 'border-amber-500/30 bg-amber-500/[0.05]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 ${isCrit ? 'text-rose-400' : 'text-amber-400'}`}
                    />
                    <span className="text-[12.5px] font-semibold text-slate-100">
                      {language === 'ar' ? agent.nameAr : agent.name}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[11.5px] font-semibold tabular-nums ${
                      isCrit ? 'text-rose-300' : 'text-amber-300'
                    }`}
                  >
                    {alert.delta.toFixed(1)} pts
                  </span>
                </div>
                <div className="text-[12px] text-slate-300">
                  {t.evaluation.metrics[alert.metric]}:{' '}
                  <span className="font-mono tabular-nums text-slate-400">
                    {alert.previousScore.toFixed(1)}
                  </span>{' '}
                  →{' '}
                  <span className="font-mono tabular-nums text-white font-semibold">
                    {alert.currentScore.toFixed(1)}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-slate-400 truncate">
                  {alert.dataset}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Radar + Score Bars */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Radar */}
        <section className="ops-panel flex flex-col p-4 xl:col-span-5">
          <div className="mb-2">
            <h2 className="text-[14px] font-semibold text-slate-100">
              {t.evaluation.radarTitle}
            </h2>
            <p className="text-[12px] text-slate-400">
              {t.evaluation.radarSubtitle}
            </p>
          </div>

          <EvalRadarChart
            scores={INITIAL_EVAL_SCORES}
            selectedIds={radarAgents}
            fleetLabel={t.evaluation.fleetAvg}
            metricLabels={t.evaluation.metrics}
            lang={language}
          />

          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-3">
            {INITIAL_EVAL_SCORES.map((s) => {
              const active = radarAgents.includes(s.agentId);
              const agent = AGENT_MAP[s.agentId];
              return (
                <button
                  key={s.agentId}
                  type="button"
                  onClick={() => toggleRadarAgent(s.agentId)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-sky-500/40 bg-sky-500/15 text-white'
                      : 'border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {language === 'ar' ? agent.nameAr : agent.name}
                </button>
              );
            })}
          </div>
        </section>

        {/* Horizontal grouped bars per agent */}
        <section className="ops-panel flex flex-col p-4 xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-slate-100">
              {t.evaluation.barsTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-sky-400" />{t.evaluation.metrics.accuracy}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-teal-400" />{t.evaluation.metrics.groundedness}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-emerald-400" />{t.evaluation.metrics.safety}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-[2px] bg-indigo-400" />{t.evaluation.metrics.arabicFluency}</span>
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto">
            {visibleScores.map((s) => {
              const agent = AGENT_MAP[s.agentId];
              const bars = [
                { val: s.accuracy, color: '#38bdf8', key: 'acc' },
                { val: s.groundedness, color: '#2dd4bf', key: 'grd' },
                { val: s.safety, color: '#4ade80', key: 'saf' },
                { val: s.arabicFluency, color: '#818cf8', key: 'ar' },
              ];
              return (
                <div key={s.agentId} className="grid grid-cols-12 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedAgentId(s.agentId)}
                    className="col-span-3 text-start text-[12px] font-medium text-slate-200 hover:text-sky-300 truncate"
                  >
                    {language === 'ar' ? agent.nameAr : agent.name}
                  </button>
                  <div className="col-span-7 space-y-1">
                    {bars.map((b) => (
                      <div key={b.key} className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${b.val}%`, backgroundColor: b.color }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="col-span-2 flex flex-col items-end font-mono text-[11px] tabular-nums">
                    <span className="text-slate-100 font-semibold">
                      {((s.accuracy + s.groundedness + s.safety + s.arabicFluency) / 4).toFixed(1)}%
                    </span>
                    <span className={s.delta7d >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                      {s.delta7d >= 0 ? '+' : ''}
                      {s.delta7d.toFixed(1)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Eval dataset results table */}
      <section className="ops-panel overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3">
          <h2 className="text-[14px] font-semibold text-slate-100">
            {t.evaluation.datasetTitle}
          </h2>
          <button
            type="button"
            onClick={() => exportEvalCsv(visibleCases)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-2.5 py-1 text-[11.5px] font-medium text-slate-200 hover:bg-white/[0.08]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-start text-[12.5px]">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#0b1017] text-[11px] uppercase tracking-[0.06em] text-slate-400">
                <th className="px-4 py-2.5 text-start font-semibold">{t.evaluation.datasetCols.id}</th>
                <th className="px-4 py-2.5 text-start font-semibold">{t.evaluation.datasetCols.dataset}</th>
                <th className="px-4 py-2.5 text-start font-semibold">{t.evaluation.datasetCols.prompt}</th>
                <th className="px-4 py-2.5 text-start font-semibold">{t.evaluation.datasetCols.agent}</th>
                <th className="px-4 py-2.5 text-start font-semibold">{t.evaluation.datasetCols.lang}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t.evaluation.datasetCols.score}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t.evaluation.datasetCols.latency}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t.evaluation.datasetCols.result}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {visibleCases.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.03]">
                  <td className="px-4 py-2.5 font-mono text-[12px] text-sky-300">{c.id}</td>
                  <td className="px-4 py-2.5 font-mono text-[11.5px] text-slate-400">{c.dataset}</td>
                  <td className="max-w-[300px] px-4 py-2.5 text-slate-200">
                    <div className="truncate">{c.promptSummary}</div>
                    <div className="truncate text-[11px] text-slate-500">{c.expected}</div>
                  </td>
                  <td className="px-4 py-2.5 text-slate-300 whitespace-nowrap">
                    {language === 'ar' ? AGENT_MAP[c.agentId].nameAr : AGENT_MAP[c.agentId].name}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[11px] uppercase text-slate-400">
                    {c.language}
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-slate-100 font-semibold">
                    {c.score}
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-slate-400">
                    {formatDuration(c.latencyMs)}
                  </td>
                  <td className="px-4 py-2.5 text-end">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                        c.passed
                          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                      }`}
                    >
                      {c.passed ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      <span>{c.passed ? t.evaluation.passed : t.evaluation.failed}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
