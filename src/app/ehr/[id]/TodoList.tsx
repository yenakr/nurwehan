'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData } from '../types';

const p2 = (n: number) => String(n).padStart(2, '0');
const day = () => { const d = vnow(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const hm = (plus = 0) => { const d = new Date(vnow().getTime() + plus * 60000); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const QUICK = ['활력징후 재측정', 'I/O 확인', '체위변경', '혈당 체크', '낙상 예방 교육', '보호자 면담', '퇴원 교육', '인계 전달사항 정리'];

// 간호사 개인 To-Do List: 환자 차트별로 저장
export default function TodoList({ data, setData, userName }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string }) {
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(x => x + 1), 30000); return () => clearInterval(id); }, []);
  const [text, setText] = useState('');
  const [time, setTime] = useState(() => hm(60));
  const [star, setStar] = useState(false);
  const [f, setF] = useState<'all' | 'open' | 'done'>('all');
  const today = day();
  const now = hm();
  const all = data.memos.map((m, idx) => ({ m, idx })).filter(x => x.m.type === '할일');
  const late = (m: Record<string, string>) => !m.done && (m.date || today) + ' ' + (m.time || '00:00') < today + ' ' + now;
  const rows = all
    .filter(x => f === 'all' || (f === 'done') === !!x.m.done)
    .sort((a, b) => Number(!!a.m.done) - Number(!!b.m.done) || ((a.m.date || today) + (a.m.time || '')).localeCompare((b.m.date || today) + (b.m.time || '')));
  const open = all.filter(x => !x.m.done).length;
  const lateN = all.filter(x => late(x.m)).length;

  const add = (t: string) => {
    const v = t.trim();
    if (!v) return;
    setData(d => ({ ...d, memos: [...d.memos, { type: '할일', text: v, date: today, time, star: star ? '1' : '', author: userName }] }));
    setText(''); setStar(false); setTime(hm(60));
  };
  const patch = (idx: number, p: Record<string, string>) => setData(d => ({ ...d, memos: d.memos.map((m, k) => (k === idx ? { ...m, ...p } : m)) }));
  const del = (idx: number) => setData(d => ({ ...d, memos: d.memos.filter((_, k) => k !== idx) }));

  return (
    <div className="td">
      <style>{`
        .td, .td *, .td *::before, .td *::after { box-sizing: border-box; }
        .td { display: flex; flex-direction: column; gap: 10px; padding: 12px; font-size: 13px; min-width: 0; }
        .td-add { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
        .td-add input[type=text] { flex: 1 1 220px; min-width: 0; height: 34px; padding: 0 10px; border: 1px solid var(--border); border-radius: 4px; font: inherit; }
        .td-add input[type=time] { height: 34px; padding: 0 8px; border: 1px solid var(--border); border-radius: 4px; font: inherit; }
        .td-add label { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; }
        .td-add button, .td-f button { height: 34px; padding: 0 16px; border: 1px solid var(--primary); background: var(--primary); color: #fff; border-radius: 4px; font: inherit; font-weight: 700; cursor: pointer; }
        .td-q { display: flex; flex-wrap: wrap; gap: 6px; }
        .td-q button { border: 1px solid var(--border); background: #fff; border-radius: 14px; padding: 3px 10px; font: inherit; font-size: 12px; cursor: pointer; }
        .td-q button:hover { border-color: var(--primary); color: var(--primary); }
        .td-f { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
        .td-f button { background: #fff; color: var(--text); border-color: var(--border); height: 28px; padding: 0 12px; }
        .td-f button.on { background: var(--primary); color: #fff; border-color: var(--primary); }
        .td-f span { margin-left: auto; color: var(--sub-text); }
        .td-f span b { color: #dc2626; }
        .td-l { list-style: none; margin: 0; padding: 0; border: 1px solid var(--border); border-radius: 6px; }
        .td-l li { display: grid; grid-template-columns: 24px 54px minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 8px 10px; border-bottom: 1px solid var(--border); }
        .td-l li:last-child { border-bottom: 0; }
        .td-l li.late { background: #fff4f2; } .td-l li.late .t { color: #dc2626; font-weight: 700; }
        .td-l li.done .x { text-decoration: line-through; color: var(--sub-text); }
        .td-l .x { overflow-wrap: anywhere; } .td-l .s { color: #d97706; font-weight: 700; margin-right: 4px; }
        .td-l .t { font-variant-numeric: tabular-nums; }
        .td-l .d { border: 0; background: none; color: var(--sub-text); font-size: 16px; cursor: pointer; }
        .td-none { padding: 24px; text-align: center; color: var(--sub-text); }
      `}</style>
      <form className="td-add" onSubmit={e => { e.preventDefault(); add(text); }}>
        <input type="text" value={text} onChange={e => setText(e.target.value)} aria-label="할 일" placeholder="할 일 입력" />
        <input type="time" value={time} onChange={e => setTime(e.target.value)} aria-label="시간" />
        <label><input type="checkbox" checked={star} onChange={e => setStar(e.target.checked)} />중요</label>
        <button type="submit">추가</button>
      </form>
      <div className="td-q">{QUICK.map(q => <button key={q} type="button" onClick={() => add(q)}>+ {q}</button>)}</div>
      <div className="td-f">
        {([['all', '전체'], ['open', '미완료'], ['done', '완료']] as const).map(([k, l]) => <button key={k} type="button" className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>)}
        <span>미완료 {open}건{lateN > 0 && <> · 지연 <b>{lateN}건</b></>}</span>
      </div>
      <ul className="td-l">
        {rows.map(({ m, idx }) => (
          <li key={idx} className={`${m.done ? 'done' : ''} ${late(m) ? 'late' : ''}`}>
            <input type="checkbox" checked={!!m.done} onChange={e => patch(idx, { done: e.target.checked ? '1' : '', doneAt: e.target.checked ? hm() : '' })} aria-label="완료" />
            <span className="t">{m.time}</span>
            <span className="x">{m.star && <span className="s">★</span>}{m.text}{m.done && m.doneAt ? ` (${m.doneAt} 완료)` : ''}</span>
            <button type="button" className="d" aria-label="삭제" onClick={() => del(idx)}>&times;</button>
          </li>
        ))}
        {rows.length === 0 && <li style={{ display: 'block' }}><div className="td-none">No data to display</div></li>}
      </ul>
    </div>
  );
}
