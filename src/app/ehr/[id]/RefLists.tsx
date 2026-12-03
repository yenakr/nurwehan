'use client';

import { useMemo, useState } from 'react';
import type { ChartData } from '../types';
import { PRN_LIST } from '../prnlist';
import { vnow } from '../vclock';

const p2 = (n: number) => String(n).padStart(2, '0');
const ymd = (t: Date) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;

type R = { id: string; ward: string | null; bed: string | null; name: string | null; ageSex: string | null };
export type RefKind = 'prn' | 'imgrsv';

export default function RefLists({ kind, data, roster, ward, caseId, onClose }: { kind: RefKind; data: ChartData; roster: R[]; ward: string; caseId: string; onClose?: () => void }) {
  return kind === 'prn' ? <PrnList onClose={onClose} /> : <ImgRsv data={data} roster={roster} ward={ward} caseId={caseId} onClose={onClose} />;
}

function PrnList({ onClose }: { onClose?: () => void }) {
  const today = ymd(vnow());
  const [ok, setOk] = useState(true);
  const [sel, setSel] = useState(0);
  const rows = useMemo(() => PRN_LIST.filter(r => !ok || r[2] <= today), [ok, today]);
  const cur = rows[sel] || rows[0];
  const csv = () => {
    const body = ['순번,처방코드,처방명,시작일자,종료일자,1일 최대,최소 간격,조건', ...rows.map((r, k) => [k + 1, r[0], `"${r[1]}"`, r[2], '2999-12-31', r[3], r[4], `"${r[5]}"`].join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + body], { type: 'text/csv;charset=utf-8' }));
    a.download = 'PRN_가능_처방_목록.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="rl">
      <div className="rl-top"><label className="rl-ck"><input type="checkbox" checked={ok} onChange={e => { setOk(e.target.checked); setSel(0); }} />처방가능</label><button type="button" className="rl-b" onClick={() => setSel(0)}>조회 (F2)</button></div>
      <div className="rl-sc">
        <table className="rl-t">
          <thead><tr><th>순번</th><th>처방코드</th><th>처 방 명</th><th>시작일자</th><th>종료일자</th><th>1일 최대</th><th>최소 간격</th><th>조건</th></tr></thead>
          <tbody>
            {rows.map((r, k) => (
              <tr key={r[0]} className={cur && cur[0] === r[0] ? 'on' : ''} onClick={() => setSel(k)}>
                <td>{k + 1}</td><td>{r[0]}</td><td className="l">{r[1]}</td><td>{r[2]}</td><td>2999-12-31</td><td>{r[3]}</td><td>{r[4]}</td><td className="l">{r[5]}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="rl-no">No data to display</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="rl-dt">
        <h4>PRN처방상세</h4>
        <div className="rl-r"><label>처방코드</label><span className="rl-v" style={{ width: 150 }}>{cur?.[0] || ''}</span><label className="rl-m">처방명</label><span className="rl-v" style={{ flex: 1 }}>{cur?.[1] || ''}</span></div>
        <div className="rl-r"><label>적용기간</label><span className="rl-v" style={{ width: 150 }}>{cur?.[2] || ''}</span>~<span className="rl-v" style={{ width: 150 }}>{cur ? '2999-12-31' : ''}</span></div>
      </div>
      <div className="rl-ft"><button type="button" onClick={csv}>엑셀</button><button type="button" onClick={onClose}>종료 (Esc)</button></div>
      <style>{CSS}</style>
    </div>
  );
}

function ImgRsv({ data, ward, onClose }: { data: ChartData; roster: R[]; ward: string; caseId: string; onClose?: () => void }) {
  const today = ymd(vnow());
  const y = today.slice(0, 4);
  const week = (() => { const t = new Date(`${today}T00:00:00`); t.setDate(t.getDate() - 7); return ymd(t); })();
  const [d1, setD1] = useState(week);
  const [d2, setD2] = useState(today);
  // 현재 차트의 영상검사 중 아직 시행되지 않은 것은 예약일시를 함께 보여 준다
  const rows = useMemo(() => (data.imaging || []).map(r => {
    const m = (r.time || '').match(/(\d{2})-(\d{2})\s+(\d{2}:\d{2})/);
    const date = m ? `${y}-${m[1]}-${m[2]}` : '';
    const pend = !/판독|완료/.test(r.st || '');
    return { date, name: r.name || '', rsv: pend && m ? `${date} ${m[3]}` : '' };
  }).filter(r => r.date && r.date >= d1 && r.date <= d2).sort((a, b) => a.date.localeCompare(b.date)), [data.imaging, d1, d2, y]);
  const i = data.info;
  return (
    <div className="rl">
      <div className="rl-top rl-l">
        <label>처방일자</label><input type="date" value={d1} max={d2} onChange={e => e.target.value && setD1(e.target.value)} />~<input type="date" value={d2} min={d1} max={today} onChange={e => e.target.value && setD2(e.target.value)} />
        <label>병동</label><span className="rl-v" style={{ width: 120 }}>{ward}</span>
        <label>진료과</label><span className="rl-v" style={{ width: 90 }}>{i.dept || ''}</span>
        <span style={{ flex: 1 }} /><button type="button" className="rl-b">조회 (F2)</button>
      </div>
      <div className="rl-sc">
        <table className="rl-t">
          <thead><tr><th>순번</th><th>처방일자</th><th>환자번호</th><th>환자명</th><th>S/A</th><th>진료과</th><th>예약일시</th><th>처방명</th></tr></thead>
          <tbody>
            {rows.map((r, k) => <tr key={k}><td>{k + 1}</td><td>{r.date}</td><td>{i.ptNo}</td><td>{i.name}</td><td>{(i.ageSex || '').replace(/\s/g, '')}</td><td>{i.dept}</td><td>{r.rsv}</td><td className="l">{r.name}</td></tr>)}
            {rows.length === 0 && <tr><td colSpan={8} className="rl-no">No data to display</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="rl-ft"><button type="button" onClick={onClose}>종료 (Esc)</button></div>
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.rl { display: flex; flex-direction: column; height: 100%; min-height: 0; font-size: 12.5px; background: #fff; }
.rl-top { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 8px 12px; } .rl-top.rl-l { justify-content: flex-start; }
.rl-top label { font-weight: 700; } .rl-ck { display: inline-flex; align-items: center; gap: 4px; }
.rl input[type=date] { height: 28px; border: 1px solid var(--border); border-radius: 3px; padding: 0 6px; font: inherit; background: #fff; }
.rl button { height: 28px; padding: 0 14px; border: 1px solid #aeb8c6; background: #fff; border-radius: 3px; font: inherit; cursor: pointer; white-space: nowrap; }
.rl .rl-b { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
.rl-sc { flex: 1 1 0; min-height: 0; overflow: auto; border-top: 1px solid var(--border); }
.rl-t { width: 100%; border-collapse: collapse; }
.rl-t th, .rl-t td { border: 1px solid #d5dbe3; padding: 4px 8px; text-align: center; height: 24px; box-sizing: border-box; white-space: nowrap; }
.rl-t th { background: #f1f4f8; font-weight: 700; position: sticky; top: 0; z-index: 1; }
.rl-t td.l { text-align: left; } .rl-t tbody tr { cursor: default; } .rl-t tbody tr:nth-child(even) td { background: #fafbfc; } .rl-t tbody tr.on td { background: #dfe8f7; }
.rl-no { color: var(--sub-text); padding: 20px !important; }
.rl-dt { border-top: 1px solid var(--border); padding: 8px 12px 10px; } .rl-dt h4 { margin: 0 0 8px; color: var(--primary); font-size: 13px; }
.rl-r { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; } .rl-r label { width: 64px; font-weight: 700; flex: none; } .rl-r label.rl-m { width: auto; margin-left: 10px; }
.rl-v { display: inline-block; padding: 4px 8px; border: 1px solid var(--border); background: #f3f5f8; border-radius: 3px; min-height: 18px; box-sizing: content-box; }
.rl-ft { display: flex; justify-content: center; gap: 8px; padding: 8px; border-top: 1px solid var(--border); }
`;
