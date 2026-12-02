'use client';

import { vnow } from './vclock';
import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { notify } from '@/components/Dialog';
import { withBp, type ChartData, type Row } from './types';

export type BulkPt = { self?: boolean; key: string; bed: string; name: string; ageSex: string; id?: string; make: () => { title: string; subject: string | null; data: unknown } };

const COLS: { key: string; label: string; ph: string; ro?: boolean }[] = [
  { key: 'sbp', label: 'NIBP(수축)', ph: '120' },
  { key: 'dbp', label: 'NIBP(이완)', ph: '80' },
  { key: 'hr', label: 'PR', ph: '72' },
  { key: 'rr', label: 'RR', ph: '18' },
  { key: 'bt', label: 'BT', ph: '36.5' },
  { key: 'spo2', label: 'SpO₂', ph: '98' },
  { key: 'cvd', label: 'CVD', ph: '' },
  { key: 'stool', label: 'Stool(회)', ph: '' },
  { key: 'urine', label: 'Urine 횟수', ph: '' },
  { key: 'weight', label: '체중', ph: '60' },
  { key: 'height', label: '신장', ph: '165' },
  { key: 'waist', label: '복위', ph: '80' },
];
const nowHM = () => { const d = vnow(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

export default function WardBulk({ pts, onClose, onSelf, head, lastWt }: { pts: BulkPt[]; onClose: () => void; onSelf?: (row: Row) => void; head?: ReactNode; lastWt?: (p: BulkPt) => string }) {
  const router = useRouter();
  const [vals, setVals] = useState<Record<string, Row>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: string, f: string, v: string) => setVals(s => ({ ...s, [k]: { ...(s[k] || {}), [f]: v } }));
  const tm = (k: string) => vals[k]?.vt || nowHM();
  const has = (k: string) => COLS.some(c => vals[k]?.[c.key]);

  const apply = async () => {
    const todo = pts.filter(p => has(p.key));
    if (todo.length === 0) return;
    setBusy(true);
    try {
      let n = 0;
      todo.filter(p => p.self).forEach(p => { onSelf?.(withBp({ ...vals[p.key], time: tm(p.key) })); n++; });
      const saved = todo.filter(p => p.id && !p.self).map(p => ({ id: p.id as string, row: withBp({ ...vals[p.key], time: tm(p.key) }) }));
      if (saved.length) {
        const r = await fetch('/api/ehr/bulk-vitals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: saved }) });
        const j = await r.json().catch(() => ({}));
        n += r.ok ? Number(j.n) || 0 : 0;
      }
      for (const p of todo.filter(p => !p.id && !p.self)) {
        const m = p.make();
        const d = m.data as ChartData;
        const r = await fetch('/api/ehr', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...m, data: { ...d, vitals: [...(d.vitals || []), withBp({ ...vals[p.key], time: tm(p.key) })] } }) });
        if (r.ok) n++;
      }
      notify(`${n}명 입력했어요.`);
      router.refresh();
      onClose();
    } finally { setBusy(false); }
  };

  return (
    <div className="wbk">
      <style>{`
        .wbk { background: var(--background, #fff); color: inherit; border: 1px solid var(--border); border-radius: 10px; padding: 12px; margin-bottom: 12px; display: flex; flex-direction: column; gap: 10px; }
        .wbk .sc { overflow-x: auto; }
        .wbk table { border-collapse: collapse; width: 100%; font-size: 13px; }
        .wbk th { text-align: left; padding: 4px 6px; color: var(--sub-text); font-weight: 600; white-space: nowrap; }
        .wbk td { padding: 2px 3px; white-space: nowrap; }
        .wbk td.pt { padding-right: 8px; }
        .wbk input { width: 100%; min-width: 62px; box-sizing: border-box; border: 1px solid var(--border); border-radius: 6px; padding: 7px 8px; font: inherit; background: transparent; color: inherit; }
        .wbk .bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
        .wbk .bar button { border: 1px solid var(--border); background: transparent; color: inherit; border-radius: 999px; padding: 6px 14px; font: inherit; font-size: 12.5px; cursor: pointer; }
        .wbk .bar .ok { margin-left: auto; background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
        .wbk .bar input { width: 84px; }
      `}</style>
      <div className="bar">
        <b style={{ fontSize: 14 }}>신체계측 일괄입력</b>
        {head}
        <button type="button" onClick={() => setVals({})}>비우기</button>
      </div>
      <div className="sc">
        <table>
          <thead><tr><th>병상</th><th>환자</th>{COLS.map(c => <th key={c.key}>{c.label}</th>)}<th>최근체중</th><th>활력측정일시</th></tr></thead>
          <tbody>
            {pts.map(p => (
              <tr key={p.key}>
                <td className="pt"><b>{p.bed}</b></td>
                <td className="pt">{p.name} {p.ageSex}</td>
                {COLS.map(c => <td key={c.key}><input value={vals[p.key]?.[c.key] || ''} inputMode="decimal" onChange={e => set(p.key, c.key, e.target.value)} aria-label={`${p.bed} ${c.label}`} /></td>)}
              <td className="pt">{lastWt?.(p) || ''}</td><td><input value={vals[p.key]?.vt ?? ''} placeholder={nowHM()} onChange={e => set(p.key, 'vt', e.target.value)} aria-label={`${p.bed} 활력측정일시`} /></td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bar">
        <button type="button" onClick={onClose}>닫기</button>
        <button type="button" className="ok" disabled={busy} onClick={apply}>{busy ? '입력 중' : '입력'}</button>
      </div>
    </div>
  );
}
