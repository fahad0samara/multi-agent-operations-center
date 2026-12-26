'use client';

import React from 'react';
import { Download, Play, Search } from 'lucide-react';
import { useOpsCenter } from '../OpsCenterProvider';
import { RunStatusBadge } from '../StatusPill';
import { getTranslations } from '@/lib/i18n';
import { exportRunsCsv, exportRunsJson } from '@/lib/export';
import {
  AGENT_MAP,
  formatCost,
  formatDuration,
  formatRelativeTime,
  formatTokens,
} from '@/lib/seed-data';

export function RunsView() {
  const {
    language,
    filteredRuns,
    filters,
    updateFilters,
    clearFilters,
    setSelectedRunId,
    setActiveModule,
  } = useOpsCenter();
  const t = getTranslations(language);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="ops-panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 start-3" />
          <input
            value={filters.search}
            onChange={(e) => updateFilters({ search: e.target.value })}
            placeholder={t.filters.searchRuns}
            className="w-full rounded-lg border border-white/[0.08] bg-[#0a0f16] py-1.5 ps-9 pe-3 text-[12.5px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500/50 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11.5px] tabular-nums text-slate-400">
            {filteredRuns.length} {t.nav.runs.toLowerCase()}
          </span>
          <button
            type="button"
            onClick={() => exportRunsCsv(filteredRuns)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium text-slate-200 hover:bg-white/[0.08]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportRunsJson(filteredRuns)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium text-slate-200 hover:bg-white/[0.08]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Runs table */}
      <div className="ops-panel overflow-hidden">
        {filteredRuns.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <h3 className="text-[15px] font-semibold text-slate-200">
              {t.runs.emptyTitle}
            </h3>
            <p className="mt-1 max-w-md text-[13px] text-slate-400">
              {t.runs.emptyBody}
            </p>
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-white/[0.12] px-3.5 py-1.5 text-[12px] font-medium text-slate-200 hover:bg-white/[0.06]"
              >
                {t.filters.clear}
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('simulate')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-[12px] font-semibold text-slate-950 hover:bg-sky-400"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{t.runs.startSim}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-start text-[12.5px]">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#0b1017] text-[11px] uppercase tracking-[0.06em] text-slate-400">
                  <th className="px-4 py-2.5 text-start font-semibold">{t.runs.columns.id}</th>
                  <th className="px-4 py-2.5 text-start font-semibold">{t.runs.columns.goal}</th>
                  <th className="px-4 py-2.5 text-start font-semibold">{t.runs.columns.agents}</th>
                  <th className="px-4 py-2.5 text-start font-semibold">{t.runs.columns.status}</th>
                  <th className="px-4 py-2.5 text-end font-semibold">{t.runs.columns.duration}</th>
                  <th className="px-4 py-2.5 text-end font-semibold">{t.runs.columns.tokens}</th>
                  <th className="px-4 py-2.5 text-end font-semibold">{t.runs.columns.cost}</th>
                  <th className="px-4 py-2.5 text-end font-semibold">{t.runs.columns.started}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredRuns.map((run) => (
                  <tr
                    key={run.id}
                    onClick={() => setSelectedRunId(run.id)}
                    className="cursor-pointer transition-colors hover:bg-white/[0.035]"
                  >
                    <td className="px-4 py-2.5 font-mono text-[12px] text-sky-300 whitespace-nowrap">
                      {run.id}
                    </td>
                    <td className="max-w-[300px] px-4 py-2.5 text-slate-100">
                      <div className="truncate font-medium">
                        {language === 'ar' ? run.goalAr : run.goal}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {run.environment} · {run.language.toUpperCase()}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-1 max-w-[180px]">
                        {run.agents.slice(0, 3).map((aid) => (
                          <span
                            key={aid}
                            className="inline-block rounded bg-white/[0.05] px-1.5 py-0.5 text-[10.5px] text-slate-300 whitespace-nowrap"
                          >
                            {language === 'ar' ? AGENT_MAP[aid].nameAr : AGENT_MAP[aid].name}
                          </span>
                        ))}
                        {run.agents.length > 3 && (
                          <span className="font-mono text-[10.5px] text-slate-500">
                            +{run.agents.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <RunStatusBadge status={run.status} label={t.status[run.status]} />
                    </td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums text-slate-200 whitespace-nowrap">
                      {formatDuration(run.durationMs)}
                    </td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums text-slate-300 whitespace-nowrap">
                      {formatTokens(run.tokens)}
                    </td>
                    <td className="px-4 py-2.5 text-end font-mono tabular-nums text-slate-100 whitespace-nowrap">
                      {formatCost(run.cost)}
                    </td>
                    <td className="px-4 py-2.5 text-end text-[11.5px] tabular-nums text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(run.startedAt, language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
