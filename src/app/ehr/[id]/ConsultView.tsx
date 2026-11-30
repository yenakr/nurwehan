'use client';

import { useMemo, useState } from 'react';
import { vnow } from '../vclock';
import type { ChartData, Row } from '../types';

// 협진: 진료의뢰 내역 + 의뢰내역 / 회신내역
const p2 = (n: number) => String(n).padStart(2, '0');
const ymd = (v?: string) => (v || '').slice(0, 10);
const certified = (r: Row) => r.st === '회신완료' || r.st === '최종회신';

export default function ConsultView({ data }: { data: ChartData }) {
  const i = data.info;
  const today = (() => { const t = vnow(); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`; })();
  const admit = ymd(i.admit) || today;
  const [from, setFrom] = useState(admit);
  const [to, setTo] = useState(today);
  const [cert, setCert] = useState<'all' | 'y' | 'n'>('all');
  const [q, setQ] = useState({ from: admit, to: today, cert: 'all' as 'all' | 'y' | 'n' });
  const [sel, setSel] = useState(0);
  const rows = useMemo(() => data.consult
    .filter(r => (!q.from || ymd(r.date) >= q.from) && (!q.to || ymd(r.date) <= q.to) && (q.cert === 'all' || (q.cert === 'y') === certified(r)))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '')), [data.consult, q]);
  const cur = rows[sel] || rows[0];

  return (
    <div className="cv">
      <style>{`
        .cv { display: flex; flex-direction: column; height: 100%; font-size: 13px; }
        .cv, .cv *, .cv *::before, .cv *::after { box-sizing: border-box; }
        .cv-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding: 10px 12px; border-bottom: 1px solid var(--border); background: #f3f6fa; }
        .cv-bar label { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; }
        .cv-bar input[type=date], .cv-bar select { font: inherit; font-size: 13px; height: 30px; padding: 0 8px; border: 1px solid var(--border); border-radius: 4px; background: #fff; font-weight: 400; }
        .cv-bar .rd { font-weight: 400; gap: 4px; } .cv-bar .rd input { margin: 0; }
        .cv-bar button { margin-left: auto; height: 30px; padding: 0 18px; border: 1px solid var(--primary); background: var(--primary); color: #fff; border-radius: 4px; font: inherit; font-weight: 700; cursor: pointer; }
        .cv-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); }
        .cv-l { min-width: 0; overflow: auto; border-right: 1px solid var(--border); }
        .cv h4 { margin: 0; padding: 9px 12px; font-size: 13px; color: var(--primary); }
        .cv table { width: 100%; min-width: 0 !important; border-collapse: collapse; }
        .cv th { background: #eaf0f7; padding: 5px 8px; border: 1px solid var(--border); font-weight: 600; white-space: nowrap; text-align: center; }
        .cv td { padding: 5px 8px; border: 1px solid var(--border); white-space: nowrap; text-align: center; }
        .cv tr.on td { background: #d9e6f7; }
        .cv tr.row { cursor: pointer; }
        .cv-r { min-width: 0; display: grid; grid-template-rows: minmax(0, 1fr) minmax(0, 1fr); }
        .cv-p { min-height: 0; display: flex; flex-direction: column; border-bottom: 1px solid var(--border); }
        .cv-p:last-child { border-bottom: 0; }
        .cv-ph { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding: 8px 12px; border-bottom: 1px solid var(--border); }
        .cv-ph b.t { color: var(--primary); }
        .cv-ph span { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; }
        .cv-ph i { font-style: normal; font-weight: 400; background: #fffbe8; border: 1px solid #eee3b8; min-width: 84px; padding: 2px 8px; height: 24px; display: inline-flex; align-items: center; }
        .cv-tx { flex: 1; min-height: 0; overflow: auto; padding: 12px; background: #eef0f2; }
        .cv-tx div { background: #fff; border: 1px solid #ccc; box-shadow: 2px 2px 3px rgba(0,0,0,.25); padding: 14px 18px; white-space: pre-wrap; line-height: 1.6; min-height: 100px; }
        .cv-none { text-align: center; color: var(--sub-text); padding: 24px; }
        @media (max-width: 900px) { .cv-body { grid-template-columns: 1fr; } .cv-l { border-right: 0; border-bottom: 1px solid var(--border); } }
      `}</style>
      <div className="cv-bar">
        <label>조회기간
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} />~<input type="date" value={to} onChange={e => setTo(e.target.value)} />
        </label>
        <label>입원기간
          <select value="a" onChange={() => {}} aria-label="입원기간"><option value="a">{admit} ~ {i.disDate ? ymd(i.disDate) : '재원중'}</option></select>
        </label>
        <label>인증구분
          {([['all', '전체'], ['y', '인증'], ['n', '미인증']] as const).map(([k, l]) => <label key={k} className="rd"><input type="radio" name="cvcert" checked={cert === k} onChange={() => setCert(k)} />{l}</label>)}
        </label>
        <button type="button" onClick={() => { setQ({ from, to, cert }); setSel(0); }}>조회</button>
      </div>
      <div className="cv-body">
        <div className="cv-l">
          <h4>진료의뢰 내역</h4>
          <table>
            <thead><tr><th>순번</th><th>협진종류</th><th>협진상태</th><th>의뢰일시</th><th>의뢰과</th><th>의뢰의</th><th>희망과</th><th>회신의</th><th>회신일시</th></tr></thead>
            <tbody>
              {rows.map((r, k) => (
                <tr key={k} className={`row ${cur === r ? 'on' : ''}`} onClick={() => setSel(k)}>
                  <td>{k + 1}</td><td>{r.kind || '진료협진'}</td><td>{r.st}</td><td>{[ymd(r.date), r.time].filter(Boolean).join(' ')}</td><td>{r.dept}</td><td>{r.doc}</td><td>{r.rdept}</td><td>{r.rdoc}</td><td>{r.perf}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={9} className="cv-none">No data to display</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="cv-r">
          <div className="cv-p">
            <div className="cv-ph"><b className="t">[의뢰내역]</b><span>의뢰일자<i>{ymd(cur?.date)}</i></span><span>의뢰과/의사<i>{cur?.dept}</i><i>{cur?.doc}</i></span></div>
            <div className="cv-tx"><div>{cur?.req || ''}</div></div>
          </div>
          <div className="cv-p">
            <div className="cv-ph"><b className="t">[회신내역]</b><span>회신일자<i>{ymd(cur?.perf || (cur?.reply ? cur?.date : ''))}</i></span><span>회신과/의사<i>{cur?.rdept}</i><i>{cur?.rdoc}</i></span></div>
            <div className="cv-tx"><div>{cur?.reply || ''}</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}
