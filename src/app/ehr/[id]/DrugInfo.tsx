'use client';

import { useMemo, useState } from 'react';
import type { ChartData } from '../types';
import { SAMPLES } from '../samples';
import { BEERS, beersOf, type Beers } from '../beers';

const clean = (n: string) => n.replace(/\s*\d[\d.,]*\s*(mg|g|mcg|ug|ml|mL|iu|IU|unit|%).*$/i, '').trim();

export default function DrugInfo({ data, initial }: { data: ChartData; initial: string }) {
  const [q, setQ] = useState(initial);
  const [sel, setSel] = useState(initial);
  const age = Number(/\/(\d+)/.exec(data.info.ageSex || '')?.[1] || 0);
  const isMed = (r: { name?: string; dose?: string; route?: string; kind?: string }) => !!r.name && r.kind !== 'sec' && r.kind !== 'memo' && !!(r.dose || r.route);
  const names = useMemo(() => {
    const s = new Set<string>();
    data.orders.filter(isMed).forEach(r => s.add(r.name || ''));
    SAMPLES.forEach(sp => (sp.data.orders || []).filter(isMed).forEach(r => s.add(r.name || '')));
    BEERS.forEach(b => b.drugs.forEach(d => s.add(d)));
    return [...s].filter(Boolean).sort((a, b) => a.localeCompare(b));
  }, [data.orders]);
  const hits = q.trim() ? names.filter(n => n.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 30) : [];
  const mine = sel ? data.orders.filter(r => isMed(r) && (r.name || '').toLowerCase().includes(clean(sel).toLowerCase()) && clean(sel)) : [];
  const bm: Beers[] = sel ? beersOf(sel) : [];
  // 약학정보원 상세 주소는 제품코드(drug_cd) 기반이라 이름으로 바로 만들 수 없어, 약학정보원 상세 페이지 중 첫 결과로 바로 이동한다
  const url = `https://www.google.com/search?btnI=1&q=${encodeURIComponent(`site:health.kr/searchDrug/result_drug.asp ${(clean(sel) || sel).replace(/[()]/g, ' ')}`)}`;

  return (
    <div className="di">
      <style>{`
        .di { display: grid; grid-template-columns: 300px 1fr; gap: 12px; align-items: start; font-size: 13px; }
        .di-l { border: 1px solid var(--border); border-radius: 6px; background: #fff; display: flex; flex-direction: column; max-height: 72vh; }
        .di-l form { display: flex; gap: 4px; padding: 8px; border-bottom: 1px solid var(--border); } .di-l input { flex: 1; min-width: 0; }
        .di-l ul { list-style: none; margin: 0; padding: 0; overflow: auto; }
        .di-l li button { width: 100%; text-align: left; border: 0; border-bottom: 1px solid #eef1f5; background: none; padding: 7px 10px; font: inherit; cursor: pointer; }
        .di-l li button:hover, .di-l li button.on { background: #eaf0f7; }
        .di-r { border: 1px solid var(--border); border-radius: 6px; background: #fff; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; min-height: 160px; }
        .di-r h3 { margin: 0; font-size: 16px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .di-r h4 { margin: 0 0 4px; font-size: 13px; color: var(--primary); }
        .di-tag { font-size: 11.5px; padding: 2px 8px; border-radius: 4px; background: #fef3c7; color: #92400e; font-weight: 700; } .di-tag.hot { background: #fee2e2; color: #b91c1c; }
        .di-r table { width: 100%; border-collapse: collapse; } .di-r th { width: 80px; text-align: left; background: #eaf0f7; padding: 6px 8px; border: 1px solid var(--border); vertical-align: top; } .di-r td { padding: 6px 8px; border: 1px solid var(--border); }
        .di-r ul { margin: 0; padding-left: 18px; }
        .di-link { margin-left: auto; font-size: 12.5px; }
        @media (max-width: 760px) { .di { grid-template-columns: 1fr; } }
      `}</style>
      <div className="di-l">
        <form onSubmit={e => { e.preventDefault(); setSel(hits[0] || q.trim()); }}>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="약품명 / 성분명" aria-label="약품명" />
          <button type="submit">조회</button>
        </form>
        <ul>
          {hits.map(n => <li key={n}><button type="button" className={n === sel ? 'on' : ''} onClick={() => setSel(n)}>{n}</button></li>)}
          {q.trim() && hits.length === 0 && <li style={{ padding: 10, color: 'var(--sub-text)' }}>No data to display</li>}
        </ul>
      </div>
      <div className="di-r">
        {!sel && <p style={{ margin: 0, color: 'var(--sub-text)' }}>No data to display</p>}
        {sel && (
          <>
            <h3>{sel}{bm.length > 0 && <span className={`di-tag ${age >= 65 ? 'hot' : ''}`}>노인부적절 약물{age >= 65 ? ` · 환자 ${age}세` : ''}</span>}<a className="di-link" href={url} target="_blank" rel="noopener noreferrer">약학정보원에서 열기</a></h3>
            {mine.length > 0 && (
              <div>
                <h4>이 환자의 처방</h4>
                <table><tbody>{mine.map((r, k) => <tr key={k}><th>{r.name}</th><td>{[r.dose && `${r.dose}${r.unit || ''}`, r.route, r.cnt && `1일 ${r.cnt}회`, r.pri].filter(Boolean).join(' · ')}</td></tr>)}</tbody></table>
              </div>
            )}
            {bm.map(b => (
              <div key={b.name}>
                <h4>노인부적절 약물 (Beers) · {b.cls}</h4>
                <table>
                  <tbody>
                    <tr><th>약물</th><td><b>{b.name}</b>{b.use ? ` — ${b.use}` : ''}<br />{b.drugs.join(', ')}</td></tr>
                    <tr><th>근거</th><td><ul>{b.why.map((w, k) => <li key={k}>{w}</li>)}</ul></td></tr>
                    <tr><th>권고</th><td><ul>{b.rec.map((w, k) => <li key={k}>{w}</li>)}</ul></td></tr>
                    {b.alt.length > 0 && <tr><th>대체약물</th><td><ul>{b.alt.map((w, k) => <li key={k}>{w}</li>)}</ul></td></tr>}
                  </tbody>
                </table>
              </div>
            ))}
            {mine.length === 0 && bm.length === 0 && <p style={{ margin: 0, color: 'var(--sub-text)' }}>등록된 정보가 없어요</p>}
          </>
        )}
      </div>
    </div>
  );
}
