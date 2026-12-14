'use client';
import { useState } from 'react';
import { NANDA3 } from '../nanda3';

export default function NandaView() {
  const [q, setQ] = useState('');
  const [no, setNo] = useState(0);
  const t = q.trim().toLowerCase();
  const doms = NANDA3.filter(g => !no || g.no === no).map(g => ({ ...g, i: g.i.filter(([k, e, c]) => !t || k.toLowerCase().includes(t) || e.toLowerCase().includes(t) || c.includes(t)) })).filter(g => g.i.length);
  return (
    <>
      <input className="nv-q" value={q} placeholder="진단명 또는 코드 검색" onChange={e => setQ(e.target.value)} />
      <div className="nv-tabs">
        <button type="button" className={no === 0 ? 'on' : ''} onClick={() => setNo(0)}>전체</button>
        {NANDA3.map(g => <button key={g.no} type="button" className={no === g.no ? 'on' : ''} onClick={() => setNo(g.no)}>{g.no}. {g.d}</button>)}
      </div>
      {doms.map(g => (
        <section key={g.no} className="nv-d">
          <h2>{g.no}. {g.d}<span>{g.e}</span></h2>
          {g.i.map(([k, e, c, cl], n) => (
            <div key={c}>
              {cl !== g.i[n - 1]?.[3] && <h3>{cl}</h3>}
              <div className="nv-r"><div><b>{k}</b><span>{e}</span></div><code>{c}</code></div>
            </div>
          ))}
        </section>
      ))}
      {doms.length === 0 && <p className="nv-none">검색 결과가 없어요</p>}
      <style>{`
        .nv-q { width: 100%; box-sizing: border-box; padding: 14px 16px; border: 0; border-radius: 14px; background: #f2f4f6; font: inherit; font-size: 15px; margin-bottom: 14px; }
        .nv-tabs { display: flex; gap: 6px; margin: 0 -20px 18px; padding: 0 20px; overflow-x: auto; scrollbar-width: none; }
        .nv-tabs::-webkit-scrollbar { display: none; }
        .nv-tabs button { flex: none; border: 0; border-radius: 999px; padding: 8px 14px; background: #f2f4f6; color: #4e5968; font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer; white-space: nowrap; }
        .nv-tabs button.on { background: var(--primary); color: #fff; }
        .nv-d { margin-bottom: 14px; padding: 22px 24px 10px; border-radius: 20px; background: #fff; }
        .nv-d h2 { margin: 0 0 8px; font-size: 19px; font-weight: 800; color: #191f28; }
        .nv-d h2 span { display: block; margin-top: 2px; font-size: 13px; font-weight: 500; color: #8b95a1; }
        .nv-d h3 { margin: 18px 0 2px; font-size: 12.5px; font-weight: 700; color: var(--primary); }
        .nv-r { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 13px 0; border-bottom: 1px solid #f2f4f6; }
        .nv-r > div { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
        .nv-r b { font-size: 15.5px; font-weight: 600; color: #191f28; line-height: 1.4; }
        .nv-r span { font-size: 13px; color: #8b95a1; line-height: 1.4; }
        .nv-r code { flex: none; min-width: 56px; text-align: center; padding: 5px 10px; border-radius: 8px; background: #f2f4f6; color: #4e5968; font: 600 13px ui-monospace, monospace; }
        .nv-none { color: #8b95a1; text-align: center; padding: 40px 0; }
        @media (max-width: 560px) { .nv-d { padding: 18px 18px 6px; } }
      `}</style>
    </>
  );
}
