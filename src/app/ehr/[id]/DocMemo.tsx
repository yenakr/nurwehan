'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData } from '../types';
import { catOf } from './CommBoard';

const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = () => { const t = vnow(); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}:${p2(t.getSeconds())}`; };

// 진료메모 관리: 메모장은 하나, 저장할 때마다 아래 이력에 남고 이력을 누르면 그 내용이 위에 보인다
export default function DocMemo({ data, setData, userName, onClose }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string; onClose?: () => void }) {
  const all = data.memos.filter(m => m.type === '진료메모');
  const cur = all.length ? all[all.length - 1].text || '' : '';
  const [v, setV] = useState(cur);
  const [sel, setSel] = useState(-1);
  useEffect(() => { setV(cur); setSel(-1); }, [cur]);
  const i = data.info;
  const save = () => {
    const t = v.trim();
    if (!t || t === cur) return;
    setData(d => ({ ...d, memos: [...d.memos, { type: '진료메모', text: t, time: stamp(), author: userName }] }));
  };
  // 삭제: 위에 보이는 메모를 이력에서 지운다
  const del = () => {
    const target = sel >= 0 ? all[sel] : all[all.length - 1];
    if (!target) return;
    setData(d => ({ ...d, memos: d.memos.filter(m => m !== target) }));
  };
  const rows = all.map((m, k) => ({ m, k })).reverse();
  return (
    <div className="dm">
      <div className="dm-hd"><b>진료메모</b><span>{i.ptNo} ( {i.name} {(i.ageSex || '').replace(/\s/g, '')} )</span></div>
      <textarea value={v} onChange={e => { setV(e.target.value); setSel(-1); }} aria-label="진료메모" />
      <div className="dm-tab"><span>진료메모 이력</span></div>
      <div className="dm-tw">
        <table className="dm-t">
          <thead><tr><th style={{ width: 150 }}>변경일시</th><th>메모내용</th><th style={{ width: 90 }}>수정자</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={3} className="dm-n">No data to display</td></tr>}
            {rows.map(({ m, k }) => (
              <tr key={k} className={sel === k ? 'on' : ''} onClick={() => { setSel(k); setV(m.text || ''); }}>
                <td>{m.time}</td><td className="l">{m.cat ? `[${catOf(m.cat, '진료메모')}] ` : ''}{m.title ? `${m.title} ` : ''}{(m.text || '').replace(/\s*\n\s*/g, ' ')}</td><td>{m.author}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="dm-b"><button type="button" onClick={save} disabled={!v.trim() || v.trim() === cur}>저장</button><button type="button" onClick={del} disabled={all.length === 0}>삭제</button><button type="button" onClick={onClose}>종료 (Esc)</button></div>
      <style>{`
        .dm { display: flex; flex-direction: column; height: 100%; min-height: 0; font-size: 13px; box-sizing: border-box; background: #fff; }
        .dm-hd { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 12px 16px 8px; } .dm-hd b { color: var(--primary); } .dm-hd span { font-weight: 700; font-size: 15px; grid-column: 2; }
        .dm textarea { margin: 0 14px; height: 120px; flex: none; box-sizing: border-box; resize: none; border: 1px solid #9aa7b8; padding: 8px 10px; font: inherit; line-height: 1.55; background: #fff; }
        .dm-tab { margin: 12px 14px 0; border-bottom: 1px solid var(--border); } .dm-tab span { display: inline-block; padding: 7px 16px; border: 1px solid var(--border); border-bottom: 2px solid #fff; margin-bottom: -1px; color: var(--primary); font-weight: 700; background: #fff; }
        .dm-tw { flex: 1 1 0; min-height: 0; overflow: auto; margin: 0 14px; border: 1px solid var(--border); border-top: 0; }
        .dm-t { width: 100%; border-collapse: collapse; min-width: 0 !important; } .dm-t th { background: #f1f4f8; padding: 6px 8px; border: 1px solid #d5dbe3; position: sticky; top: 0; } .dm-t td { padding: 5px 8px; border: 1px solid #d5dbe3; text-align: center; white-space: nowrap; } .dm-t td.l { text-align: left; max-width: 380px; overflow: hidden; text-overflow: ellipsis; }
        .dm-t tbody tr { cursor: default; } .dm-t tbody tr.on td { background: #dfe8f7; }
        .dm-n { padding: 16px !important; text-align: center; color: var(--sub-text); }
        .dm-b { display: flex; justify-content: flex-end; gap: 6px; padding: 8px 14px; } .dm-b button { height: 28px; border: 1px solid #aeb8c6; background: #fff; border-radius: 3px; padding: 0 16px; font: inherit; font-weight: 700; cursor: pointer; color: var(--primary); } .dm-b button:disabled { opacity: .45; cursor: default; }
      `}</style>
    </div>
  );
}
