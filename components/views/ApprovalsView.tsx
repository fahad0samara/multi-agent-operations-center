'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  ExternalLink,
  Pencil,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useOpsCenter } from '../OpsCenterProvider';
import { ApprovalStatusLabel, RiskIndicator } from '../StatusPill';
import { getTranslations } from '@/lib/i18n';
import { exportAuditJson } from '@/lib/export';
import { AGENT_MAP } from '@/lib/seed-data';

function formatCountdown(deadlineIso: string, nowMs: number, expiredLabel: string) {
  const diffSec = Math.floor((Date.parse(deadlineIso) - nowMs) / 1000);
  if (diffSec <= 0) return { text: expiredLabel, urgent: true };
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  const text =
    h > 0
      ? `${h}h ${String(m).padStart(2, '0')}m`
      : `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  return { text, urgent: diffSec < 600 };
}

export function ApprovalsView() {
  const {
    language,
    approvals,
    auditLog,
    approveItem,
    rejectItem,
    editAndApproveItem,
    setSelectedRunId,
    filters,
  } = useOpsCenter();
  const t = getTranslations(language);

  const [nowMs, setNowMs] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftAction, setDraftAction] = useState('');

  // Hydration-safe live SLA countdown clock
  useEffect(() => {
    const init = window.setTimeout(() => setNowMs(Date.now()), 0);
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(id);
    };
  }, []);

  const visibleApprovals = approvals.filter((a) =>
    filters.agentId === 'all' ? true : a.agentId === filters.agentId
  );
  const pendingCount = visibleApprovals.filter((a) => a.status === 'pending').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="text-[13px] text-slate-300">
          <span className="font-mono font-semibold text-amber-300 tabular-nums">
            {pendingCount}
          </span>{' '}
          {t.approvals.pendingCount}
        </div>
        <button
          type="button"
          onClick={() => exportAuditJson(auditLog)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-[12px] font-medium text-slate-200 hover:bg-white/[0.08]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t.topbar.exportAuditJson}</span>
        </button>
      </div>

      {/* Approval cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {visibleApprovals.map((item) => {
          const isPending = item.status === 'pending';
          const isEditing = editingId === item.id;
          const agent = AGENT_MAP[item.agentId];
          const sla =
            nowMs !== null
              ? formatCountdown(item.slaDeadlineAt, nowMs, t.approvals.slaExpired)
              : { text: '—', urgent: false };

          return (
            <article
              key={item.id}
              className={`ops-panel flex flex-col justify-between gap-4 p-4 ${
                isPending && item.riskLevel === 'critical'
                  ? 'border-rose-500/35'
                  : !isPending
                  ? 'opacity-75'
                  : ''
              }`}
            >
              <div className="space-y-3">
                {/* Top row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] text-sky-300">{item.id}</span>
                    <span className="text-[11px] text-slate-500">·</span>
                    <span className="text-[12px] text-slate-300">
                      {language === 'ar' ? agent.nameAr : agent.name}
                    </span>
                    <RiskIndicator risk={item.riskLevel} label={t.risk[item.riskLevel]} />
                  </div>

                  {isPending ? (
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[11.5px] tabular-nums ${
                        sla.urgent ? 'text-rose-300 font-semibold' : 'text-amber-300'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>{sla.text}</span>
                    </span>
                  ) : (
                    <ApprovalStatusLabel status={item.status} label={t.status[item.status]} />
                  )}
                </div>

                {/* Title */}
                <h3 className="text-[15px] font-semibold text-white leading-snug">
                  {language === 'ar' ? item.titleAr : item.title}
                </h3>

                {/* Proposed Action */}
                <div className="rounded-lg border border-white/[0.07] bg-[#090d13] p-3">
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                    {t.approvals.proposedAction}
                  </div>
                  {isEditing ? (
                    <div className="mt-2 space-y-2">
                      <textarea
                        value={draftAction}
                        onChange={(e) => setDraftAction(e.target.value)}
                        rows={3}
                        className="w-full rounded-md border border-sky-500/40 bg-[#0d121a] p-2 text-[12.5px] text-slate-100 focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (draftAction.trim()) {
                              editAndApproveItem(item.id, draftAction);
                              setEditingId(null);
                            }
                          }}
                          className="rounded-md bg-sky-500 px-3 py-1.5 text-[11.5px] font-semibold text-slate-950 hover:bg-sky-400"
                        >
                          {t.approvals.saveEdit}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-md border border-white/[0.12] px-3 py-1.5 text-[11.5px] text-slate-300 hover:bg-white/[0.05]"
                        >
                          {t.approvals.cancel}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 text-[12.5px] leading-relaxed text-slate-200">
                      {item.editedAction ? (
                        <>
                          <span className="text-sky-300 font-medium me-1.5">
                            {t.approvals.editedNote}
                          </span>
                          {item.editedAction}
                        </>
                      ) : language === 'ar' ? (
                        item.proposedActionAr
                      ) : (
                        item.proposedAction
                      )}
                    </p>
                  )}
                </div>

                {/* Reasoning */}
                <div>
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                    {t.approvals.reasoning}
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-400">
                    {language === 'ar' ? item.reasoningSummaryAr : item.reasoningSummary}
                  </p>
                </div>
              </div>

              {/* Action bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedRunId(item.runId)}
                  className="inline-flex items-center gap-1 font-mono text-[11.5px] text-sky-300 hover:text-sky-200"
                >
                  <span>{item.runId}</span>
                  <ExternalLink className="h-3 w-3" />
                </button>

                {isPending && !isEditing && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => rejectItem(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[12px] font-medium text-rose-300 hover:bg-rose-500/20"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>{t.approvals.reject}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setDraftAction(
                          language === 'ar' ? item.proposedActionAr : item.proposedAction
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[12px] font-medium text-sky-300 hover:bg-sky-500/20"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{t.approvals.edit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => approveItem(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-[12px] font-semibold text-slate-950 hover:bg-emerald-400"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{t.approvals.approve}</span>
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Audit Log */}
      <section className="ops-panel overflow-hidden">
        <div className="flex items-center gap-2 border-b border-white/[0.08] px-4 py-3">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h2 className="text-[14px] font-semibold text-slate-100">
            {t.approvals.auditTitle}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-start text-[12px]">
            <tbody className="divide-y divide-white/[0.06]">
              {auditLog.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-slate-400">
                    {t.approvals.auditEmpty}
                  </td>
                </tr>
              ) : (
                auditLog.map((entry) => (
                  <tr key={entry.id} className="hover:bg-white/[0.025]">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {entry.timestamp.slice(0, 19).replace('T', ' ')}Z
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11.5px] uppercase text-sky-300 whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11.5px] text-slate-300 whitespace-nowrap">
                      {entry.targetId}
                    </td>
                    <td className="px-4 py-2.5 text-slate-200">{entry.detail}</td>
                    <td className="px-4 py-2.5 text-end font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {entry.actor}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
