'use client';
import { useState } from 'react';
import { NANDA2 } from '../nanda2';

export default function NandaView() {
  const [q, setQ] = useState('');
  const [no, setNo] = useState(0);
  const t = q.trim().toLowerCase();
  const doms = NANDA2.filter(g => !no || g.no === no).map(g => ({ ...g, i: g.i.filter(([k, e]) => !t || k.toLowerCase().includes(t) || e.toLowerCase().includes(t)) })).filter(g => g.i.length);
  return (
    <>
      <input className="nv-q" value={q} placeholder="진단명 검색 (국문, 영문)" onChange={e => setQ(e.target.value)} />
      <div className="nv-tabs">
        <button type="button" className={no === 0 ? 'on' : ''} onClick={() => setNo(0)}>전체</button>
        {NANDA2.map(g => <button key={g.no} type="button" className={no === g.no ? 'on' : ''} onClick={() => setNo(g.no)}>{g.no}. {g.d}</button>)}
      </div>
      {doms.map(g => (
        <section key={g.no} className="nv-d">
          <h2>{g.no}. {g.d}</h2>
          <p className="nv-c">{g.c.join(', ')}</p>
          <ul>{g.i.map(([k, e]) => <li key={k + e}><b>{k}</b><span>{e}</span></li>)}</ul>
        </section>
      ))}
      {doms.length === 0 && <p className="nv-c">검색 결과 없음</p>}
      <style>{`
        .nv-q { width: 100%; box-sizing: border-box; padding: 14px 16px; border: 0; border-radius: 14px; background: #f2f4f6; font: inherit; font-size: 15px; margin-bottom: 14px; }
        .nv-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 18px; }
        .nv-tabs button { border: 0; border-radius: 999px; padding: 8px 14px; background: #f2f4f6; color: #4e5968; font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer; }
        .nv-tabs button.on { background: var(--primary); color: #fff; }
        .nv-d { margin-bottom: 14px; padding: 22px 24px; border-radius: 20px; background: #fff; border: 1px solid #e5e8eb; }
        .nv-d h2 { margin: 0 0 4px; font-size: 18px; font-weight: 800; }
        .nv-c { margin: 0 0 12px; color: #8b95a1; font-size: 13px; }
        .nv-d ul { list-style: none; margin: 0; padding: 0; }
        .nv-d li { display: flex; flex-direction: column; gap: 2px; padding: 11px 0; border-top: 1px solid #f2f4f6; }
        .nv-d li b { font-size: 15px; font-weight: 600; color: #191f28; }
        .nv-d li span { font-size: 13px; color: #8b95a1; }
      `}</style>
    </>
  );
}
