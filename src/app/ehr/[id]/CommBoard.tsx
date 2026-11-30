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
  return (
    <div className="cb">
      <div className="cb-top">
        <b>{i.name || '-'}</b><span>{i.ptNo} · {i.ward} {i.bed}</span>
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
      <div className="cb-l">
        {rows.length === 0 && <div className="cb-none">No data to display</div>}
        {rows.map(({ m, k }) => (
          <div key={k} className="cb-p">
            <div><b>[{catOf(m.cat, kind)}]</b><i>{m.time} · {m.author}{m.shift ? ` (${m.shift})` : ''}</i>{m.author === userName && <button type="button" onClick={() => del(k)}>삭제</button>}</div>
            {m.title && <h4>{m.title}</h4>}
            <p>{m.text}</p>
          </div>
        ))}
      </div>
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
        .cb-l { display: flex; flex-direction: column; gap: 8px; }
        .cb-p { border: 1px solid var(--border); border-radius: 6px; padding: 10px 12px; background: #fff; }
        .cb-p > div { display: flex; gap: 8px; align-items: center; font-size: 12px; flex-wrap: wrap; }
        .cb-p > div i { color: var(--sub-text); font-style: normal; }
        .cb-p > div button { margin-left: auto; height: 24px; padding: 0 8px; border: 0; background: none; color: #c0392b; font-size: 12px; }
        .cb-p h4 { margin: 6px 0 0; font-size: 14px; }
        .cb-p p { margin: 4px 0 0; white-space: pre-wrap; font-size: 13px; line-height: 1.55; }
        .cb-none { text-align: center; color: var(--sub-text); padding: 20px; }
      `}</style>
    </div>
  );
}
