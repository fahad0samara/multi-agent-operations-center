'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  CheckSquare,
  Coins,
  Download,
  GitFork,
  Languages,
  LayoutDashboard,
  ListChecks,
  Play,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useOpsCenter } from './OpsCenterProvider';
import { getTranslations } from '@/lib/i18n';
import { exportRunsCsv, exportRunsJson } from '@/lib/export';
import type { ModuleId } from '@/lib/types';

interface CmdItem {
  id: string;
  section: 'modules' | 'agents' | 'actions' | 'runs';
  label: string;
  hint?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

function CommandPaletteDialog() {
  const {
    setCmdOpen,
    language,
    setLanguage,
    setActiveModule,
    agents,
    runs,
    setSelectedAgentId,
    openTraceForRun,
    clearFilters,
    resetDemoData,
    filteredRuns,
  } = useOpsCenter();
  const t = getTranslations(language);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, []);

  const items = useMemo<CmdItem[]>(() => {
    const close = () => setCmdOpen(false);
    const modItems: { id: ModuleId; label: string; icon: React.ReactNode }[] = [
      { id: 'overview', label: t.nav.overview, icon: <LayoutDashboard className="h-4 w-4" /> },
      { id: 'graph', label: t.nav.graph, icon: <GitFork className="h-4 w-4" /> },
      { id: 'runs', label: t.nav.runs, icon: <ListChecks className="h-4 w-4" /> },
      { id: 'traces', label: t.nav.traces, icon: <Activity className="h-4 w-4" /> },
      { id: 'evaluation', label: t.nav.evaluation, icon: <BarChart3 className="h-4 w-4" /> },
      { id: 'approvals', label: t.nav.approvals, icon: <CheckSquare className="h-4 w-4" /> },
      { id: 'cost', label: t.nav.cost, icon: <Coins className="h-4 w-4" /> },
      { id: 'simulate', label: t.nav.simulate, icon: <Play className="h-4 w-4" /> },
    ];

    const list: CmdItem[] = [
      ...modItems.map((m) => ({
        id: `mod-${m.id}`,
        section: 'modules' as const,
        label: m.label,
        hint: 'Module',
        icon: m.icon,
        onSelect: () => {
          setActiveModule(m.id);
          close();
        },
      })),
      {
        id: 'act-lang',
        section: 'actions',
        label: t.cmd.switchLang,
        icon: <Languages className="h-4 w-4" />,
        onSelect: () => {
          setLanguage(language === 'en' ? 'ar' : 'en');
          close();
        },
      },
      {
        id: 'act-clear',
        section: 'actions',
        label: t.cmd.clearFilters,
        icon: <RotateCcw className="h-4 w-4" />,
        onSelect: () => {
          clearFilters();
          close();
        },
      },
      {
        id: 'act-csv',
        section: 'actions',
        label: `${t.topbar.export}: ${t.topbar.exportRunsCsv}`,
        icon: <Download className="h-4 w-4" />,
        onSelect: () => {
          exportRunsCsv(filteredRuns);
          close();
        },
      },
      {
        id: 'act-json',
        section: 'actions',
        label: `${t.topbar.export}: ${t.topbar.exportRunsJson}`,
        icon: <Download className="h-4 w-4" />,
        onSelect: () => {
          exportRunsJson(filteredRuns);
          close();
        },
      },
      {
        id: 'act-reset',
        section: 'actions',
        label: t.topbar.resetData,
        icon: <RotateCcw className="h-4 w-4" />,
        onSelect: () => {
          resetDemoData();
          close();
        },
      },
      ...agents.map((a) => ({
        id: `agent-${a.id}`,
        section: 'agents' as const,
        label: language === 'ar' ? `${a.nameAr} (${a.name})` : a.name,
        hint: a.model,
        icon: <Bot className="h-4 w-4" />,
        onSelect: () => {
          setSelectedAgentId(a.id);
          close();
        },
      })),
      ...runs.slice(0, 6).map((r) => ({
        id: `run-${r.id}`,
        section: 'runs' as const,
        label: `${r.id} — ${language === 'ar' ? r.goalAr : r.goal}`,
        hint: t.status[r.status],
        icon: <Sparkles className="h-4 w-4" />,
        onSelect: () => {
          openTraceForRun(r.id);
          close();
        },
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.hint?.toLowerCase().includes(q) ?? false)
    );
  }, [
    agents,
    clearFilters,
    filteredRuns,
    language,
    openTraceForRun,
    query,
    resetDemoData,
    runs,
    setActiveModule,
    setCmdOpen,
    setLanguage,
    setSelectedAgentId,
    t,
  ]);

  const clampedCursor = items.length > 0 ? Math.min(cursor, items.length - 1) : 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(Math.max(0, items.length - 1), c + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(0, c - 1));
    } else if (e.key === 'Enter' && items[clampedCursor]) {
      e.preventDefault();
      items[clampedCursor].onSelect();
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[14vh]">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.14 }}
        onClick={() => setCmdOpen(false)}
        className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: -8 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[580px] overflow-hidden rounded-xl border border-white/[0.14] bg-[#0e131b] shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
      >
        <div className="flex items-center gap-2.5 border-b border-white/[0.08] px-4 py-3">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t.cmd.placeholder}
            className="w-full bg-transparent text-[13.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <kbd className="rounded border border-white/[0.12] bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-slate-400">
              {t.cmd.noResults}
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onSelect}
                onMouseEnter={() => setCursor(idx)}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-start text-[13px] transition-colors ${
                  clampedCursor === idx
                    ? 'bg-sky-500/15 text-white'
                    : 'text-slate-300 hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className={clampedCursor === idx ? 'text-sky-300' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.hint && (
                  <span className="shrink-0 font-mono text-[11px] text-slate-500">
                    {item.hint}
                  </span>
                )}
              </button>
            ))
          )}
        </div>

        <div className="border-t border-white/[0.07] bg-[#0a0f16] px-4 py-2 text-[11px] text-slate-500">
          {t.cmd.hint}
        </div>
      </motion.div>
    </div>
  );
}

export function CommandPalette() {
  const { cmdOpen } = useOpsCenter();
  return <AnimatePresence>{cmdOpen && <CommandPaletteDialog />}</AnimatePresence>;
}
