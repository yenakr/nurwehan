'use client';

import { useMemo, useState, type ReactNode } from 'react';
import type { ChartData, Row } from '../types';
import { RW_CSS } from './RefWins';

const NONE = 'No data to display';
type Ev = { date: string; kind: string; dept: string; who: string; note: string };

// 환자 요약(Patient Summary): 환자 패널 등록번호 옆 ">" 로 연다. 기록된 차트에서 연도별 진료 흐름과 이력을 모아 보여 준다.
export function PatientSummary({ data }: { data: ChartData }) {
  const i = data.info;
  const [yr, setYr] = useState('');
  const evs = useMemo(() => {
    const out: Ev[] = [];
    if (i.admit) out.push({ date: i.admit, kind: i.ward === '응급실' ? '응급' : i.ward === '외래' ? '외래' : '입원', dept: i.dept || '', who: i.doctor || '', note: i.dx || '' });
    data.history.forEach(h => out.push({ date: h.date || '', kind: h.kind || '외래', dept: h.dept || '', who: '', note: [h.dx, h.code].filter(Boolean).join(' ') }));
    data.surgery.forEach(s => out.push({ date: s.date || '', kind: '수술', dept: s.dept || '', who: '', note: s.name || '' }));
    return out.filter(e => e.date).sort((a, b) => b.date.localeCompare(a.date));
  }, [data, i]);
  const years = [...new Set(evs.map(e => e.date.slice(0, 4)))];
  const cur = yr || years[0] || '';
  const alg = (data.forms?.allergy || []).filter(r => r.tab === 'drug' || r.drug);
  const meds = data.orders.filter(o => !o.kind && (o.cat === '투약' || o.route) && o.st !== '정지').slice(0, 30);
  const undone = data.orders.filter(o => !o.kind && !o.dose && !o.route && !/diet|식$|^check|^message/i.test((o.name || '').trim()) && /CBC|BNP|Chemistry|X-?ray|\bCT\b|MRI|Echo|EKG|ECG|angio|조영|내시경|Sono|culture|U\/A|ABGA|검사|PCR|Troponin|\bK,|Cr\b/i.test(o.name || '') && !/완료|D\/C|정지/.test(`${o.st || ''}${o.pri || ''}`));
  const T = (rows: Row[], cols: [string, (r: Row) => string][]) => rows.length === 0 ? <div className="none">{NONE}</div> : (
    <table><thead><tr>{cols.map(([h]) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, n) => <tr key={n}>{cols.map(([h, f]) => <td key={h}>{f(r)}</td>)}</tr>)}</tbody></table>
  );
  const P = (t: string, c: ReactNode) => <section className="ps-p"><h4>{t}</h4><div className="ps-b">{c}</div></section>;
  return (
    <div className="rw ps">
      <div className="ps-h"><b>{i.ptNo}</b><b>{i.name}</b><span>{i.ageSex}</span></div>
      <div className="ps-g">
        <section className="ps-l">
          <h4>환자 타임라인</h4>
          <div className="ps-ys">{years.map(y => <button key={y} type="button" className={y === cur ? 'on' : ''} onClick={() => setYr(y)}>{y}</button>)}</div>
          <div className="ps-b">
            {evs.filter(e => e.date.slice(0, 4) === cur).length === 0 ? <div className="none">{NONE}</div> : evs.filter(e => e.date.slice(0, 4) === cur).map((e, n) => (
              <div key={n} className="ps-e"><span className="d">{e.date.slice(5)}</span><b>{e.kind}</b><span>{[e.dept, e.who].filter(Boolean).join(' ')}</span><p>{e.note}</p></div>
            ))}
          </div>
        </section>
        <div className="ps-r">
          {P('수진이력', T(data.history, [['일자', r => r.date || ''], ['진료과', r => r.dept || ''], ['구분', r => r.kind || ''], ['상병', r => r.dx || '']]))}
          {P('수술이력', T(data.surgery, [['일자', r => r.date || ''], ['진료과', r => r.dept || ''], ['수술명', r => r.name || ''], ['마취', r => r.anes || '']]))}
          {P('협진의뢰목록', T(data.consult, [['일자', r => r.date || ''], ['의뢰과', r => r.dept || ''], ['회신과', r => r.rdept || ''], ['상태', r => r.st || '']]))}
          {P('약/알레르기정보', <>
            {i.allergy && !/^(없음|무)$/.test(i.allergy.trim()) ? <p className="ps-a">{i.allergy}</p> : null}
            {alg.length ? T(alg, [['약물', r => r.drug || ''], ['일자', r => r.date || ''], ['반응', r => r.info || '']]) : !i.allergy ? <div className="none">{NONE}</div> : null}
          </>)}
          {P('미실시검사', T(undone, [['처방', r => r.name || ''], ['일자', r => r.date || r.time || '']]))}
          {P('복용중인 약', T(meds, [['약품', r => r.name || ''], ['용량', r => `${r.dose || ''}${r.unit || ''}`], ['용법', r => r.freq || r.usage || '']]))}
          {P('판단이력', <div className="none">{NONE}</div>)}
          {P('방사선치료이력', <div className="none">{NONE}</div>)}
        </div>
      </div>
      <style>{RW_CSS}{`
        .ps-h { display: flex; gap: 10px; align-items: baseline; padding: 2px 2px 6px; border-bottom: 1px solid var(--border); font-size: 14px; }
        .ps-g { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 8px; flex: 1; min-height: 0; }
        .ps-l, .ps-p { border: 1px solid var(--border); display: flex; flex-direction: column; min-height: 0; min-width: 0; }
        .ps h4 { margin: 0; padding: 4px 8px; font-size: 12.5px; background: #eaf0f7; border-bottom: 1px solid var(--border); }
        .ps-b { overflow: auto; flex: 1; min-height: 0; }
        .ps-r { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 8px; min-height: 0; overflow: hidden; }
        .ps { overflow: hidden; }
        .ps-ys { display: flex; gap: 4px; padding: 4px 6px; flex-wrap: wrap; }
        .ps-ys button { padding: 2px 8px !important; }
        .ps-ys button.on { background: var(--primary) !important; color: #fff; border-color: var(--primary) !important; }
        .ps-e { padding: 5px 8px; border-bottom: 1px solid #e3e8ef; display: grid; grid-template-columns: 44px auto 1fr; gap: 0 6px; }
        .ps-e .d { color: var(--sub-text); }
        .ps-e p { grid-column: 2 / -1; margin: 2px 0 0; overflow-wrap: anywhere; }
        .ps-a { margin: 4px 8px; font-weight: 700; color: #b91c1c; }
      `}</style>
    </div>
  );
}
