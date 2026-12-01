'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ChartData } from '../types';
import { SAMPLES } from '../samples';
import { BEERS, beersOf, type Beers } from '../beers';

// 병원 약품 리스트: [코드, 약품명, 함량/단위, 성분명, 대분류, 소분류, 판매사, 입원, 외래]
type Fm = [string, string, string, string, string, string, string, string, string];
const clean = (n: string) => n.replace(/\s*\d[\d.,]*\s*(mg|g|mcg|ug|ml|mL|iu|IU|unit|%).*$/i, '').trim();

export default function DrugInfo({ data, initial }: { data: ChartData; initial: string }) {
  const [q, setQ] = useState(initial);
  const [sel, setSel] = useState(initial);
  const [fm, setFm] = useState<Fm[]>([]);
  useEffect(() => { let on = true; import('../drugs.json').then(m => { if (on) setFm((m.default || m) as unknown as Fm[]); }).catch(() => { /* 약품 리스트 없음 */ }); return () => { on = false; }; }, []);
  const age = Number(/\/(\d+)/.exec(data.info.ageSex || '')?.[1] || 0);
  const isMed = (r: { name?: string; dose?: string; route?: string; kind?: string }) => !!r.name && !/^check/i.test(r.name) && r.kind !== 'sec' && r.kind !== 'memo' && !!(r.dose || r.route);
  const names = useMemo(() => {
    const s = new Set<string>();
    data.orders.filter(isMed).forEach(r => s.add(r.name || ''));
    SAMPLES.forEach(sp => (sp.data.orders || []).filter(isMed).forEach(r => s.add(r.name || '')));
    BEERS.forEach(b => b.drugs.forEach(d => s.add(d)));
    return [...s].filter(Boolean).sort((a, b) => a.localeCompare(b));
  }, [data.orders]);
  const hits = (() => {
    const k = q.trim().toLowerCase();
    if (!k) return [];
    const a = names.filter(n => n.toLowerCase().includes(k));
    const seen = new Set(a.map(n => n.toLowerCase()));
    const b: string[] = [];
    for (const d of fm) {
      if ((d[1].toLowerCase().includes(k) || d[3].toLowerCase().includes(k) || d[0].toLowerCase() === k) && !seen.has(d[1].toLowerCase())) { seen.add(d[1].toLowerCase()); b.push(d[1]); if (b.length >= 40) break; }
    }
    return [...a, ...b].slice(0, 60);
  })();
  const head = clean(sel).toLowerCase();
  const fmRows = sel && head ? fm.filter(d => d[1].toLowerCase() === sel.toLowerCase() || d[1].toLowerCase().startsWith(head) || d[3].toLowerCase().startsWith(head)).slice(0, 12) : [];
  const bm: Beers[] = sel ? beersOf(`${sel} ${fmRows.slice(0, 3).map(d => d[3]).join(' ')}`) : [];
  const mine = sel ? data.orders.filter(r => isMed(r) && (r.name || '').toLowerCase().includes(clean(sel).toLowerCase()) && clean(sel)) : [];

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
        .di-fh { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; } .di-fh h4 { margin: 0; } .di-fh small { color: var(--sub-text); font-weight: 600; margin-left: 4px; }
        .di-fw { overflow-x: auto; border: 1px solid var(--border); border-radius: 6px; }
        .di-r table.di-fm th { width: auto; background: #f1f4f8; border: 0; border-bottom: 1px solid var(--border); font-size: 12px; color: var(--sub-text); white-space: nowrap; position: sticky; top: 0; }
        .di-r table.di-fm td { border: 0; border-bottom: 1px solid #eef1f5; padding: 7px 8px; vertical-align: top; font-size: 12.5px; line-height: 1.45; }
        .di-r table.di-fm tbody tr:last-child td { border-bottom: 0; }
        .di-r table.di-fm tbody tr:hover td { background: #f6f9fc; }
        .di-fm td.n b { display: block; font-size: 13px; } .di-fm td.n code { font-size: 11px; color: var(--sub-text); }
        .di-fm td.s { white-space: nowrap; }
        .di-fm td small { display: block; color: var(--sub-text); font-size: 11.5px; }
        .di-fm td i { display: inline-block; font-style: normal; font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 999px; background: #e8f0f9; color: var(--primary); margin: 0 4px 2px 0; } .di-fm td i.x { background: #f1f1f1; color: #777; }
        .di-ext { align-self: flex-start; font-size: 12.5px; font-weight: 700; padding: 4px 12px; border: 1px solid var(--primary); border-radius: 4px; color: var(--primary); text-decoration: none; }
        .di-ext:hover { background: #eaf0f7; }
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
            <h3>{sel}{bm.length > 0 && <span className={`di-tag ${age >= 65 ? 'hot' : ''}`}>노인부적절 약물{age >= 65 ? `, 환자 ${age}세` : ''}</span>}</h3>
            {mine.length > 0 && (
              <div>
                <h4>{[data.info.name, data.info.ptNo].filter(Boolean).join(' ')} 처방목록</h4>
                <table><tbody>{mine.map((r, k) => <tr key={k}><th>{r.name}</th><td>{[r.dose && `${r.dose}${r.unit || ''}`, r.route, r.cnt && `1일 ${r.cnt.replace(/회$/, "")}회`, r.pri].filter(Boolean).join(', ')}</td></tr>)}</tbody></table>
              </div>
            )}
            {bm.map(b => (
              <div key={b.name}>
                <h4>노인부적절 약물 (Beers), {b.cls}</h4>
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
            {fmRows.length > 0 && (
              <div>
                <div className="di-fh">
                  <h4>원내 약품정보</h4>
                  <a className="di-ext" target="_blank" rel="noopener noreferrer" href={`https://www.health.kr/searchDrug/search_total_result.asp?search_word=${encodeURIComponent(fmRows[0][1].replace(/\[.*?\]/g, '').replace(/\s+/g, ' ').trim())}&search_flag=all`}>약학정보원 ↗</a>
                </div>
                <div className="di-fw">
                  <table className="di-fm">
                    <thead><tr><th>약품코드</th><th>약품명</th><th>규격</th><th>성분</th><th>분류</th><th>제조사</th><th>구분</th></tr></thead>
                    <tbody>
                      {fmRows.map(d => (
                        <tr key={d[0]}>
                          <td className="s">{d[0]}</td>
                          <td className="n"><b>{d[1]}</b></td>
                          <td className="s">{d[2]}</td>
                          <td>{d[3]}</td>
                          <td><span>{d[4]}</span>{d[5] && <small>{d[5]}</small>}</td>
                          <td className="s">{d[6]}</td>
                          <td className="s">{d[8] === '원외전용' || d[8] === '원외' ? <i className="x">원외전용</i> : <>{(d[7] === '원내' || /원내/.test(d[8])) && <i>입원</i>}{/외/.test(d[8]) && <i>외래</i>}{!d[7] && !d[8] && '-'}</>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {mine.length === 0 && bm.length === 0 && fmRows.length === 0 && <p style={{ margin: 0, color: 'var(--sub-text)' }}>등록된 정보가 없어요</p>}
          </>
        )}
      </div>
    </div>
  );
}
