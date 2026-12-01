'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData } from '../types';
import { catOf } from './CommBoard';

const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = () => { const t = vnow(); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };

// 진료메모: 메모장은 하나, 저장할 때마다 아래 이력에 남는다
export default function DocMemo({ data, setData, userName }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string }) {
  const all = data.memos.filter(m => m.type === '진료메모');
  const cur = all.length ? all[all.length - 1].text || '' : '';
  const [v, setV] = useState(cur);
  useEffect(() => { setV(cur); }, [cur]);
  const save = () => {
    const t = v.trim();
    if (!t || t === cur) return;
    setData(d => ({ ...d, memos: [...d.memos, { type: '진료메모', text: t, time: stamp(), author: userName }] }));
  };
  const [f1, setF1] = useState(''); const [f2, setF2] = useState(''); const [ap, setAp] = useState(['', '']);
  const hist = data.memos.filter(m => m.type === '진료메모').map((m, k) => ({ m, n: k + 1 })).filter(({ m }) => (!ap[0] || (m.time || '').slice(0, 10) >= ap[0]) && (!ap[1] || (m.time || '').slice(0, 10) <= ap[1])).reverse();
  return (
    <div className="dm">
      <h4>진료메모</h4>
      <textarea value={v} onChange={e => setV(e.target.value)} aria-label="진료메모" />
      <div className="dm-b"><button type="button" className="p" onClick={save} disabled={!v.trim() || v.trim() === cur}>저장</button></div>
      <h4>진료메모 이력</h4>
      <div className="dm-q"><b>조회기간</b><input type="date" value={f1} onChange={e => setF1(e.target.value)} />~<input type="date" value={f2} onChange={e => setF2(e.target.value)} /><button type="button" onClick={() => setAp([f1, f2])}>이력조회</button></div>
      <table className="dm-t">
        <thead><tr><th style={{ width: 50 }}>No.</th><th>메모내용</th><th style={{ width: 80 }}>등록자</th><th style={{ width: 130 }}>등록일시</th></tr></thead>
        <tbody>
          {hist.length === 0 && <tr><td colSpan={4} className="dm-n">No data to display</td></tr>}
          {hist.map(({ m, n }) => <tr key={n}><td>{n}</td><td className="l">{m.cat && <b>[{catOf(m.cat, '진료메모')}] </b>}{m.title && <strong>{m.title} </strong>}{m.text}</td><td>{m.author}</td><td>{m.time}</td></tr>)}
        </tbody>
      </table>
      <style>{`
        .dm { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; font-size: 13px; box-sizing: border-box; }
        .dm h4 { margin: 4px 0 0; font-size: 13px; color: var(--primary); }
        .dm textarea { width: 100%; box-sizing: border-box; min-height: 130px; resize: vertical; border: 1px solid var(--border); border-radius: 4px; padding: 8px 10px; font: inherit; line-height: 1.55; background: #fffef8; }
        .dm-b { position: sticky; bottom: 0; z-index: 3; background: #fff; padding: 6px 0; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; } .dm button { border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 3px 14px; font: inherit; cursor: pointer; } .dm button.p { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; } .dm button:disabled { opacity: .45; cursor: default; }
        .dm-q { display: flex; align-items: center; gap: 6px; } .dm-q input { padding: 2px 6px; border: 1px solid var(--border); border-radius: 3px; font: inherit; }
        .dm-t { width: 100%; border-collapse: collapse; min-width: 0 !important; } .dm-t th { background: #eaf0f7; padding: 5px 8px; border: 1px solid var(--border); } .dm-t td { padding: 5px 8px; border: 1px solid var(--border); text-align: center; } .dm-t td.l { text-align: left; white-space: pre-wrap; }
        .dm-n { padding: 16px; text-align: center; color: var(--sub-text); }
      `}</style>
    </div>
  );
}
