'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData } from '../types';

const p2 = (n: number) => String(n).padStart(2, '0');
const MEALS = ['조식', '중식', '석식'];

// 식이관리: 식사 빼기(결식)와 보호자식 추가
export default function DietWin({ data, setData, userName }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string }) {
  const now = vnow();
  const today = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`;
  const [nm, setNm] = useState('보호자식');
  const [meals, setMeals] = useState<string[]>(['중식']);
  const rows = data.dietord;
  const skipOf = (r: Record<string, string>) => (r.skip || '').split(',').filter(Boolean);
  const toggleSkip = (i: number, m: string) => setData(d => ({ ...d, dietord: d.dietord.map((r, k) => { if (k !== i) return r; const s = skipOf(r); return { ...r, skip: (s.includes(m) ? s.filter(x => x !== m) : [...s, m]).join(',') }; }) }));
  const add = () => {
    if (!meals.length) return;
    setData(d => ({ ...d, dietord: [...d.dietord, { kind: '보호자', type: nm.trim() || '보호자식', start: today, end: today, st: '등록', by: userName, note: meals.join(',') }] }));
  };
  const del = (i: number) => setData(d => ({ ...d, dietord: d.dietord.filter((_, k) => k !== i) }));
  return (
    <div className="dw">
      <table className="ns-nlist">
        <thead><tr><th>구분</th><th>식이</th><th>시작일</th><th>종료일</th><th>식사 ({today})</th><th /></tr></thead>
        <tbody>
          {rows.map((r, i) => r.kind === '보호자' ? (
            <tr key={i}><td>보호자</td><td>{r.type}</td><td>{r.start}</td><td>{r.end}</td><td>{r.note}</td><td><button type="button" onClick={() => del(i)}>삭제</button></td></tr>
          ) : (
            <tr key={i}><td>환자</td><td>{r.type}</td><td>{r.start}</td><td>{r.end}</td>
              <td>{r.st === '중지' ? '중지' : MEALS.map(m => <label key={m} className="dw-m"><input type="checkbox" checked={!skipOf(r).includes(m)} onChange={() => toggleSkip(i, m)} />{m}</label>)}</td><td /></tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="ns-nnone">No data to display</td></tr>}
        </tbody>
      </table>
      <div className="dw-add">
        <b>보호자식 추가</b>
        <input value={nm} onChange={e => setNm(e.target.value)} aria-label="보호자식" />
        {MEALS.map(m => <label key={m} className="dw-m"><input type="checkbox" checked={meals.includes(m)} onChange={() => setMeals(v => (v.includes(m) ? v.filter(x => x !== m) : [...v, m]))} />{m}</label>)}
        <button type="button" onClick={add} disabled={!meals.length}>추가</button>
      </div>
      <style>{`
        .dw { padding: 10px 12px; font-size: 13px; }
        .dw-m { display: inline-flex; align-items: center; gap: 3px; margin-right: 10px; white-space: nowrap; }
        .dw-add { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
        .dw-add input[type=text], .dw-add input:not([type]) { border: 1px solid var(--border); border-radius: 4px; padding: 4px 8px; font: inherit; width: 140px; }
      `}</style>
    </div>
  );
}
