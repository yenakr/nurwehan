'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData, Row } from '../types';

const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = () => { const d = vnow(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export const COMM_CATS = ['주요정보', '진료', '검사', '투약', '특수치료', '항암치료', '기타/외부자료', '수혈', 'Notify'];
// 지침에 없는 예전 분류는 가까운 분류로 보여 준다
export const catOf = (c: string | undefined, kind: string = '간호의사소통') => { const L = kind === '진료메모' ? DOC_MEMO_CATS : COMM_CATS; return c && L.includes(c) ? c : (kind === '진료메모' ? '기타' : c === '식이' || c === '보호자' || c === '기타' || !c ? '기타/외부자료' : '주요정보'); };
export const DOC_MEMO_CATS = ['진료', '식이', '상처관리/적용기구', '환자정보', '검사', '기타'];

export default function CommBoard({ data, setData, userName, duty, onJump, jumpMsg, kind = '간호의사소통' }: {
  kind?: '간호의사소통' | '진료메모'; data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string; duty: string; onJump: (q: string) => void; jumpMsg: string;
}) {
  const i = data.info;
  const [no, setNo] = useState('');
  const CATS = kind === '진료메모' ? DOC_MEMO_CATS : COMM_CATS;
  const [cat, setCat] = useState(CATS[0]);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [f, setF] = useState('전체');
  const [open, setOpen] = useState(-1);
  const mine = data.memos.map((m, k) => ({ m, k })).filter(x => x.m.type === kind);
  const rows = mine.filter(x => f === '전체' || catOf(x.m.cat, kind) === f).reverse();
  const add = () => {
    const t = text.trim();
    if (!t) return;
    setData(d => ({ ...d, memos: [...d.memos, { type: kind, title: title.trim(), text: t, cat, time: stamp(), author: userName, shift: duty }] }));
    setText('');
    setTitle('');
  };
  const del = (k: number) => setData(d => ({ ...d, memos: d.memos.filter((_, j) => j !== k) }));
  const sel = rows.find(r => r.k === open)?.m;
  return (
    <div className="cb">
      <div className="cb-top">
        <b>{i.name || '-'}</b><span>{i.ptNo} {i.ward} {i.bed}</span>
        <form onSubmit={e => { e.preventDefault(); onJump(no); }}>
          <input value={no} onChange={e => setNo(e.target.value)} placeholder="환자번호" aria-label="환자번호" />
          <button type="submit" className="p" disabled={!no.trim()}>이동</button>
        </form>
        {jumpMsg && <em>{jumpMsg}</em>}
      </div>
      <div className="cb-f">
        {['전체', ...CATS].map(c => <button key={c} type="button" className={f === c ? 'on' : ''} onClick={() => setF(c)}>{c}</button>)}
      </div>
      <div className="cb-w">
        <select value={cat} onChange={e => setCat(e.target.value)} aria-label="분류">{CATS.map(c => <option key={c}>{c}</option>)}</select>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="제목" aria-label="제목" />
        <textarea value={text} onChange={e => setText(e.target.value)} placeholder="내용" aria-label="내용" />
        <div className="ac"><button type="button" className="p" onClick={add} disabled={!text.trim()}>등록</button></div>
      </div>
      <table className="cb-t">
        <thead><tr><th style={{ width: 120 }}>분류</th><th>제목</th><th style={{ width: 90 }}>작성자</th><th style={{ width: 130 }}>작성일시</th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={4} className="cb-none">No data to display</td></tr>}
          {rows.map(({ m, k }) => [
            <tr key={k} className={open === k ? 'on' : ''} onClick={() => setOpen(k)}><td>{catOf(m.cat, kind)}</td><td className="l">{m.title || (m.text || '').slice(0, 40)}</td><td>{m.author}</td><td>{m.time}</td></tr>,

          ])}
        </tbody>
      </table>
      {sel && (
        <div className="cb-pk" role="dialog" aria-label="게시글">
          <div className="cb-pm" onClick={() => setOpen(-1)} />
          <div className="cb-pb">
            <header><b>{sel.title || (sel.text || '').slice(0, 40)}</b><button type="button" onClick={() => setOpen(-1)}>닫기</button></header>
            <div className="cb-pi">{catOf(sel.cat, kind)}  {sel.author}  {sel.time}</div>
            <p>{sel.text}</p>
            {sel.author === userName && <footer><button type="button" className="d" onClick={() => del(open)}>삭제</button></footer>}
          </div>
        </div>
      )}
      <style>{`
        .cb { display: flex; flex-direction: column; gap: 10px; width: 100%; box-sizing: border-box; }
        .cb *, .cb *::before, .cb *::after { box-sizing: border-box; }
        .cb-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding-bottom: 8px; border-bottom: 1px solid var(--border); }
        .cb-top span { color: var(--sub-text); font-size: 13px; }
        .cb-top form { margin-left: auto; display: flex; gap: 6px; }
        .cb-top input { width: 120px; height: 32px; padding: 0 10px; border: 1px solid var(--border); border-radius: 4px; font: inherit; font-size: 13px; }
        .cb-top em { color: #c0392b; font-style: normal; font-size: 12px; width: 100%; text-align: right; }
        .cb button { font: inherit; font-size: 13px; height: 32px; padding: 0 14px; border: 1px solid var(--border); border-radius: 4px; background: #fff; color: var(--text); cursor: pointer; white-space: nowrap; }
        .cb button:disabled { opacity: .45; cursor: default; }
        .cb button.p { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
        .cb-f { display: flex; flex-wrap: wrap; gap: 6px; }
        .cb-f button { height: 28px; border-radius: 999px; padding: 0 12px; font-size: 12.5px; }
        .cb-f button.on { background: var(--primary); color: #fff; border-color: var(--primary); }
        .cb-w { border: 1px solid var(--border); border-radius: 6px; padding: 10px; background: #f8fafc; display: grid; grid-template-columns: 130px minmax(0, 1fr); gap: 8px; }
        .cb-w select, .cb-w input, .cb-w textarea { font: inherit; font-size: 13px; border: 1px solid var(--border); border-radius: 4px; background: #fff; padding: 0 10px; min-width: 0; width: 100%; }
        .cb-w select, .cb-w input { height: 34px; }
        .cb-w textarea { grid-column: 1 / -1; padding: 8px 10px; resize: vertical; min-height: 72px; }
        .cb-w .ac { grid-column: 1 / -1; display: flex; justify-content: flex-end; }
        .cb-t { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 0 !important; }
        .cb-t th { background: #eaf0f7; padding: 6px 8px; border: 1px solid var(--border); white-space: nowrap; }
        .cb-t td { padding: 6px 8px; border: 1px solid var(--border); text-align: center; } .cb-t td.l { text-align: left; }
        .cb-t tbody tr:not(.cb-x) { cursor: pointer; } .cb-t tr.on td { background: #f1f6fc; }
        .cb-x td { text-align: left !important; background: #fafbfc; } .cb-x p { margin: 0; white-space: pre-wrap; line-height: 1.55; }
        .cb-x button.d { margin-top: 6px; height: 24px; padding: 0 8px; color: #c0392b; }
        .cb-l { display: flex; flex-direction: column; gap: 8px; }
        .cb-p { border: 1px solid var(--border); border-radius: 6px; padding: 10px 12px; background: #fff; }
        .cb-p > div { display: flex; gap: 8px; align-items: center; font-size: 12px; flex-wrap: wrap; }
        .cb-p > div i { color: var(--sub-text); font-style: normal; }
        .cb-p > div button { margin-left: auto; height: 24px; padding: 0 8px; border: 0; background: none; color: #c0392b; font-size: 12px; }
        .cb-p h4 { margin: 6px 0 0; font-size: 14px; }
        .cb-p p { margin: 4px 0 0; white-space: pre-wrap; font-size: 13px; line-height: 1.55; }
        .cb-none { text-align: center; color: var(--sub-text); padding: 20px; }
        .cb-pk { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 16px; }
        .cb-pm { position: absolute; inset: 0; background: rgba(0,0,0,.3); }
        .cb-pb { position: relative; background: #fff; border: 1px solid var(--border); border-radius: 6px; width: min(480px, 100%); max-height: 80vh; display: flex; flex-direction: column; box-shadow: 0 8px 28px rgba(0,0,0,.2); }
        .cb-pb header { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid var(--border); background: #f3f6fa; }
        .cb-pb header b { min-width: 0; overflow-wrap: anywhere; }
        .cb-pb header button, .cb-pb footer button { border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 3px 12px; font: inherit; cursor: pointer; flex: none; }
        .cb-pi { padding: 8px 14px 0; font-size: 12.5px; color: var(--sub-text); }
        .cb-pb p { margin: 0; padding: 10px 14px 14px; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.6; }
        .cb-pb footer { padding: 8px 14px; border-top: 1px solid var(--border); text-align: right; }
      `}</style>
    </div>
  );
}
