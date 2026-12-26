'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Cpu,
  Database,
  Wrench,
} from 'lucide-react';
import { useOpsCenter } from '../OpsCenterProvider';
import { RunStatusBadge } from '../StatusPill';
import { getTranslations } from '@/lib/i18n';
import { AGENT_MAP, formatCost, formatDuration } from '@/lib/seed-data';
import type { SpanKind } from '@/lib/types';

export function TracesView() {
  const { language, runs, traceRunId, setTraceRunId, filters } = useOpsCenter();
  const t = getTranslations(language);

  const [kindFilter, setKindFilter] = useState<'all' | SpanKind>('all');
  const [errorOnly, setErrorOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const selectedRun = useMemo(
    () => runs.find((r) => r.id === traceRunId) || runs[0],
    [runs, traceRunId]
  );

  const visibleSpans = useMemo(() => {
    if (!selectedRun) return [];
    return selectedRun.spans.filter((sp) => {
      if (filters.agentId !== 'all' && sp.agentId !== filters.agentId) return false;
      if (kindFilter !== 'all' && sp.kind !== kindFilter) return false;
      if (errorOnly && sp.status !== 'error') return false;
      return true;
    });
  }, [selectedRun, filters.agentId, kindFilter, errorOnly]);

  const totalDur = useMemo(() => {
    if (!selectedRun) return 1;
    return Math.max(
      selectedRun.durationMs,
      ...selectedRun.spans.map((s) => s.startOffsetMs + s.durationMs),
      1
    );
  }, [selectedRun]);

  const kindMeta = (kind: SpanKind) => {
    if (kind === 'llm') return { icon: <Cpu className="h-3 w-3" />, cls: 'text-sky-300 bg-sky-500/12 border-sky-500/25', label: 'LLM' };
    if (kind === 'retrieval') return { icon: <Database className="h-3 w-3" />, cls: 'text-teal-300 bg-teal-500/12 border-teal-500/25', label: 'Retrieval' };
    return { icon: <Wrench className="h-3 w-3" />, cls: 'text-indigo-300 bg-indigo-500/12 border-indigo-500/25', label: 'Tool' };
  };

  if (!selectedRun) return null;

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="ops-panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[12px] text-slate-400">
            <span className="whitespace-nowrap">{t.traces.selectRun}</span>
            <select
              value={selectedRun.id}
              onChange={(e) => {
                setTraceRunId(e.target.value);
                setExpandedId(null);
              }}
              className="rounded-lg border border-white/[0.1] bg-[#0a0f16] px-2.5 py-1.5 font-mono text-[12px] text-slate-100 focus:border-sky-500/50 focus:outline-none max-w-[300px]"
            >
              {runs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id} · {r.status} · {formatDuration(r.durationMs)}
                </option>
              ))}
            </select>
          </label>
          <RunStatusBadge status={selectedRun.status} label={t.status[selectedRun.status]} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#0a0f16] p-0.5">
            {(['all', 'llm', 'tool', 'retrieval'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  kindFilter === k
                    ? 'bg-sky-500/15 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {k === 'all' ? t.traces.allKinds : k.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setErrorOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
              errorOnly
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-white/[0.1] bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
            }`}
          >
            <AlertCircle className="h-3.5 w-3.5" />
            <span>{t.traces.errorOnly}</span>
          </button>
        </div>
      </div>

      {/* Selected run context line */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[12.5px] text-slate-300">
        <span className="truncate font-medium">
          {language === 'ar' ? selectedRun.goalAr : selectedRun.goal}
        </span>
        <span className="font-mono text-[11.5px] tabular-nums text-slate-400 shrink-0">
          {visibleSpans.length} spans · {formatDuration(selectedRun.durationMs)} · {formatCost(selectedRun.cost)}
        </span>
      </div>

      {/* Span Waterfall */}
      <div className="ops-panel overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[820px]">
            {/* Header */}
            <div className="grid grid-cols-12 gap-2 border-b border-white/[0.08] bg-[#0b1017] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
              <div className="col-span-4">{t.traces.spanColumn}</div>
              <div className="col-span-1">{t.traces.kindColumn}</div>
              <div className="col-span-5 flex items-center justify-between">
                <span>{t.traces.timelineColumn}</span>
                <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                  0ms — {formatDuration(totalDur)}
                </span>
              </div>
              <div className="col-span-1 text-end">{t.traces.tokensColumn}</div>
              <div className="col-span-1 text-end">{t.traces.costColumn}</div>
            </div>

            {visibleSpans.length === 0 ? (
              <div className="py-12 text-center text-[13px] text-slate-400">
                {t.traces.noSpans}
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {visibleSpans.map((span) => {
                  const isExpanded = expandedId === span.id;
                  const isChild = span.parentId !== null;
                  const km = kindMeta(span.kind);
                  const agent = AGENT_MAP[span.agentId];
                  const leftPct = (span.startOffsetMs / totalDur) * 100;
                  const widthPct = Math.max(2.5, (span.durationMs / totalDur) * 100);
                  const isError = span.status === 'error';
                  const barColor = isError
                    ? '#fb7185'
                    : span.status === 'waiting'
                    ? '#fbbf24'
                    : span.kind === 'llm'
                    ? '#38bdf8'
                    : span.kind === 'retrieval'
                    ? '#2dd4bf'
                    : '#818cf8';

                  return (
                    <div key={span.id} className={isError ? 'bg-rose-500/[0.05]' : ''}>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : span.id)}
                        className="grid w-full grid-cols-12 items-center gap-2 px-4 py-2.5 text-start hover:bg-white/[0.03] transition-colors"
                      >
                        {/* Operation name */}
                        <div className={`col-span-4 flex min-w-0 items-center gap-1.5 ${isChild ? 'ps-5' : ''}`}>
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 rtl:rotate-180" />
                          )}
                          <span
                            className="h-2 w-2 rounded-[2px] shrink-0"
                            style={{ backgroundColor: isError ? '#fb7185' : agent.color }}
                          />
                          <span className="truncate font-mono text-[12px] text-slate-100">
                            {span.name}
                          </span>
                          {isError && (
                            <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-rose-300 shrink-0">
                              ERR
                            </span>
                          )}
                        </div>

                        {/* Kind */}
                        <div className="col-span-1">
                          <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${km.cls}`}>
                            {km.icon}
                            <span>{km.label}</span>
                          </span>
                        </div>

                        {/* Waterfall bar */}
                        <div className="col-span-5">
                          <div className="relative h-5 w-full overflow-hidden rounded bg-white/[0.035]">
                            <div
                              className="absolute top-1 bottom-1 rounded-[3px] flex items-center"
                              style={{
                                left: `${Math.min(leftPct, 97)}%`,
                                width: `${Math.min(widthPct, 100 - leftPct)}%`,
                                backgroundColor: barColor,
                                opacity: 0.88,
                              }}
                            />
                            <span
                              className="absolute top-1/2 -translate-y-1/2 font-mono text-[10px] tabular-nums text-slate-200 px-1.5 whitespace-nowrap"
                              style={{
                                left:
                                  leftPct + widthPct > 78
                                    ? `${Math.max(2, leftPct - 14)}%`
                                    : `${Math.min(86, leftPct + widthPct + 1)}%`,
                              }}
                            >
                              {formatDuration(span.durationMs)}
                            </span>
                          </div>
                        </div>

                        {/* Tokens */}
                        <div className="col-span-1 text-end font-mono text-[11px] tabular-nums text-slate-300">
                          {span.tokensIn + span.tokensOut}
                        </div>

                        {/* Cost */}
                        <div className="col-span-1 text-end font-mono text-[11px] tabular-nums text-slate-200">
                          {formatCost(span.cost)}
                        </div>
                      </button>

                      {/* Expanded JSON-ish detail panel */}
                      {isExpanded && (
                        <div className="border-t border-white/[0.06] bg-[#090d13] px-5 py-3.5 space-y-3">
                          {span.errorMessage && (
                            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 font-mono text-[12px] text-rose-200">
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                              <span>{span.errorMessage}</span>
                            </div>
                          )}

                          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                            <div>
                              <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                                {t.traces.attributes}
                              </div>
                              <pre className="max-h-[160px] overflow-auto rounded-lg border border-white/[0.07] bg-[#0d121a] p-2.5 font-mono text-[11.5px] leading-relaxed text-sky-200">
                                {JSON.stringify(
                                  {
                                    span_id: span.id,
                                    agent: span.agentId,
                                    tokens_in: span.tokensIn,
                                    tokens_out: span.tokensOut,
                                    ...span.attributes,
                                  },
                                  null,
                                  2
                                )}
                              </pre>
                            </div>
                            <div>
                              <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                                {t.traces.input}
                              </div>
                              <pre className="max-h-[160px] overflow-auto rounded-lg border border-white/[0.07] bg-[#0d121a] p-2.5 font-mono text-[11.5px] leading-relaxed text-slate-200">
                                {span.payloadPreview.input}
                              </pre>
                            </div>
                            <div>
                              <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                                {t.traces.output}
                              </div>
                              <pre className={`max-h-[160px] overflow-auto rounded-lg border p-2.5 font-mono text-[11.5px] leading-relaxed ${
                                isError
                                  ? 'border-rose-500/30 bg-rose-950/30 text-rose-200'
                                  : 'border-white/[0.07] bg-[#0d121a] text-emerald-200'
                              }`}>
                                {span.payloadPreview.output}
                              </pre>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
