'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  GitBranch,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Share2,
} from 'lucide-react';
import { useOpsCenter } from './OpsCenterProvider';
import { getTranslations } from '@/lib/i18n';
import type { AgentId, AgentNode } from '@/lib/types';

interface AgentGraphProps {
  minHeight?: number;
  compact?: boolean;
  onExpandFull?: () => void;
  highlightAgentIds?: AgentId[];
  highlightEdgeIds?: string[];
  failedAgentId?: AgentId | null;
  waitingApproval?: boolean;
}

const NODE_W = 218;
const NODE_H = 82;

// Wide viewBox (1280 x 476) so every role label renders completely untruncated at 100% zoom
const HIERARCHICAL_POS: Record<AgentId, { x: number; y: number }> = {
  orchestrator: { x: 118, y: 238 },
  planner: { x: 374, y: 238 },
  researcher: { x: 642, y: 74 },
  arabic_nlp: { x: 642, y: 184 },
  geoai: { x: 642, y: 294 },
  data_analyst: { x: 642, y: 404 },
  coder: { x: 910, y: 146 },
  writer: { x: 910, y: 332 },
  reviewer: { x: 1162, y: 152 },
  safety: { x: 1162, y: 326 },
};

const RADIAL_POS: Record<AgentId, { x: number; y: number }> = {
  orchestrator: { x: 640, y: 238 },
  planner: { x: 392, y: 140 },
  researcher: { x: 392, y: 342 },
  arabic_nlp: { x: 640, y: 66 },
  geoai: { x: 892, y: 140 },
  data_analyst: { x: 892, y: 342 },
  coder: { x: 1138, y: 238 },
  writer: { x: 640, y: 410 },
  reviewer: { x: 142, y: 196 },
  safety: { x: 142, y: 356 },
};

function statusDotColor(status: AgentNode['status']): string {
  switch (status) {
    case 'active':
      return '#34d399';
    case 'degraded':
      return '#fbbf24';
    case 'waiting':
      return '#38bdf8';
    default:
      return '#94a3b8';
  }
}

