'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useOpsCenter } from '../OpsCenterProvider';
import {
  BudgetGauge,
  LatencyPercentilesChart,
  SpendAttributionChart,
  TokenMixChart,
} from '../charts/Charts';
import { getTranslations } from '@/lib/i18n';
import {
  AGENT_COST_BREAKDOWN,
  formatCost,
  formatTokens,
  TIME_SERIES_14D,
} from '@/lib/seed-data';

export function CostLatencyView() {
  const { language, runs, dailyBudget, setDailyBudget, filters } = useOpsCenter();
  const t = getTranslations(language);
  const [groupMode, setGroupMode] = useState<'agent' | 'model'>('agent');

  const simulatedExtra = useMemo(
    () =>
      runs
        .filter((r) => r.isSimulatedByUser)
        .reduce((s, r) => s + r.cost, 0),
    [runs]
  );

  const spentToday = TIME_SERIES_14D[TIME_SERIES_14D.length - 1].cost + simulatedExtra;
  const pct = (spentToday / Math.max(dailyBudget, 1)) * 100;

  const filteredBreakdown = useMemo(() => {
    if (filters.agentId === 'all') return AGENT_COST_BREAKDOWN;
    return AGENT_COST_BREAKDOWN.filter((b) => b.agentId === filters.agentId);
  }, [filters.agentId]);

  const total14dTokens = useMemo(
    () =>
      TIME_SERIES_14D.reduce(
        (s, d) => s + d.tokensIn + d.tokensOut + d.tokensCached + d.tokensReasoning,
        0
      ),
    []
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Stacked Cost Attribution */}
        <section className="ops-panel p-4 xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-100">
                {t.cost.stackedTitle}
              </h2>
              <p className="text-[12px] text-slate-400">
                {formatCost(filteredBreakdown.reduce((s, b) => s + b.cost, 0))} · 24h synthetic attribution
              </p>
            </div>
            <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#0a0f16] p-0.5">
              <button
                type="button"
                onClick={() => setGroupMode('agent')}
                className={`rounded-md px-3 py-1 text-[11px] font-medium whitespace-nowrap ${
                  groupMode === 'agent'
                    ? 'bg-sky-500/15 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.cost.byAgent}
              </button>
              <button
                type="button"
                onClick={() => setGroupMode('model')}
                className={`rounded-md px-3 py-1 text-[11px] font-medium whitespace-nowrap ${
                  groupMode === 'model'
                    ? 'bg-sky-500/15 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.cost.byModel}
              </button>
            </div>
          </div>

          <SpendAttributionChart
            breakdown={filteredBreakdown}
            mode={groupMode}
            lang={language}
          />
        </section>

        {/* Budget Gauge + Interactive threshold control */}
        <section className="ops-panel flex flex-col justify-between p-4 xl:col-span-5">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-100">
              {t.cost.budgetTitle}
            </h2>
            <p className="text-[12px] text-slate-400">
              {t.cost.spentToday}:{' '}
              <span className="font-mono font-semibold text-slate-100">
                {formatCost(spentToday)}
              </span>
            </p>
          </div>

          <div className="my-4">
            <BudgetGauge spent={spentToday} budget={dailyBudget} />
          </div>

          {/* Threshold Alert */}
          <div
            className={`mb-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-[12px] ${
              pct >= 90
                ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                : pct >= 75
                ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
            }`}
          >
            {pct >= 75 ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>
              {pct >= 90
                ? t.cost.thresholdCrit
                : pct >= 75
                ? t.cost.thresholdWarn
                : t.cost.thresholdOk}
            </span>
          </div>

          {/* Interactive budget cap slider */}
          <div className="border-t border-white/[0.07] pt-3">
            <div className="flex items-center justify-between text-[12px]">
              <label htmlFor="budget-cap" className="text-slate-400">
                {t.cost.dailyBudget}
              </label>
              <span className="font-mono font-semibold tabular-nums text-white">
                ${dailyBudget}
              </span>
            </div>
            <input
              id="budget-cap"
              type="range"
              min={50}
              max={150}
              step={5}
              value={dailyBudget}
              onChange={(e) => setDailyBudget(Number(e.target.value))}
              className="mt-2 w-full accent-sky-400 cursor-pointer"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
              <span>$50</span>
              <span>75% warn · 90% crit</span>
              <span>$150</span>
            </div>
          </div>
        </section>
      </div>

      {/* Latency p50/p95/p99 + Token Mix */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <section className="ops-panel p-4">
          <h2 className="mb-3 text-[14px] font-semibold text-slate-100">
            {t.cost.latencyTitle}
          </h2>
          <LatencyPercentilesChart data={TIME_SERIES_14D} />
        </section>

        <section className="ops-panel p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-slate-100">
              {t.cost.tokenTitle}
            </h2>
            <span className="font-mono text-[12px] tabular-nums text-slate-300">
              {formatTokens(total14dTokens)} total
            </span>
          </div>
          <TokenMixChart
            data={TIME_SERIES_14D}
            labels={{
              in: t.cost.tokensIn,
              out: t.cost.tokensOut,
              cached: t.cost.tokensCached,
              reasoning: t.cost.tokensReasoning,
            }}
          />
        </section>
      </div>
    </div>
  );
}
