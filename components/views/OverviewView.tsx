'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  Info,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useOpsCenter } from '../OpsCenterProvider';
import { AgentGraph } from '../AgentGraph';
import { Sparkline } from '../charts/Sparkline';
import { OverviewCostLatencyChart } from '../charts/Charts';
import { RiskIndicator, RunStatusBadge } from '../StatusPill';
import { getTranslations } from '@/lib/i18n';
import {
  AGENT_MAP,
  formatCost,
  formatDuration,
  formatRelativeTime,
  TIME_SERIES_14D,
} from '@/lib/seed-data';
import type { RunStatus } from '@/lib/types';

function formatSla(deadlineIso: string, nowMs: number, expiredLabel: string) {
  const diffSec = Math.floor((Date.parse(deadlineIso) - nowMs) / 1000);
  if (diffSec <= 0) return { text: expiredLabel, urgent: true };
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return {
    text:
      h > 0
        ? `${h}h ${String(m).padStart(2, '0')}m`
        : `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`,
    urgent: diffSec < 600,
  };
}

function statusBorderClass(status: RunStatus): string {
  switch (status) {
    case 'running':
      return 'border-s-sky-400';
    case 'succeeded':
      return 'border-s-emerald-400';
    case 'failed':
      return 'border-s-rose-400';
    case 'waiting-approval':
      return 'border-s-amber-400';
  }
}

