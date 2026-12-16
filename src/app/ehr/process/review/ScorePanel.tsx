'use client';

import { useState } from 'react';

type Init = { s: number[]; c: string } | null;

// 평가자용 채점: 5항목을 0, 1, 2점으로 고르고 의견을 남긴다. 평가자마다 따로 저장된다.
export default function ScorePanel({ id, rubric, init }: { id: string; rubric: [string, string][]; init: Init }) {
  const [s, setS] = useState<(number | null)[]>(() => rubric.map((_, i) => (init ? init.s[i] ?? null : null)));
  const [c, setC] = useState(init?.c || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const done = s.every(x => x !== null);
  const sum = s.reduce<number>((a, x) => a + (x ?? 0), 0);
  const save = async () => {
    if (!done) { setMsg('빠진 항목이 있어요'); return; }
    setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/ehr/process/review', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, s, c }) });
      setMsg(r.ok ? '저장했어요' : '저장하지 못했어요');
    } catch { setMsg('저장하지 못했어요'); }
    setBusy(false);
  };
  return (
    <div className="sp">
      <style>{`
        .sp { background: #fff; border-radius: 22px; padding: 18px 20px; }
        .sp-h { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px; } .sp-h b { font-size: 18px; font-weight: 800; color: #191f28; } .sp-h span { font-weight: 800; color: var(--primary); }
        .sp-i { padding: 10px 0; border-top: 1px solid #f2f4f6; } .sp-i p { margin: 0 0 6px; font-size: 14px; font-weight: 700; color: #191f28; } .sp-i small { display: block; color: #8b95a1; font-size: 12.5px; line-height: 1.5; margin-bottom: 8px; }
        .sp-b { display: flex; gap: 6px; } .sp-b button { flex: 1; border: 1px solid #e0e4e9; background: #fff; border-radius: 10px; padding: 7px 0; font: inherit; font-weight: 700; color: #4e5968; cursor: pointer; }
        .sp-b button.on { border-color: var(--primary); color: var(--primary); box-shadow: inset 0 0 0 1px var(--primary); }
        .sp textarea { width: 100%; box-sizing: border-box; border: 1px solid #e0e4e9; border-radius: 12px; padding: 10px; font: inherit; font-size: 14px; resize: vertical; margin-top: 8px; }
        .sp-s { width: 100%; margin-top: 10px; border: 0; border-radius: 12px; padding: 12px; background: var(--primary); color: #fff; font: inherit; font-weight: 700; cursor: pointer; } .sp-s:disabled { opacity: .6; }
        .sp-m { margin: 8px 0 0; font-size: 13px; color: var(--primary); text-align: center; }
        @media print { .sp-s, .sp textarea { display: none; } }
      `}</style>
      <div className="sp-h"><b>채점</b><span>{sum}/{rubric.length * 2}</span></div>
      {rubric.map(([a, b], i) => (
        <div key={a} className="sp-i">
          <p>{a}</p><small>{b}</small>
          <div className="sp-b">{[0, 1, 2].map(v => <button key={v} type="button" className={s[i] === v ? 'on' : ''} onClick={() => { setS(x => x.map((y, k) => (k === i ? v : y))); setMsg(''); }}>{v}점</button>)}</div>
        </div>
      ))}
      <textarea rows={3} value={c} onChange={e => { setC(e.target.value); setMsg(''); }} placeholder="평가자 메모 (학생에게 보이지 않아요)" maxLength={1000} />
      <button type="button" className="sp-s" onClick={save} disabled={busy}>저장</button>
      {msg && <p className="sp-m">{msg}</p>}
    </div>
  );
}
