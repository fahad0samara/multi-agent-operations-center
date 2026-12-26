'use client';

import React, { useId, useState } from 'react';

interface SparklinePoint {
  label: string;
  value: number;
}

interface SparklineProps {
  points: SparklinePoint[];
  color: string;
  height?: number;
  className?: string;
  formatValue?: (val: number) => string;
}

export function Sparkline({
  points,
  color,
  height = 30,
  className = '',
  formatValue = (v) => String(v),
}: SparklineProps) {
  const rawId = useId();
  const gradId = `spark-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (points.length < 2) return null;

  const width = 220;
  const padX = 5;
  const padTop = 5;
  const padBottom = 4;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const range = max - min || 1;

  const coords = points.map((p, i) => {
    const x = padX + (i / (points.length - 1)) * (width - padX * 2);
    const y =
      height -
      padBottom -
      ((p.value - min) / range) * (height - padTop - padBottom);
    return { x, y, label: p.label, value: p.value };
  });

  const baselineY =
    height - padBottom - ((mean - min) / range) * (height - padTop - padBottom);

  const minIdx = values.indexOf(min);
  const maxIdx = values.indexOf(max);

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)},${height} L ${coords[0].x.toFixed(1)},${height} Z`;

  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;
  const bandW = (width - padX * 2) / Math.max(points.length - 1, 1);

  return (
    <div
      className={`relative w-full ${className}`}
      onMouseLeave={() => setHoverIdx(null)}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="block w-full"
        style={{ height }}
        role="img"
        aria-label={`Series range ${formatValue(min)} to ${formatValue(max)}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Baseline mean gridline */}
        <line
          x1={padX}
          x2={width - padX}
          y1={baselineY}
          y2={baselineY}
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="0.8"
          strokeDasharray="3 3"
          vectorEffect="non-scaling-stroke"
        />

        {/* Gradient area */}
        <path d={areaPath} fill={`url(#${gradId})`} />

        {/* Series line */}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="1.6"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Hover crosshair */}
        {hovered && (
          <line
            x1={hovered.x}
            x2={hovered.x}
            y1={0}
            y2={height}
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="0.9"
            vectorEffect="non-scaling-stroke"
          />
        )}

        {/* Interactive hit targets */}
        {coords.map((c, i) => (
          <rect
            key={c.label}
            x={c.x - bandW / 2}
            y={0}
            width={bandW}
            height={height}
            fill="transparent"
            className="cursor-crosshair"
            onMouseEnter={() => setHoverIdx(i)}
          />
        ))}
      </svg>

      {/* Non-distorted min/max/hover dots overlaid with percentages */}
      <span
        className="pointer-events-none absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0e131b] bg-slate-300"
        style={{
          left: `${(coords[minIdx].x / width) * 100}%`,
          top: `${(coords[minIdx].y / height) * 100}%`,
        }}
        title={`Min ${coords[minIdx].label}: ${formatValue(coords[minIdx].value)}`}
      />
      <span
        className="pointer-events-none absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0e131b]"
        style={{
          left: `${(coords[maxIdx].x / width) * 100}%`,
          top: `${(coords[maxIdx].y / height) * 100}%`,
          backgroundColor: color,
        }}
        title={`Max ${coords[maxIdx].label}: ${formatValue(coords[maxIdx].value)}`}
      />

      {hovered && (
        <>
          <span
            className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
            style={{
              left: `${(hovered.x / width) * 100}%`,
              top: `${(hovered.y / height) * 100}%`,
              backgroundColor: color,
            }}
          />
          <div
            className="pointer-events-none absolute -top-6 z-20 -translate-x-1/2 rounded border border-white/[0.16] bg-[#0a0f16]/95 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-slate-100 shadow-lg whitespace-nowrap"
            style={{
              left: `${Math.min(84, Math.max(16, (hovered.x / width) * 100))}%`,
            }}
          >
            {hovered.label} · {formatValue(hovered.value)}
          </div>
        </>
      )}
    </div>
  );
}