export function AgentGraph({
  minHeight = 460,
  compact = false,
  onExpandFull,
  highlightAgentIds,
  highlightEdgeIds,
  failedAgentId = null,
  waitingApproval = false,
}: AgentGraphProps) {
  const {
    language,
    agents,
    edges,
    selectedAgentId,
    setSelectedAgentId,
    filters,
    sim,
  } = useOpsCenter();
  const t = getTranslations(language);

  const [layout, setLayout] = useState<'hierarchical' | 'radial'>('hierarchical');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [hoveredAgent, setHoveredAgent] = useState<AgentId | null>(null);

  const activeAgents = highlightAgentIds ?? sim.activeAgentIds;
  const activeEdges = highlightEdgeIds ?? sim.activeEdgeIds;
  const effectiveFailed = failedAgentId ?? sim.failedAgentId;
  const effectiveWaiting = waitingApproval || sim.waitingApproval;

  const positions = layout === 'hierarchical' ? HIERARCHICAL_POS : RADIAL_POS;

  const agentMap = useMemo(() => {
    const map = {} as Record<AgentId, AgentNode>;
    agents.forEach((a) => {
      map[a.id] = a;
    });
    return map;
  }, [agents]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('[data-dag-node="true"]')) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({ x: dragRef.current.origX + dx, y: dragRef.current.origY + dy });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      className="ops-panel ops-grid-bg relative flex flex-col overflow-hidden min-w-0"
      style={{ minHeight }}
    >
      {/* Compact toolbar inside graph */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0e131b]/95 px-3.5 py-2 backdrop-blur-sm">
        <div className="min-w-0 flex items-center gap-2">
          <h2 className="text-[13px] font-semibold tracking-tight text-slate-100 whitespace-nowrap">
            {compact ? t.overview.heroGraphTitle : t.graph.title}
          </h2>
          <span className="hidden md:inline text-[11px] text-slate-400 truncate">
            · {t.overview.heroGraphMeta}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#0a0e14] p-0.5">
            <button
              type="button"
              onClick={() => setLayout('hierarchical')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                layout === 'hierarchical'
                  ? 'bg-sky-500/15 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitBranch className="h-3 w-3" />
              <span>{t.graph.hierarchical}</span>
            </button>
            <button
              type="button"
              onClick={() => setLayout('radial')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                layout === 'radial'
                  ? 'bg-sky-500/15 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Share2 className="h-3 w-3" />
              <span>{t.graph.radial}</span>
            </button>
          </div>

          <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#0a0e14] p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              className="rounded-md p-1 text-slate-400 hover:bg-white/5 hover:text-slate-100"
              aria-label={t.graph.zoomOut}
              title={t.graph.zoomOut}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[11px] tabular-nums text-slate-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              className="rounded-md p-1 text-slate-400 hover:bg-white/5 hover:text-slate-100"
              aria-label={t.graph.zoomIn}
              title={t.graph.zoomIn}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="rounded-md p-1 text-slate-400 hover:bg-white/5 hover:text-slate-100"
              aria-label={t.graph.resetView}
              title={t.graph.resetView}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {onExpandFull && (
            <button
              type="button"
              onClick={onExpandFull}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0a0e14] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:border-white/20 hover:text-white whitespace-nowrap"
            >
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">{t.overview.openFullGraph}</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="relative flex-1 w-full overflow-hidden">
        <svg
          viewBox="0 0 1280 476"
          className="h-full w-full cursor-grab active:cursor-grabbing select-none"
          style={{ minHeight: minHeight - 70 }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          role="img"
          aria-label="Multi-agent directed acyclic orchestration graph"
        >
          <defs>
            <marker
              id="dag-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="rgba(148,163,184,0.68)" />
            </marker>
            <marker
              id="dag-arrow-active"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38bdf8" />
            </marker>
          </defs>

          <g
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '640px 238px',
              transition: isDragging ? 'none' : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Directed Edges */}
            {edges.map((edge) => {
              const sPos = positions[edge.source];
              const tPos = positions[edge.target];
              const isSimActive = activeEdges.includes(edge.id);
              const isHoveredEdge =
                hoveredAgent === edge.source || hoveredAgent === edge.target;
              const isFilterDimmed =
                filters.agentId !== 'all' &&
                filters.agentId !== edge.source &&
                filters.agentId !== edge.target &&
                !isSimActive;

              let x1 = sPos.x;
              let y1 = sPos.y;
              let x2 = tPos.x;
              let y2 = tPos.y;

              if (layout === 'hierarchical') {
                x1 = sPos.x + NODE_W / 2;
                x2 = tPos.x - NODE_W / 2;
              } else {
                const dx = tPos.x - sPos.x;
                const dy = tPos.y - sPos.y;
                const dist = Math.hypot(dx, dy) || 1;
                x1 = sPos.x + (dx / dist) * 84;
                y1 = sPos.y + (dy / dist) * 36;
                x2 = tPos.x - (dx / dist) * 84;
                y2 = tPos.y - (dy / dist) * 36;
              }

              const cOffset = layout === 'hierarchical' ? Math.max(40, Math.abs(x2 - x1) * 0.44) : 0;
              const d =
                layout === 'hierarchical'
                  ? `M ${x1} ${y1} C ${x1 + cOffset} ${y1}, ${x2 - cOffset} ${y2}, ${x2} ${y2}`
                  : `M ${x1} ${y1} L ${x2} ${y2}`;

              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;
              const strokeColor = isSimActive
                ? '#38bdf8'
                : isHoveredEdge
                ? 'rgba(125, 211, 252, 0.78)'
                : edge.active
                ? 'rgba(148, 163, 184, 0.36)'
                : 'rgba(148, 163, 184, 0.18)';

              return (
                <g key={edge.id} opacity={isFilterDimmed ? 0.2 : 1}>
                  <path
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isSimActive ? 2.4 : isHoveredEdge ? 1.8 : 1.25}
                    markerEnd={isSimActive ? 'url(#dag-arrow-active)' : 'url(#dag-arrow)'}
                  />
                  {(edge.active || isSimActive || isHoveredEdge) && (
                    <path
                      d={d}
                      fill="none"
                      stroke={isSimActive ? '#7dd3fc' : 'rgba(56, 189, 248, 0.56)'}
                      strokeWidth={isSimActive ? 2.4 : 1.5}
                      className={isSimActive ? 'dag-edge-flow-fast' : 'dag-edge-flow'}
                    />
                  )}
                  {/* High-legibility background pill for edge throughput label */}
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x={-22}
                      y={-10}
                      width={44}
                      height={20}
                      rx={10}
                      fill="#070a0f"
                      stroke={isSimActive ? 'rgba(56,189,248,0.65)' : 'rgba(255,255,255,0.16)'}
                      strokeWidth={1}
                    />
                    <text
                      x={0}
                      y={3.5}
                      textAnchor="middle"
                      fill={isSimActive ? '#7dd3fc' : '#cbd5e1'}
                      fontSize="10"
                      fontWeight="500"
                      fontFamily="var(--font-jetbrains-mono), monospace"
                    >
                      {edge.label}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* 10 Agent Nodes */}
            {agents.map((agent) => {
              const pos = positions[agent.id];
              const isSelected = selectedAgentId === agent.id;
              const isSimActive = activeAgents.includes(agent.id);
              const isFailed = effectiveFailed === agent.id;
              const isDegraded = agent.status === 'degraded' && !isFailed;
              const isFilterMatch = filters.agentId === agent.id;
              const isDimmed =
                filters.agentId !== 'all' &&
                !isFilterMatch &&
                !isSimActive &&
                !isSelected;

              const strokeCol = isFailed
                ? '#fb7185'
                : isDegraded
                ? '#f59e0b'
                : isSimActive
                ? effectiveWaiting
                  ? '#fbbf24'
                  : '#38bdf8'
                : isSelected || isFilterMatch
                ? agent.color
                : 'rgba(255,255,255,0.14)';

              const dotColor = isFailed ? '#fb7185' : statusDotColor(agent.status);
              const statusLabel = isFailed ? t.status.failed : t.status[agent.status];
              const queueUrgent = agent.queueDepth >= 8 || isDegraded;

              return (
                <g
                  key={agent.id}
                  data-dag-node="true"
                  transform={`translate(${pos.x - NODE_W / 2}, ${pos.y - NODE_H / 2})`}
                  opacity={isDimmed ? 0.34 : 1}
                  className="cursor-pointer focus:outline-none"
                  role="button"
                  tabIndex={0}
                  aria-label={`${agent.name} — ${statusLabel}, queue ${agent.queueDepth}`}
                  onClick={() => setSelectedAgentId(agent.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedAgentId(agent.id);
                    }
                  }}
                  onMouseEnter={() => setHoveredAgent(agent.id)}
                  onMouseLeave={() => setHoveredAgent(null)}
                >
                  {/* Animated amber ring on degraded node (e.g. GeoAI) or active simulation/failure */}
                  {(isSimActive || isFailed || isDegraded) && (
                    <rect
                      x={-5}
                      y={-5}
                      width={NODE_W + 10}
                      height={NODE_H + 10}
                      rx={14}
                      fill="none"
                      stroke={
                        isFailed
                          ? '#fb7185'
                          : isDegraded || effectiveWaiting
                          ? '#f59e0b'
                          : '#38bdf8'
                      }
                      strokeWidth={isDegraded ? 1.8 : 1.7}
                      className="dag-node-active-ring"
                    />
                  )}

                  {/* Node body */}
                  <rect
                    width={NODE_W}
                    height={NODE_H}
                    rx={10}
                    fill={
                      isSelected
                        ? '#172234'
                        : isDegraded
                        ? '#171510'
                        : '#101621'
                    }
                    stroke={strokeCol}
                    strokeWidth={isSelected || isSimActive || isFailed || isDegraded ? 1.75 : 1}
                  />

                  {/* Top accent bar */}
                  <rect
                    x={12}
                    y={0}
                    width={NODE_W - 24}
                    height={2.2}
                    rx={1}
                    fill={isFailed ? '#fb7185' : isDegraded ? '#f59e0b' : agent.color}
                    opacity={isSimActive || isSelected || isDegraded ? 1 : 0.72}
                  />

                  {/* Top-left: Agent Name */}
                  <text
                    x={12}
                    y={24}
                    fill="#f8fafc"
                    fontSize="13.5"
                    fontWeight="600"
                    fontFamily={
                      language === 'ar'
                        ? 'var(--font-ibm-arabic), sans-serif'
                        : 'var(--font-plus-jakarta), sans-serif'
                    }
                  >
                    {language === 'ar' ? agent.nameAr : agent.name}
                  </text>

                  {/* Top-right: Status dot + Queue badge */}
                  <circle cx={NODE_W - 56} cy={19.5} r={4} fill={dotColor} />
                  <rect
                    x={NODE_W - 46}
                    y={10.5}
                    width={36}
                    height={18}
                    rx={9}
                    fill={queueUrgent ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.08)'}
                    stroke={queueUrgent ? 'rgba(245,158,11,0.55)' : 'rgba(255,255,255,0.16)'}
                    strokeWidth={0.8}
                  />
                  <text
                    x={NODE_W - 28}
                    y={23}
                    textAnchor="middle"
                    fill={queueUrgent ? '#fde68a' : '#e2e8f0'}
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="var(--font-jetbrains-mono), monospace"
                  >
                    Q:{agent.queueDepth}
                  </text>

                  {/* Middle: FULL untruncated role text */}
                  <text
                    x={12}
                    y={46}
                    fill="#cbd5e1"
                    fontSize="10.5"
                  >
                    {language === 'ar' ? agent.roleAr : agent.role}
                  </text>

                  {/* Bottom row: Model mono 11px + accessible status label */}
                  <text
                    x={12}
                    y={68}
                    fill="#94a3b8"
                    fontSize="11"
                    fontFamily="var(--font-jetbrains-mono), monospace"
                  >
                    {agent.model}
                  </text>

                  <text
                    x={NODE_W - 12}
                    y={68}
                    textAnchor="end"
                    fill={isFailed ? '#fda4af' : isDegraded ? '#fcd34d' : dotColor}
                    fontSize="10"
                    fontWeight="500"
                  >
                    {statusLabel}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom legend bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-[#0b1017]/90 px-3.5 py-1.5 text-[11px] text-slate-400">
          <span>{t.graph.edgeLegend}</span>
          <div className="flex items-center gap-3">
            {(['active', 'degraded', 'waiting', 'idle'] as const).map((st) => (
              <span key={st} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: statusDotColor(st) }}
                />
                <span>{t.status[st]}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <span className="sr-only">{Object.keys(agentMap).length}</span>
    </div>
  );
}
