'use client';
import { useState } from 'react';
import type { GStep } from './guide';
import { BOOK, CH, critsOfStep } from './textbook';

const hl = (t: string) => t.split(/\*\*(.+?)\*\*/g).map((x, i) => (i % 2 ? <b key={i} className="gp-k">{x}</b> : x));

export default function GuidePager({ steps, start = 0 }: { steps: GStep[]; start?: number }) {
  const [n, setN] = useState(Math.max(0, Math.min(start, steps.length - 1)));
  const g = steps[n];
  return (
    <section className="gp">
      <div className="gp-top">
        <div className="gp-tabs" role="tablist">
          {steps.map((s, i) => <button key={s.name} type="button" role="tab" aria-selected={i === n} className={i === n ? 'on' : ''} onClick={() => setN(i)}>{s.name}</button>)}
        </div>
        <div className="gp-nav">
          <button type="button" aria-label="이전 단계" disabled={n === 0} onClick={() => setN(n - 1)}>&lsaquo;</button>
          <button type="button" aria-label="다음 단계" disabled={n === steps.length - 1} onClick={() => setN(n + 1)}>&rsaquo;</button>
        </div>
      </div>
      <div className="gp-body">
        <div>
          <em>STEP {n + 1}</em>
          <strong>{g.name}</strong>
          <p>{g.q}</p>
        </div>
        <ul>{g.how.map((t, k) => <li key={k}>{hl(t)}</li>)}</ul>
        <div className="gp-no"><span>이런 실수를 조심해요</span><ul>{g.slip.map((t, k) => <li key={k}>{hl(t)}</li>)}</ul></div>
      </div>
      <details className="gp-tb" key={n}>
        <summary>교재 기준 <small>{BOOK}</small></summary>
        <ul>{critsOfStep(n).map(c => <li key={c.id}><div><b>{c.topic}</b><span>{c.text}</span></div><code>{CH[c.ch]} p.{c.p}</code></li>)}</ul>
      </details>
      <style>{`
        .gp-tb { margin-top: 16px; padding-top: 12px; border-top: 1px solid #f2f4f6; }
        .gp-tb summary { cursor: pointer; font-size: 13.5px; font-weight: 700; color: #4e5968; list-style: none; display: flex; align-items: baseline; gap: 8px; }
        .gp-tb summary::-webkit-details-marker { display: none; }
        .gp-tb summary::after { content: '\\25BE'; margin-left: auto; color: #8b95a1; }
        .gp-tb[open] summary::after { content: '\\25B4'; }
        .gp-tb summary small { font-weight: 500; color: #8b95a1; font-size: 12.5px; }
        .gp-tb ul { list-style: none; margin: 10px 0 0; padding: 0; }
        .gp-tb li { display: flex; justify-content: space-between; gap: 16px; padding: 11px 0; border-top: 1px solid #f2f4f6; }
        .gp-tb li div { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
        .gp-tb li b { font-size: 14px; color: #191f28; }
        .gp-tb li span { font-size: 13.5px; line-height: 1.55; color: #4e5968; }
        .gp-tb li code { flex: none; align-self: flex-start; padding: 3px 8px; border-radius: 8px; background: #f2f4f6; color: #6b7684; font: 600 12px inherit; white-space: nowrap; }
        .gp { background: #fff; border-radius: 22px; padding: 18px 22px 22px; margin-bottom: 14px; }
        .gp-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px; }
        .gp-tabs { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; }
        .gp-tabs button { flex: none; border: 0; border-radius: 999px; padding: 7px 14px; background: #f2f4f6; color: #6b7684; font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer; }
        .gp-tabs button.on { background: var(--primary); color: #fff; }
        .gp-nav { display: flex; gap: 6px; flex: none; }
        .gp-nav button { width: 34px; height: 34px; border: 0; border-radius: 50%; background: #f2f4f6; color: #4e5968; font-size: 22px; line-height: 1; cursor: pointer; padding: 0 0 3px; }
        .gp-nav button:disabled { opacity: .35; cursor: default; }
        .gp-body { display: grid; grid-template-columns: 0.65fr 2fr; gap: 8px 28px; }
        .gp-body em { font-style: normal; font-size: 13px; font-weight: 700; color: var(--primary); }
        .gp-body strong { display: block; font-size: 24px; font-weight: 800; margin: 4px 0; color: #191f28; }
        .gp-body p { margin: 0; color: #6b7684; font-size: 15px; line-height: 1.5; }
        .gp-body ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; }
        .gp-body li { font-size: 14.5px; line-height: 1.55; color: #333d4b; padding-left: 14px; position: relative; }
        .gp-body li::before { content: ''; position: absolute; left: 0; top: 9px; width: 5px; height: 5px; border-radius: 50%; background: #b0b8c1; }
        .gp-k { font-weight: 700; color: var(--primary); }
        .gp-no { grid-column: 2; padding-top: 12px; border-top: 1px solid #f2f4f6; margin-top: 4px; }
        .gp-no span { display: block; font-size: 12px; font-weight: 700; color: #8b95a1; margin-bottom: 8px; }
        @media (max-width: 700px) { .gp { padding: 16px 18px 20px; } .gp-body { grid-template-columns: 1fr; } .gp-no { grid-column: 1; } }
      `}</style>
    </section>
  );
}
