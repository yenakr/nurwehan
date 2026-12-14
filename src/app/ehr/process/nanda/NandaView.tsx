'use client';
import { useState } from 'react';
import { NANDA2 } from '../nanda2';
import { NANDA3 } from '../nanda3';

export default function NandaView() {
  const [q, setQ] = useState('');
  const [no, setNo] = useState(0);
  const [ed, setEd] = useState<'new' | 'old'>('new');
  const t = q.trim().toLowerCase();
  const src: { no: number; d: string; c: string; i: [string, string, string?, string?][] }[] = ed === 'new' ? NANDA3.map(g => ({ no: g.no, d: g.d, c: '', i: g.i })) : NANDA2.map(g => ({ no: g.no, d: g.d, c: g.c.join(', '), i: g.i }));
  const doms = src.filter(g => !no || g.no === no).map(g => ({ ...g, i: g.i.filter(([k, e, c]) => !t || k.toLowerCase().includes(t) || e.toLowerCase().includes(t) || (c || '').includes(t)) })).filter(g => g.i.length);
  return (
    <>
      <div className="nv-ed">
        <button type="button" className={ed === 'new' ? 'on' : ''} onClick={() => setEd('new')}>2024–2026</button>
        <button type="button" className={ed === 'old' ? 'on' : ''} onClick={() => setEd('old')}>2007</button>
      </div>
      <input className="nv-q" value={q} placeholder="진단명 검색 (국문, 영문)" onChange={e => setQ(e.target.value)} />
      <div className="nv-tabs">
        <button type="button" className={no === 0 ? 'on' : ''} onClick={() => setNo(0)}>전체</button>
        {src.map(g => <button key={g.no} type="button" className={no === g.no ? 'on' : ''} onClick={() => setNo(g.no)}>{g.no}. {g.d}</button>)}
      </div>
      {doms.map(g => (
        <section key={g.no} className="nv-d">
          <h2>{g.no}. {g.d}</h2>
          {g.c && <p className="nv-c">{g.c}</p>}
          <ul>{g.i.map(([k, e, c, cl], n) => <li key={k + e}>{cl && cl !== g.i[n - 1]?.[3] && <em>{cl}</em>}<b>{k}</b><span>{e}{c ? `  ${c}` : ''}</span></li>)}</ul>
        </section>
      ))}
      {doms.length === 0 && <p className="nv-c">검색 결과 없음</p>}
      <style>{`
        .nv-ed { display: inline-flex; padding: 4px; border-radius: 12px; background: #f2f4f6; margin-bottom: 12px; } .nv-ed button { border: 0; background: none; padding: 8px 16px; border-radius: 9px; font: inherit; font-size: 13.5px; font-weight: 600; color: #6b7684; cursor: pointer; } .nv-ed button.on { background: #fff; color: #191f28; }
        .nv-d li em { font-style: normal; font-size: 12px; font-weight: 700; color: var(--primary); margin-bottom: 4px; }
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
