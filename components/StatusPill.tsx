'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react';
import type { AgentStatus, ApprovalStatus, RiskLevel, RunStatus } from '@/lib/types';

export function RunStatusBadge({
  status,
  label,
}: {
  status: RunStatus;
  label: string;
}) {
  const map: Record<RunStatus, { cls: string; icon: React.ReactNode }> = {
    running: {
      cls: 'text-sky-300 bg-sky-500/10 border-sky-500/25',
      icon: <Loader2 className="h-3 w-3 animate-spin shrink-0" />,
    },
    succeeded: {
      cls: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
      icon: <CheckCircle2 className="h-3 w-3 shrink-0" />,
    },
    failed: {
      cls: 'text-rose-300 bg-rose-500/10 border-rose-500/25',
      icon: <XCircle className="h-3 w-3 shrink-0" />,
    },
    'waiting-approval': {
      cls: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
      icon: <Clock className="h-3 w-3 shrink-0" />,
    },
  };
  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cfg.cls}`}
    >
      {cfg.icon}
      <span>{label}</span>
    </span>
  );
}

export function AgentStatusText({
  status,
  label,
}: {
  status: AgentStatus;
  label: string;
}) {
  const dotMap: Record<AgentStatus, string> = {
    active: 'bg-emerald-400',
    idle: 'bg-slate-400',
    degraded: 'bg-amber-400',
    waiting: 'bg-sky-400',
  };
  const textMap: Record<AgentStatus, string> = {
    active: 'text-emerald-300',
    idle: 'text-slate-300',
    degraded: 'text-amber-300',
    waiting: 'text-sky-300',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap ${textMap[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotMap[status]}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function RiskIndicator({
  risk,
  label,
}: {
  risk: RiskLevel;
  label: string;
}) {
  const map: Record<RiskLevel, string> = {
    low: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
    medium: 'text-sky-300 bg-sky-500/10 border-sky-500/25',
    high: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    critical: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em] whitespace-nowrap ${map[risk]}`}>
      {(risk === 'high' || risk === 'critical') && (
        <AlertTriangle className="h-3 w-3 shrink-0" />
      )}
      <span>{label}</span>
    </span>
  );
}

export function ApprovalStatusLabel({
  status,
  label,
}: {
  status: ApprovalStatus;
  label: string;
}) {
  const map: Record<ApprovalStatus, string> = {
    pending: 'text-amber-300',
    approved: 'text-emerald-300',
    rejected: 'text-rose-300',
    edited: 'text-sky-300',
  };
  return <span className={`text-[11px] font-semibold uppercase tracking-[0.05em] ${map[status]}`}>{label}</span>;
}