export function OverviewView() {
  const {
    language,
    filteredRuns,
    runs,
    approvals,
    approveItem,
    rejectItem,
    setActiveModule,
    setSelectedRunId,
    sim,
  } = useOpsCenter();
  const t = getTranslations(language);

  const [nowMs, setNowMs] = useState<number | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    type: 'approve' | 'reject';
  } | null>(null);

  // Hydration-safe SLA clock for approval preview cards
  useEffect(() => {
    const init = window.setTimeout(() => setNowMs(Date.now()), 0);
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(id);
    };
  }, []);

  const metrics = useMemo(() => {
    const activeCount =
      filteredRuns.filter((r) => r.status === 'running').length + (sim.running ? 1 : 0);
    const total = filteredRuns.length;
    const succeeded = filteredRuns.filter((r) => r.status === 'succeeded').length;
    const failed = filteredRuns.filter((r) => r.status === 'failed').length;
    const decided = succeeded + failed || 1;
    const successRate = (succeeded / decided) * 100;

    const durations = filteredRuns.map((r) => r.durationMs).sort((a, b) => a - b);
    const p95Ms =
      durations.length > 0
        ? durations[Math.min(durations.length - 1, Math.floor(durations.length * 0.95))]
        : 0;

    const simulatedExtraCost = runs
      .filter((r) => r.isSimulatedByUser)
      .reduce((s, r) => s + r.cost, 0);
    const costToday = TIME_SERIES_14D[TIME_SERIES_14D.length - 1].cost + simulatedExtraCost;

    return {
      activeCount,
      successRate: total ? successRate : 0,
      p95Ms,
      costToday,
      totalRuns: total,
    };
  }, [filteredRuns, runs, sim.running]);

  // Explicit polarity semantics: 'favorable' (emerald), 'adverse' (amber/rose), 'neutral' (sky)
  const kpis = [
    {
      label: t.kpi.activeRuns,
      value: String(metrics.activeCount),
      delta: '+2',
      direction: 'up' as const,
      polarity: 'neutral' as const,
      tooltip:
        language === 'ar'
          ? 'حجم التزامن (+2 مقارنة بآخر 24 ساعة · ضمن السعة الطبيعية)'
          : 'Higher concurrency = volume indicator (+2 vs prior 24h · nominal capacity)',
      color: '#38bdf8',
      points: TIME_SERIES_14D.map((d) => ({ label: d.label, value: Math.round(d.runs / 100) })),
      formatValue: (v: number) => `${v} active`,
    },
    {
      label: t.kpi.successRate,
      value: `${metrics.successRate.toFixed(1)}%`,
      delta: '+1.4%',
      direction: 'up' as const,
      polarity: 'favorable' as const,
      tooltip:
        language === 'ar'
          ? 'الأعلى أفضل: تحسّن معدل النجاح (+1.4% مقارنة بآخر 24 ساعة)'
          : 'Higher is favorable: +1.4% success rate vs prior 24h',
      color: '#34d399',
      points: TIME_SERIES_14D.map((d) => ({ label: d.label, value: d.successRate })),
      formatValue: (v: number) => `${v.toFixed(1)}%`,
    },
    {
      label: t.kpi.p95Latency,
      value: formatDuration(metrics.p95Ms || 2380),
      delta: '-8.2%',
      direction: 'down' as const,
      polarity: 'favorable' as const,
      tooltip:
        language === 'ar'
          ? 'الأقل أفضل: انخفاض الزمن يعني أداءً أسرع (-8.2%)'
          : 'Lower is favorable: latency down = faster (-8.2% vs prior 24h)',
      color: '#34d399',
      points: TIME_SERIES_14D.map((d) => ({ label: d.label, value: d.p95Ms })),
      formatValue: (v: number) => formatDuration(v),
    },
    {
      label: t.kpi.costToday,
      value: formatCost(metrics.costToday),
      delta: '+6.0%',
      direction: 'up' as const,
      polarity: 'adverse' as const,
      tooltip:
        language === 'ar'
          ? 'ارتفاع التكلفة = مؤشر سلبي (+6.0% مقارنة بآخر 24 ساعة)'
          : 'Cost up = adverse: +6.0% higher spend vs prior 24h',
      color: '#f59e0b',
      points: TIME_SERIES_14D.map((d) => ({ label: d.label, value: d.cost })),
      formatValue: (v: number) => formatCost(v),
    },
  ];

  const deltaStyle = (polarity: 'favorable' | 'adverse' | 'neutral') => {
    if (polarity === 'favorable') {
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
    }
    if (polarity === 'adverse') {
      return 'border-amber-500/35 bg-amber-500/12 text-amber-300';
    }
    return 'border-sky-500/30 bg-sky-500/10 text-sky-300';
  };

  const pendingApprovals = approvals.filter((a) => a.status === 'pending').slice(0, 3);
  const feedRuns = filteredRuns.slice(0, 6);

  return (
    <div className="space-y-3 min-w-0">
      {/* 4-across KPI strip down to 740px, 2x2 below 740px, strictly <=96px tall */}
      <div className="grid grid-cols-2 min-[740px]:grid-cols-4 gap-2.5">
        {kpis.map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.03 }}
            className="ops-panel-interactive relative flex h-[96px] min-w-0 flex-col justify-between overflow-visible"
          >
            <div className="flex items-start justify-between gap-1 px-2.5 pt-2.5">
              <div className="min-w-0">
                <div className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.05em] text-slate-400 truncate">
                  {kpi.label}
                </div>
                <div className="mt-0.5 text-[22px] min-[900px]:text-[28px] leading-none font-semibold tracking-[-0.03em] tabular-nums text-white truncate">
                  {kpi.value}
                </div>
              </div>

              <span
                tabIndex={0}
                title={kpi.tooltip}
                aria-label={`${kpi.delta}. ${kpi.tooltip}`}
                className={`group relative inline-flex cursor-help items-center gap-0.5 rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] font-medium tabular-nums shrink-0 ${deltaStyle(kpi.polarity)}`}
              >
                {kpi.direction === 'up' ? (
                  <TrendingUp className="h-2.5 w-2.5" />
                ) : (
                  <TrendingDown className="h-2.5 w-2.5" />
                )}
                <span>{kpi.delta}</span>
                {/* Hover/focus semantic polarity tooltip */}
                <span className="pointer-events-none invisible absolute top-6 end-0 z-30 w-44 rounded-md border border-white/[0.16] bg-[#0a0f16]/98 px-2 py-1.5 font-sans text-[11px] font-normal leading-snug text-slate-200 opacity-0 shadow-xl transition-opacity group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100">
                  <span className="inline-flex items-center gap-1 font-semibold text-white mb-0.5">
                    <Info className="h-3 w-3 text-sky-300 shrink-0" />
                    {kpi.polarity === 'favorable'
                      ? language === 'ar' ? 'تحسّن إيجابي' : 'Favorable'
                      : kpi.polarity === 'adverse'
                      ? language === 'ar' ? 'تغيّر سلبي' : 'Adverse'
                      : language === 'ar' ? 'حجم تشغيلي' : 'Volume'}
                  </span>
                  <span className="block">{kpi.tooltip}</span>
                </span>
              </span>
            </div>

            <div className="w-full px-1 pb-0.5">
              <Sparkline
                points={kpi.points}
                color={kpi.color}
                height={30}
                formatValue={kpi.formatValue}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {/* HERO Agent Graph — visible above fold */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.08 }}
      >
        <AgentGraph
          minHeight={460}
          compact
          onExpandFull={() => setActiveModule('graph')}
        />
      </motion.div>

      {/* Secondary telemetry row */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        {/* Live Run Feed with semantic status left-border & tabular relative time */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.14 }}
          className="ops-panel flex flex-col min-w-0 xl:col-span-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5">
            <h2 className="text-[13px] font-semibold text-slate-100">
              {t.overview.liveFeedTitle}
            </h2>
            <button
              type="button"
              onClick={() => setActiveModule('runs')}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-sky-300 hover:text-sky-200 whitespace-nowrap"
            >
              <span>{t.overview.viewAllRuns}</span>
              <ArrowRight className="h-3 w-3 rtl:rotate-180" />
            </button>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {feedRuns.length === 0 ? (
              <div className="px-4 py-10 text-center text-[13px] text-slate-400">
                {t.runs.emptyTitle}
              </div>
            ) : (
              feedRuns.map((run) => (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => setSelectedRunId(run.id)}
                  className={`flex w-full items-center justify-between gap-3 border-s-[3px] px-3.5 py-2.5 text-start hover:bg-white/[0.03] transition-colors ${statusBorderClass(run.status)}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[12px] text-sky-300">
                        {run.id}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-400">
                        {formatRelativeTime(run.startedAt, language)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12.5px] text-slate-200">
                      {language === 'ar' ? run.goalAr : run.goal}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <RunStatusBadge status={run.status} label={t.status[run.status]} />
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {formatDuration(run.durationMs)} · {formatCost(run.cost)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </motion.section>

        {/* Approval Queue Preview with risk pill, SLA countdown & HIGH/CRITICAL confirm step */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.18 }}
          className="ops-panel flex flex-col min-w-0 xl:col-span-3"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5">
            <h2 className="text-[13px] font-semibold text-slate-100">
              {t.overview.approvalPreviewTitle}
            </h2>
            <button
              type="button"
              onClick={() => setActiveModule('approvals')}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-sky-300 hover:text-sky-200 whitespace-nowrap"
            >
              <span>{t.overview.openApprovals}</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          <div className="flex-1 divide-y divide-white/[0.06]">
            {pendingApprovals.length === 0 ? (
              <div className="px-4 py-10 text-center text-[12.5px] text-slate-400">
                {t.overview.noPendingApprovals}
              </div>
            ) : (
              pendingApprovals.map((item) => {
                const requiresConfirm =
                  item.riskLevel === 'high' || item.riskLevel === 'critical';
                const confirming =
                  confirmAction?.id === item.id ? confirmAction.type : null;
                const sla =
                  nowMs !== null
                    ? formatSla(item.slaDeadlineAt, nowMs, t.approvals.slaExpired)
                    : { text: '—', urgent: false };

                return (
                  <div key={item.id} className="space-y-2 px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <RiskIndicator risk={item.riskLevel} label={t.risk[item.riskLevel]} />
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[11px] tabular-nums ${
                          sla.urgent ? 'text-rose-300 font-semibold' : 'text-amber-300'
                        }`}
                      >
                        <Clock className="h-3 w-3 shrink-0" />
                        <span>{sla.text}</span>
                      </span>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {item.id} ·{' '}
                        {language === 'ar'
                          ? AGENT_MAP[item.agentId].nameAr
                          : AGENT_MAP[item.agentId].name}
                      </div>
                      <p className="mt-0.5 text-[12.5px] font-medium text-slate-200 leading-snug line-clamp-2">
                        {language === 'ar' ? item.titleAr : item.title}
                      </p>
                    </div>

                    {confirming ? (
                      <div className="rounded-md border border-amber-500/35 bg-amber-500/10 p-2 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-200">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {language === 'ar'
                              ? `تأكيد ${confirming === 'approve' ? 'الموافقة' : 'الرفض'} (${t.risk[item.riskLevel]})؟`
                              : `Confirm ${confirming} (${item.riskLevel.toUpperCase()} risk)?`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (confirming === 'approve') approveItem(item.id);
                              else rejectItem(item.id);
                              setConfirmAction(null);
                            }}
                            className={`flex-1 rounded px-2 py-1 text-[11px] font-semibold ${
                              confirming === 'approve'
                                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                                : 'bg-rose-500 text-white hover:bg-rose-400'
                            }`}
                          >
                            {language === 'ar' ? 'تأكيد' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmAction(null)}
                            className="flex-1 rounded border border-white/[0.14] px-2 py-1 text-[11px] text-slate-300 hover:bg-white/[0.06]"
                          >
                            {t.approvals.cancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            requiresConfirm
                              ? setConfirmAction({ id: item.id, type: 'approve' })
                              : approveItem(item.id)
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <Check className="h-3 w-3" />
                          <span>{t.approvals.approve}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requiresConfirm
                              ? setConfirmAction({ id: item.id, type: 'reject' })
                              : rejectItem(item.id)
                          }
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20"
                        >
                          <X className="h-3 w-3" />
                          <span>{t.approvals.reject}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </motion.section>

        {/* Cost & Latency Chart */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.22 }}
          className="ops-panel flex flex-col min-w-0 xl:col-span-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5">
            <h2 className="text-[13px] font-semibold text-slate-100">
              {t.overview.costLatencyTitle}
            </h2>
            <button
              type="button"
              onClick={() => setActiveModule('cost')}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-sky-300 hover:text-sky-200 whitespace-nowrap"
            >
              <span>{t.overview.openCost}</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <div className="flex flex-1 flex-col justify-between p-4">
            <OverviewCostLatencyChart data={TIME_SERIES_14D} />
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[11px] text-slate-400">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px] bg-sky-400/70" />
                  <span>{t.kpi.costToday}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3 bg-amber-400" />
                  <span>{t.kpi.p95Latency}</span>
                </span>
              </div>
              <span className="font-mono tabular-nums text-slate-300">
                {metrics.totalRuns} runs
              </span>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
