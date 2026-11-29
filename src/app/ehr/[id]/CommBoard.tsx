'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import { DEPTS, staffOf } from '../directory';
import type { ChartData, Row } from '../types';

const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = () => { const d = vnow(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const CATS = ['주치의 노티방법', '주요정보', '진료', '검사', '투약', '특수치료', '식이', '보호자', '기타'];

export default function CommBoard({ data, setData, userName, duty, onJump, jumpMsg }: {
  data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string; duty: string; onJump: (q: string) => void; jumpMsg: string;
}) {
  const i = data.info;
  const [no, setNo] = useState('');
  const [cat, setCat] = useState(CATS[0]);
  const [text, setText] = useState('');
  const [f, setF] = useState('전체');
  const dn = DEPTS.find(d => d.code === i.dept)?.name || i.dept || '';
  const att = staffOf(i.dept || '').find(s => s.name === i.attending);
  // 주치의 노티방법 기본 안내(타과 입원 환자는 병동 담당 교수가 아닌 해당 과에 연락)
  const base: Row = { type: '간호의사소통', cat: '주치의 노티방법', author: '병동', time: '', text: `주치의 ${i.attending || '-'}${att ? ` (${dn} ${att.rank}, 내선 ${att.ext})` : ''}${dn ? ` · ${dn} 환자 — 병동 담당 교수가 아닌 ${dn} 당직의/주치의에게 Notify` : ''}`, base: '1' };
  const mine = data.memos.map((m, k) => ({ m, k })).filter(x => x.m.type === '간호의사소통');
  const rows = mine.filter(x => f === '전체' || x.m.cat === f).reverse();
  const add = () => {
    const t = text.trim();
    if (!t) return;
    setData(d => ({ ...d, memos: [...d.memos, { type: '간호의사소통', text: t, cat, time: stamp(), author: userName, shift: duty }] }));
    setText('');
  };
  const del = (k: number) => setData(d => ({ ...d, memos: d.memos.filter((_, j) => j !== k) }));
  return (
    <div className="cb">
      <div className="cb-top">
        <b>{i.name || '-'}</b><span>{i.ptNo} · {i.ward} {i.bed}</span>
        <form onSubmit={e => { e.preventDefault(); onJump(no); }}>
          <input value={no} onChange={e => setNo(e.target.value)} placeholder="환자번호" aria-label="환자번호" />
          <button type="submit" disabled={!no.trim()}>이동</button>
        </form>
        {jumpMsg && <em>{jumpMsg}</em>}
      </div>
      <div className="cb-f">
        {['전체', ...CATS].map(c => <button key={c} type="button" className={f === c ? 'on' : ''} onClick={() => setF(c)}>{c}</button>)}
      </div>
      <div className="cb-l">
        {(f === '전체' || f === base.cat) && <div className="cb-p cb-b"><div><b>[{base.cat}]</b><i>{base.author}</i></div><p>{base.text}</p></div>}
        {rows.map(({ m, k }) => (
          <div key={k} className="cb-p">
            <div><b>[{m.cat || '기타'}]</b><i>{m.time} · {m.author}{m.shift ? ` (${m.shift})` : ''}</i>{m.author === userName && <button type="button" onClick={() => del(k)}>삭제</button>}</div>
            <p>{m.text}</p>
          </div>
        ))}
      </div>
      <div className="cb-w">
        <select value={cat} onChange={e => setCat(e.target.value)} aria-label="분류">{CATS.map(c => <option key={c}>{c}</option>)}</select>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={2} aria-label="내용" />
        <button type="button" onClick={add} disabled={!text.trim()}>등록</button>
      </div>
      <style>{`
        .cb { display: flex; flex-direction: column; gap: 8px; max-width: 820px; }
        .cb-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .cb-top span { color: var(--muted, #667); font-size: 13px; }
        .cb-top form { margin-left: auto; display: flex; gap: 4px; }
        .cb-top input { width: 110px; }
        .cb-top em { color: #c0392b; font-style: normal; font-size: 12px; width: 100%; text-align: right; }
        .cb-f { display: flex; flex-wrap: wrap; gap: 4px; }
        .cb-f button { border: 1px solid var(--border); background: none; border-radius: 12px; padding: 2px 10px; font: inherit; font-size: 12px; cursor: pointer; }
        .cb-f button.on { background: var(--primary); color: #fff; border-color: var(--primary); }
        .cb-l { display: flex; flex-direction: column; gap: 6px; }
        .cb-p { border: 1px solid var(--border); border-radius: 6px; padding: 8px 10px; }
        .cb-b { background: rgba(0,0,0,.03); }
        .cb-p > div { display: flex; gap: 8px; align-items: center; font-size: 12px; }
        .cb-p > div i { color: var(--muted, #667); font-style: normal; }
        .cb-p > div button { margin-left: auto; border: 0; background: none; color: #c0392b; cursor: pointer; font-size: 12px; }
        .cb-p p { margin: 4px 0 0; white-space: pre-wrap; font-size: 13px; }
        .cb-w { display: grid; grid-template-columns: auto 1fr auto; gap: 6px; align-items: start; }
        .cb-w textarea { font: inherit; font-size: 13px; resize: vertical; }
      `}</style>
    </div>
  );
}
