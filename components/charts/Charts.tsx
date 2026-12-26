'use client';

import React, { useMemo, useState } from 'react';
import type {
  AgentCostBreakdown,
  AgentId,
  EvalAgentScore,
  Language,
  TimeSeriesPoint,
} from '@/lib/types';
import { AGENT_MAP, formatCost, formatDuration, formatTokens } from '@/lib/seed-data';

/* 1. Overview compact dual-series Cost + p95 Latency chart */
export function OverviewCostLatencyChart({
  data,
}: {
  data: TimeSeriesPoint[];
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 196;
  const pad = { top: 20, right: 44, bottom: 26, left: 36 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxCost = Math.max(...data.map((d) => d.cost), 1) * 1.15;
  const maxLat = Math.max(...data.map((d) => d.p95Ms), 1) * 1.15;
  const barW = Math.max(8, plotW / data.length - 6);

  const linePoints = data
    .map((d, i) => {
      const x = pad.left + (i + 0.5) * (plotW / data.length);
      const y = pad.top + plotH - (d.p95Ms / maxLat) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto block"
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="14-day cost and p95 latency trend"
      >
        {/* Grid lines */}
        {[0, 0.5, 1].map((t) => {
          const y = pad.top + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={w - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray={t === 0 ? undefined : '3 4'}
              />
              <text
                x={pad.left - 6}
                y={y + 3.5}
                textAnchor="end"
                fill="#64748b"
                fontSize="10"
                fontFamily="var(--font-jetbrains-mono), monospace"
              >
                ${Math.round(maxCost * t)}
              </text>
              <text
                x={w - pad.right + 6}
                y={y + 3.5}
                textAnchor="start"
                fill="#64748b"
                fontSize="10"
                fontFamily="var(--font-jetbrains-mono), monospace"
              >
                {(maxLat * t / 1000).toFixed(1)}s
              </text>
            </g>
          );
        })}

        {/* Cost Bars */}
        {data.map((d, i) => {
          const cx = pad.left + (i + 0.5) * (plotW / data.length);
          const bh = (d.cost / maxCost) * plotH;
          const isH = hoverIdx === i;
          return (
            <g key={d.isoDate} onMouseEnter={() => setHoverIdx(i)} className="cursor-pointer">
              <rect
                x={cx - (plotW / data.length) / 2}
                y={pad.top}
                width={plotW / data.length}
                height={plotH}
                fill="transparent"
              />
              <rect
                x={cx - barW / 2}
                y={pad.top + plotH - bh}
                width={barW}
                height={bh}
                rx={3}
                fill={isH ? 'rgba(56,189,248,0.55)' : 'rgba(56,189,248,0.26)'}
              />
              {(i === 0 || i === 4 || i === 9 || i === data.length - 1) && (
                <text
                  x={cx}
                  y={h - 8}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="10"
                >
                  {d.label}
                </text>
              )}
            </g>
          );
        })}

        {/* p95 line */}
        <polyline
          points={linePoints}
          fill="none"
          stroke="#fbbf24"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Last point direct label */}
        {data.length > 0 && (() => {
          const last = data[data.length - 1];
          const lx = pad.left + (data.length - 0.5) * (plotW / data.length);
          const ly = pad.top + plotH - (last.p95Ms / maxLat) * plotH;
          return (
            <g>
              <circle cx={lx} cy={ly} r={3.5} fill="#fbbf24" />
              <text
                x={lx - 4}
                y={Math.max(12, ly - 8)}
                textAnchor="end"
                fill="#fcd34d"
                fontSize="10"
                fontFamily="var(--font-jetbrains-mono), monospace"
              >
                {(last.p95Ms / 1000).toFixed(2)}s
              </text>
            </g>
          );
        })()}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute top-1 left-10 flex items-center gap-3 rounded-md border border-white/[0.12] bg-[#0a0f16]/95 px-2.5 py-1 text-[11px] font-mono tabular-nums shadow-lg">
          <span className="text-slate-300">{hovered.label}</span>
          <span className="text-sky-300">{formatCost(hovered.cost)}</span>
          <span className="text-amber-300">p95 {formatDuration(hovered.p95Ms)}</span>
        </div>
      )}
    </div>
  );
}

/* 2. Stacked / Grouped Spend Attribution Chart */
export function SpendAttributionChart({
  breakdown,
  mode,
  lang,
}: {
  breakdown: AgentCostBreakdown[];
  mode: 'agent' | 'model';
  lang: Language;
}) {
  const rows = useMemo(() => {
    if (mode === 'agent') {
      return breakdown
        .slice()
        .sort((a, b) => b.cost - a.cost)
        .map((item) => ({
          id: item.agentId,
          label: lang === 'ar' ? AGENT_MAP[item.agentId].nameAr : AGENT_MAP[item.agentId].name,
          sublabel: item.model,
          cost: item.cost,
          tokens: item.tokens,
          color: AGENT_MAP[item.agentId].color,
        }));
    }
    const modelMap = new Map<string, { cost: number; tokens: number; count: number }>();
    breakdown.forEach((b) => {
      const prev = modelMap.get(b.model) || { cost: 0, tokens: 0, count: 0 };
      modelMap.set(b.model, {
        cost: prev.cost + b.cost,
        tokens: prev.tokens + b.tokens,
        count: prev.count + 1,
      });
    });
    const colors: Record<string, string> = {
      'atlas-pro-3.2': '#38bdf8',
      'geo-vision-1.8': '#f59e0b',
      'numerals-xl': '#818cf8',
      'atlas-flash-3.0': '#2dd4bf',
      'levant-ar-2.4': '#34d399',
    };
    return Array.from(modelMap.entries())
      .map(([model, v]) => ({
        id: model,
        label: model,
        sublabel: `${v.count} agents`,
        cost: Number(v.cost.toFixed(2)),
        tokens: v.tokens,
        color: colors[model] || '#94a3b8',
      }))
      .sort((a, b) => b.cost - a.cost);
  }, [breakdown, mode, lang]);

  const maxCost = Math.max(...rows.map((r) => r.cost), 1);
  const totalCost = rows.reduce((s, r) => s + r.cost, 0) || 1;

  return (
    <div className="space-y-3">
      {/* Stacked composition bar */}
      <div className="flex h-5 w-full overflow-hidden rounded-md bg-white/[0.04]">
        {rows.map((r) => (
          <div
            key={r.id}
            title={`${r.label}: ${formatCost(r.cost)} (${((r.cost / totalCost) * 100).toFixed(1)}%)`}
            style={{
              width: `${(r.cost / totalCost) * 100}%`,
              backgroundColor: r.color,
            }}
            className="h-full border-r border-[#0e131b] last:border-r-0 opacity-90 hover:opacity-100 transition-opacity"
          />
        ))}
      </div>

      {/* Direct labeled breakdown rows */}
      <div className="space-y-2.5">
        {rows.map((r) => {
          const pct = (r.cost / maxCost) * 100;
          const share = (r.cost / totalCost) * 100;
          return (
            <div key={r.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-[2px] shrink-0"
                    style={{ backgroundColor: r.color }}
                  />
                  <span className="font-medium text-slate-200 truncate">{r.label}</span>
                  <span className="font-mono text-[11px] text-slate-500 truncate hidden sm:inline">
                    {r.sublabel}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono text-[11.5px] tabular-nums">
                  <span className="text-slate-400">{formatTokens(r.tokens)} tok</span>
                  <span className="w-11 text-end text-slate-400">{share.toFixed(0)}%</span>
                  <span className="w-14 text-end font-semibold text-slate-100">{formatCost(r.cost)}</span>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: r.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 3. Latency p50 / p95 / p99 Multi-Line Chart */
export function LatencyPercentilesChart({
  data,
}: {
  data: TimeSeriesPoint[];
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 640;
  const h = 230;
  const pad = { top: 20, right: 64, bottom: 28, left: 42 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxY = Math.max(...data.map((d) => d.p99Ms), 1000) * 1.12;
  const xFor = (i: number) => pad.left + (i / Math.max(data.length - 1, 1)) * plotW;
  const yFor = (val: number) => pad.top + plotH - (val / maxY) * plotH;

  const series = [
    { key: 'p99Ms' as const, label: 'p99', color: '#fb7185' },
    { key: 'p95Ms' as const, label: 'p95', color: '#fbbf24' },
    { key: 'p50Ms' as const, label: 'p50', color: '#38bdf8' },
  ];

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-auto block"
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label="Latency percentiles p50, p95, p99"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = pad.top + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={w - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray={t === 0 ? undefined : '3 4'}
              />
              <text
                x={pad.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fill="#64748b"
                fontSize="10.5"
                fontFamily="var(--font-jetbrains-mono), monospace"
              >
                {((maxY * t) / 1000).toFixed(1)}s
              </text>
            </g>
          );
        })}

        {series.map((s) => {
          const pts = data.map((d, i) => `${xFor(i).toFixed(1)},${yFor(d[s.key]).toFixed(1)}`).join(' ');
          const last = data[data.length - 1];
          return (
            <g key={s.key}>
              <polyline
                points={pts}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {last && (
                <g>
                  <circle cx={xFor(data.length - 1)} cy={yFor(last[s.key])} r={3.5} fill={s.color} />
                  <text
                    x={xFor(data.length - 1) + 8}
                    y={yFor(last[s.key]) + 3.5}
                    fill={s.color}
                    fontSize="10.5"
                    fontFamily="var(--font-jetbrains-mono), monospace"
                  >
                    {s.label} {(last[s.key] / 1000).toFixed(2)}s
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Hover bands */}
        {hoverIdx !== null && (
          <line
            x1={xFor(hoverIdx)}
            x2={xFor(hoverIdx)}
            y1={pad.top}
            y2={pad.top + plotH}
            stroke="rgba(255,255,255,0.22)"
            strokeDasharray="2 3"
          />
        )}

        {data.map((d, i) => {
          const bandW = plotW / data.length;
          return (
            <g key={d.isoDate} onMouseEnter={() => setHoverIdx(i)} className="cursor-crosshair">
              <rect
                x={xFor(i) - bandW / 2}
                y={pad.top}
                width={bandW}
                height={plotH}
                fill="transparent"
              />
              {(i === 0 || i === 3 || i === 6 || i === 9 || i === data.length - 1) && (
                <text
                  x={xFor(i)}
                  y={h - 8}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="10.5"
                >
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute top-1 left-12 flex flex-wrap items-center gap-3 rounded-md border border-white/[0.12] bg-[#0a0f16]/95 px-2.5 py-1 text-[11px] font-mono tabular-nums shadow-lg">
          <span className="text-slate-300">{hovered.label}</span>
          <span className="text-rose-300">p99 {formatDuration(hovered.p99Ms)}</span>
          <span className="text-amber-300">p95 {formatDuration(hovered.p95Ms)}</span>
          <span className="text-sky-300">p50 {formatDuration(hovered.p50Ms)}</span>
        </div>
      )}
    </div>
  );
}

/* 4. Token Usage Stacked Bar Chart */
export function TokenMixChart({
  data,
  labels,
}: {
  data: TimeSeriesPoint[];
  labels: { in: string; out: string; cached: string; reasoning: string };
}) {
  const w = 640;
  const h = 190;
  const pad = { top: 16, right: 16, bottom: 26, left: 44 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const totals = data.map((d) => d.tokensIn + d.tokensOut + d.tokensCached + d.tokensReasoning);
  const maxTot = Math.max(...totals, 1) * 1.12;
  const barW = Math.max(10, plotW / data.length - 6);

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto block" role="img" aria-label="14-day token mix">
        {[0, 0.5, 1].map((t) => {
          const y = pad.top + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={pad.left} x2={w - pad.right} y1={y} y2={y} stroke="rgba(255,255,255,0.06)" />
              <text
                x={pad.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fill="#64748b"
                fontSize="10"
                fontFamily="var(--font-jetbrains-mono), monospace"
              >
                {formatTokens(Math.round(maxTot * t))}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const cx = pad.left + (i + 0.5) * (plotW / data.length);
          const segments = [
            { val: d.tokensIn, color: '#38bdf8' },
            { val: d.tokensOut, color: '#818cf8' },
            { val: d.tokensCached, color: '#2dd4bf' },
            { val: d.tokensReasoning, color: '#fbbf24' },
          ];
          let yCursor = pad.top + plotH;
          return (
            <g key={d.isoDate}>
              {segments.map((seg, sIdx) => {
                const segH = (seg.val / maxTot) * plotH;
                yCursor -= segH;
                return (
                  <rect
                    key={sIdx}
                    x={cx - barW / 2}
                    y={yCursor}
                    width={barW}
                    height={Math.max(0, segH - 0.8)}
                    rx={1.5}
                    fill={seg.color}
                    opacity={0.85}
                  />
                );
              })}
              {(i === 0 || i === 4 || i === 9 || i === data.length - 1) && (
                <text x={cx} y={h - 8} textAnchor="middle" fill="#64748b" fontSize="10">
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
        {[
          { label: labels.in, color: '#38bdf8' },
          { label: labels.out, color: '#818cf8' },
          { label: labels.cached, color: '#2dd4bf' },
          { label: labels.reasoning, color: '#fbbf24' },
        ].map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: item.color }} />
            <span>{item.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* 5. Semicircular Budget Gauge */
export function BudgetGauge({
  spent,
  budget,
}: {
  spent: number;
  budget: number;
}) {
  const pct = Math.min(100, (spent / Math.max(budget, 1)) * 100);
  const rawPct = (spent / Math.max(budget, 1)) * 100;
  const r = 74;
  const cx = 110;
  const cy = 96;
  const circumference = Math.PI * r;
  const dashOffset = circumference * (1 - pct / 100);
  const strokeColor =
    rawPct >= 90 ? '#fb7185' : rawPct >= 75 ? '#fbbf24' : '#34d399';

  // Threshold ticks at 75% and 90%
  const tickPoint = (fraction: number) => {
    const angle = Math.PI * (1 - fraction);
    return {
      x: cx + r * Math.cos(angle),
      y: cy - r * Math.sin(angle),
    };
  };
  const t75 = tickPoint(0.75);
  const t90 = tickPoint(0.9);

  return (
    <svg viewBox="0 0 220 116" className="mx-auto block w-full max-w-[260px]" role="img" aria-label={`Budget usage ${rawPct.toFixed(0)}%`}>
      {/* Track */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="14"
        strokeLinecap="round"
      />
      {/* Active arc */}
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="none"
        stroke={strokeColor}
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        style={{ transition: 'stroke-dashoffset 280ms ease, stroke 200ms ease' }}
      />
      {/* Threshold markers */}
      <circle cx={t75.x} cy={t75.y} r={3} fill="#0e131b" stroke="#fbbf24" strokeWidth="1.5" />
      <circle cx={t90.x} cy={t90.y} r={3} fill="#0e131b" stroke="#fb7185" strokeWidth="1.5" />

      {/* Center readout */}
      <text
        x={cx}
        y={cy - 20}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize="26"
        fontWeight="700"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        {rawPct.toFixed(0)}%
      </text>
      <text
        x={cx}
        y={cy - 2}
        textAnchor="middle"
        fill="#94a3b8"
        fontSize="11"
        fontFamily="var(--font-jetbrains-mono), monospace"
      >
        {formatCost(spent)} / {formatCost(budget)}
      </text>
      <text x={cx - r} y={cy + 14} textAnchor="middle" fill="#64748b" fontSize="9.5">
        $0
      </text>
      <text x={cx + r} y={cy + 14} textAnchor="middle" fill="#64748b" fontSize="9.5">
        ${Math.round(budget)}
      </text>
    </svg>
  );
}

/* 6. Evaluation 4-Axis Radar Chart */
export function EvalRadarChart({
  scores,
  selectedIds,
  fleetLabel,
  metricLabels,
  lang,
}: {
  scores: EvalAgentScore[];
  selectedIds: AgentId[];
  fleetLabel: string;
  metricLabels: { accuracy: string; groundedness: string; safety: string; arabicFluency: string };
  lang: Language;
}) {
  const cx = 170;
  const cy = 132;
  const radius = 84;
  const axes = [
    { key: 'accuracy' as const, label: metricLabels.accuracy, angle: -Math.PI / 2 },
    { key: 'groundedness' as const, label: metricLabels.groundedness, angle: 0 },
    { key: 'safety' as const, label: metricLabels.safety, angle: Math.PI / 2 },
    { key: 'arabicFluency' as const, label: metricLabels.arabicFluency, angle: Math.PI },
  ];

  const fleetAvg: Record<'accuracy' | 'groundedness' | 'safety' | 'arabicFluency', number> = {
    accuracy: scores.reduce((s, a) => s + a.accuracy, 0) / scores.length,
    groundedness: scores.reduce((s, a) => s + a.groundedness, 0) / scores.length,
    safety: scores.reduce((s, a) => s + a.safety, 0) / scores.length,
    arabicFluency: scores.reduce((s, a) => s + a.arabicFluency, 0) / scores.length,
  };

  const toPoly = (vals: Record<'accuracy' | 'groundedness' | 'safety' | 'arabicFluency', number>) =>
    axes
      .map((ax) => {
        const r = (Math.max(0, Math.min(100, vals[ax.key])) / 100) * radius;
        return `${(cx + r * Math.cos(ax.angle)).toFixed(1)},${(cy + r * Math.sin(ax.angle)).toFixed(1)}`;
      })
      .join(' ');

  return (
    <div>
      <svg viewBox="0 0 340 264" className="mx-auto block w-full max-w-[350px]" role="img" aria-label="Agent evaluation radar chart">
        {/* Concentric rings */}
        {[0.5, 0.75, 1].map((scale) => (
          <polygon
            key={scale}
            points={axes
              .map(
                (ax) =>
                  `${(cx + radius * scale * Math.cos(ax.angle)).toFixed(1)},${(
                    cy + radius * scale * Math.sin(ax.angle)
                  ).toFixed(1)}`
              )
              .join(' ')}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray={scale === 1 ? undefined : '2 3'}
          />
        ))}
        {/* Axes */}
        {axes.map((ax) => (
          <g key={ax.key}>
            <line
              x1={cx}
              y1={cy}
              x2={cx + radius * Math.cos(ax.angle)}
              y2={cy + radius * Math.sin(ax.angle)}
              stroke="rgba(255,255,255,0.1)"
            />
            <text
              x={cx + (radius + 24) * Math.cos(ax.angle)}
              y={cy + (radius + 18) * Math.sin(ax.angle) + 4}
              textAnchor={ax.angle === 0 ? 'start' : ax.angle === Math.PI ? 'end' : 'middle'}
              fill="#cbd5e1"
              fontSize="11"
            >
              {ax.label}
            </text>
          </g>
        ))}

        {/* Fleet Average baseline */}
        <polygon
          points={toPoly(fleetAvg)}
          fill="rgba(148,163,184,0.1)"
          stroke="rgba(148,163,184,0.55)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {/* Selected agent overlays */}
        {selectedIds.map((id) => {
          const score = scores.find((s) => s.agentId === id);
          if (!score) return null;
          const color = AGENT_MAP[id].color;
          return (
            <g key={id}>
              <polygon
                points={toPoly(score)}
                fill={`${color}24`}
                stroke={color}
                strokeWidth="2"
              />
              {axes.map((ax) => {
                const r = (score[ax.key] / 100) * radius;
                return (
                  <circle
                    key={ax.key}
                    cx={cx + r * Math.cos(ax.angle)}
                    cy={cy + r * Math.sin(ax.angle)}
                    r={3}
                    fill={color}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>

      <div className="mt-1 flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 bg-slate-400" />
          <span>{fleetLabel}</span>
        </span>
        {selectedIds.map((id) => (
          <span key={id} className="inline-flex items-center gap-1.5 text-slate-200">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: AGENT_MAP[id].color }} />
            <span>{lang === 'ar' ? AGENT_MAP[id].nameAr : AGENT_MAP[id].name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
