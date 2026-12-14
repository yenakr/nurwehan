'use client';

import { useEffect, useRef, useState } from 'react';

export type TPt = { x: number; y: number; d: string; h: string };
export type TSeries = { name: string; pts: TPt[]; lo?: number; hi?: number };

/** 플로우시트 추이 그래프. x는 시작일 0시부터 지난 시간, 점을 누르면 표의 해당 칸으로 이동한다. */
export default function FlowTrend({ series, days, onPick }: { series: TSeries[]; days: string[]; onPick: (d: string, h: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(900);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(320, Math.round(el.clientWidth))));
    ro.observe(el); setW(Math.max(320, Math.round(el.clientWidth)));
    return () => ro.disconnect();
  }, []);
  const all = series.flatMap(s => s.pts);
  if (all.length === 0) return <p className="ft-none">내용 없음</p>;
  const H = 150, L = 38, R = 10, T = 10, B = 22;
  const x0 = Math.min(...all.map(p => p.x)), x1 = Math.max(...all.map(p => p.x));
  const span = Math.max(x1 - x0, 6);
  const ys = [...all.map(p => p.y), ...series.flatMap(s => [s.lo, s.hi].filter((v): v is number => v !== undefined))];
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  const padY = Math.max((y1 - y0) * 0.15, 1);
  y0 -= padY; y1 += padY;
  const X = (x: number) => L + ((x - x0) / span) * (W - L - R);
  const Y = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const out = (s: TSeries, v: number) => (s.lo !== undefined && v < s.lo) || (s.hi !== undefined && v > s.hi);
  const ticks = [y0 + padY, (y0 + y1) / 2, y1 - padY].map(v => Math.round(v * 10) / 10);
  const dayMarks = days.map((d, k) => ({ d, x: k * 24 })).filter(m => m.x >= x0 - 12 && m.x <= x1);
  return (
    <div className="ft" ref={box}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="추이 그래프">
        {ticks.map((v, k) => <g key={k}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke="#e3e8ee" /><text x={L - 5} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="#6b7785" fontWeight="500">{v}</text></g>)}
        {series.map((s, k) => s.lo !== undefined || s.hi !== undefined ? <rect key={`b${k}`} x={L} width={W - L - R} y={Y(s.hi ?? y1)} height={Math.max(0, Y(s.lo ?? y0) - Y(s.hi ?? y1))} fill="var(--primary)" opacity={0.08} /> : null)}
        {dayMarks.map(m => <g key={m.d}>{m.x >= x0 && <line x1={X(m.x)} x2={X(m.x)} y1={T} y2={H - B} stroke="#cfd6df" strokeDasharray="3 3" />}<text x={Math.max(L, X(Math.max(m.x, x0))) + 3} y={H - 6} fontSize="11" fill="#6b7785">{m.d.slice(5).replace('-', '/')}</text></g>)}
        {series.map((s, k) => (
          <g key={s.name}>
            <polyline fill="none" stroke={k ? '#8a97a6' : 'var(--primary)'} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={s.pts.map(p => `${X(p.x)},${Y(p.y)}`).join(' ')} />
            {s.pts.map(p => <circle key={`${p.d}${p.h}`} cx={X(p.x)} cy={Y(p.y)} r="4" fill={out(s, p.y) ? '#d32f2f' : '#fff'} stroke={out(s, p.y) ? '#d32f2f' : k ? '#8a97a6' : 'var(--primary)'} strokeWidth="2" style={{ cursor: 'pointer' }} onClick={() => onPick(p.d, p.h)}><title>{`${s.name} ${p.d.slice(5)} ${p.h}시 ${p.y}`}</title></circle>)}
          </g>
        ))}
      </svg>
      <style>{`.ft { border: 1px solid var(--border); border-radius: 12px; background: #fff; padding: 4px 6px; overflow: hidden; } .ft svg { display: block; font-family: inherit; } .ft svg text { font-variant-numeric: tabular-nums; } .ft-none { margin: 6px 0; font-size: 12.5px; color: var(--sub-text); }`}</style>
    </div>
  );
}
