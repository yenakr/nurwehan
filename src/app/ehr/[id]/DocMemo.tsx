'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import type { ChartData } from '../types';
import { catOf } from './CommBoard';

const T = '공통메모';

// 진료메모: 위는 공통 메모(메모장), 아래는 진료메모 이력
export default function DocMemo({ data, setData }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>> }) {
  const cur = data.memos.find(m => m.type === T)?.text || '';
  const [v, setV] = useState(cur);
  useEffect(() => { setV(cur); }, [cur]);
  const save = () => {
    if (v === cur) return;
    setData(d => {
      const k = d.memos.findIndex(m => m.type === T);
      return { ...d, memos: k < 0 ? [...d.memos, { type: T, text: v }] : d.memos.map((m, j) => (j === k ? { ...m, text: v } : m)) };
    });
  };
  const hist = data.memos.filter(m => m.type === '진료메모').reverse();
  return (
    <div className="dm">
      <h4>공통 메모</h4>
      <textarea value={v} onChange={e => setV(e.target.value)} onBlur={save} aria-label="공통 메모" />
      <h4>진료메모 이력</h4>
      <div className="dm-l">
        {hist.length === 0 && <div className="dm-n">No data to display</div>}
        {hist.map((m, k) => (
          <div key={k} className="dm-r">
            <span>{m.time}</span><span>{m.author}</span>
            <p>{m.cat && <b>[{catOf(m.cat, '진료메모')}] </b>}{m.title && <strong>{m.title} </strong>}{m.text}</p>
          </div>
        ))}
      </div>
      <style>{`
        .dm { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; font-size: 13px; box-sizing: border-box; }
        .dm h4 { margin: 4px 0 0; font-size: 13px; color: var(--primary); }
        .dm textarea { width: 100%; box-sizing: border-box; min-height: 130px; resize: vertical; border: 1px solid var(--border); border-radius: 4px; padding: 8px 10px; font: inherit; line-height: 1.55; background: #fffef8; }
        .dm-l { border-top: 1px solid var(--border); }
        .dm-r { display: grid; grid-template-columns: 120px 70px minmax(0, 1fr); gap: 8px; padding: 6px 4px; border-bottom: 1px solid #eef1f5; }
        .dm-r span { color: var(--sub-text); font-size: 12px; }
        .dm-r p { margin: 0; white-space: pre-wrap; line-height: 1.5; }
        .dm-n { padding: 16px; text-align: center; color: var(--sub-text); }
      `}</style>
    </div>
  );
}
