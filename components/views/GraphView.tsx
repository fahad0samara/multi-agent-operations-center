'use client';

import React from 'react';
import { useOpsCenter } from '../OpsCenterProvider';
import { AgentGraph } from '../AgentGraph';
import { AgentStatusText } from '../StatusPill';
import { getTranslations } from '@/lib/i18n';
import { formatCost, formatDuration } from '@/lib/seed-data';

export function GraphView() {
  const { language, agents, setSelectedAgentId, selectedAgentId } = useOpsCenter();
  const t = getTranslations(language);

  return (
    <div className="space-y-4">
      <AgentGraph minHeight={540} />

      {/* Compact fleet index table below full graph for rapid scanning */}
      <div className="ops-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-start text-[12.5px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-[0.06em] text-slate-400">
                <th className="px-4 py-2.5 text-start font-semibold">{t.filters.agent}</th>
                <th className="px-4 py-2.5 text-start font-semibold">{t.graph.model}</th>
                <th className="px-4 py-2.5 text-start font-semibold">{t.filters.status}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t.graph.queue}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t.graph.inspector.throughput}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t.graph.inspector.avgLatency}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t.graph.inspector.successRate}</th>
                <th className="px-4 py-2.5 text-end font-semibold">{t.graph.inspector.costPerRun}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {agents.map((a) => (
                <tr
                  key={a.id}
                  onClick={() => setSelectedAgentId(a.id)}
                  className={`cursor-pointer transition-colors hover:bg-white/[0.03] ${
                    selectedAgentId === a.id ? 'bg-sky-500/[0.07]' : ''
                  }`}
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-[2px] shrink-0"
                        style={{ backgroundColor: a.color }}
                      />
                      <span className="font-medium text-slate-100">
                        {language === 'ar' ? a.nameAr : a.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[12px] text-slate-400">
                    {a.model}
                  </td>
                  <td className="px-4 py-2.5">
                    <AgentStatusText status={a.status} label={t.status[a.status]} />
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-slate-200">
                    {a.queueDepth}
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-slate-300">
                    {a.throughputPerMin}/m
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-slate-300">
                    {formatDuration(a.avgLatencyMs)}
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-emerald-300">
                    {a.successRate.toFixed(1)}%
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-slate-200">
                    {formatCost(a.costPerRun)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
