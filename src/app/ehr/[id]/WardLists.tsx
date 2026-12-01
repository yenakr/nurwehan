'use client';

import { useEffect, useState } from 'react';
import type { ChartData, Row } from '../types';

type R = { id: string; ward: string | null; bed: string | null; name: string | null; ageSex: string | null };
type Pt = { r: R; d: ChartData };

const score = (r?: Row) => (r ? Object.keys(r).filter(k => /^q\d+$/.test(k)).reduce((a, k) => a + Number(r[k] || 0), 0) : null);
const bedOf = (p: Pt) => p.r.bed || p.d.info.bed || '';

// 병동 전체 환자의 차트를 읽어 목록으로 보여 주는 화면들(Rounding Note, 환자분류, 욕창, 처치종류별)
export type WardKind = 'round' | 'cls' | 'ulcer' | 'proc' | 'work';
export default function WardLists({ kind, roster, ward, caseId, data, onClose }: { kind: WardKind; onClose?: () => void; roster: R[]; ward: string; caseId: string; data: ChartData }) {
  const [pts, setPts] = useState<Pt[] | null>(null);
  const [st, setSt] = useState<'a' | 'b'>('a');
  const [wt, setWt] = useState<'lab' | 'adm' | 'tf'>('lab');
  useEffect(() => {
    let off = false;
    (async () => {
      const mine = roster.filter(r => r.ward && r.ward === ward).slice(0, 30);
      const got: Pt[] = [];
      for (const r of mine) {
        if (r.id === caseId) { got.push({ r, d: data }); continue; }
        try {
          const res = await fetch(`/api/ehr/${r.id}/pda`, { cache: 'no-store' });
          if (res.ok) { const j = (await res.json()) as { data: ChartData }; got.push({ r, d: j.data }); }
        } catch { /* 건너뜀 */ }
      }
      if (!off) setPts(got.sort((a, b) => bedOf(a).localeCompare(bedOf(b))));
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ward, caseId]);
  const none = (n: number) => <tr><td colSpan={n} className="wl-n">No data to display</td></tr>;
  const vit = (d: ChartData) => [...d.vitals].filter(r => r.time).sort((a, b) => (a.time || '').localeCompare(b.time || '')).slice(-1)[0];
  const memo = (d: ChartData) => (d.memos.find(m => m.type === '간호메모')?.text || '').replace(/\*\*|==/g, '').split('\n')[0];
  let body: React.ReactNode = null;
  if (!pts) body = <div className="wl-n" style={{ padding: 20 }}>불러오는 중</div>;
  else if (kind === 'round') {
    body = (
      <table>
        <thead><tr><th>병상</th><th>환자명</th><th>진단명</th><th>V/S</th><th>간호진단</th><th>간호메모</th></tr></thead>
        <tbody>
          {pts.map(p => { const v = vit(p.d); return (
            <tr key={p.r.id}><td>{bedOf(p)}</td><td>{p.r.name} {p.r.ageSex}</td><td className="l">{p.d.info.dx}</td>
              <td>{v ? `${v.bp || '-'}, ${v.hr || '-'}, ${v.bt || '-'}, ${v.spo2 || '-'}%` : ''}</td>
              <td className="l">{p.d.care.map(c => c.dx).join(', ')}</td><td className="l">{memo(p.d)}</td></tr>
          ); })}
          {pts.length === 0 && none(6)}
        </tbody>
      </table>
    );
  } else if (kind === 'cls') {
    body = (
      <table>
        <thead><tr><th>병상</th><th>환자명</th><th>낙상(Morse)</th><th>욕창(Braden)</th><th>격리</th><th>금식</th></tr></thead>
        <tbody>
          {pts.map(p => (
            <tr key={p.r.id}><td>{bedOf(p)}</td><td>{p.r.name} {p.r.ageSex}</td><td>{score((p.d.forms?.morse || [])[0]) ?? ''}</td><td>{score((p.d.forms?.braden || [])[0]) ?? ''}</td>
              <td>{p.d.info.isolation || (/격리/.test(p.d.info.dx || '') ? '격리' : '')}</td><td>{p.d.orders.some(o => /^NPO|금식/i.test(o.name || '') && o.pri !== 'D/C') ? 'NPO' : ''}</td></tr>
          ))}
          {pts.length === 0 && none(6)}
        </tbody>
      </table>
    );
  } else if (kind === 'ulcer') {
    const list = pts.map(p => ({ p, b: score((p.d.forms?.braden || [])[0]), w: p.d.wounds.filter(w => /욕창/.test(`${w.kind} ${w.site}`)) })).filter(x => (x.b !== null && x.b <= 18) || x.w.length);
    body = (
      <table>
        <thead><tr><th>병상</th><th>환자명</th><th>Braden</th><th>욕창 부위</th><th>상태</th></tr></thead>
        <tbody>
          {list.map(({ p, b, w }) => <tr key={p.r.id}><td>{bedOf(p)}</td><td>{p.r.name} {p.r.ageSex}</td><td>{b ?? ''}</td><td className="l">{w.map(x => x.site).join(', ')}</td><td className="l">{w.map(x => x.look || x.dress).filter(Boolean).join(', ')}</td></tr>)}
          {list.length === 0 && none(5)}
        </tbody>
      </table>
    );
  } else if (kind === 'work') {
    const labs = pts.flatMap(p => p.d.labs.filter(l => l.name).map(l => ({ p, l })));
    const dc = pts.filter(p => p.d.dcnote.length > 0 || p.d.info.dcPlan);
    const adm = pts.filter(p => (p.d.info.admit || '') === (data.info.vbase || '').slice(0, 10));
    const tf = pts.flatMap(p => p.d.transfusion.filter(t => t.step === '시작' || t.blood).map(t => ({ p, t })));
    body = (
      <>
        <div className="wl-t">{([['lab', '검사/수술'], ['adm', '입/퇴원,전입/전출'], ['tf', '수혈']] as const).map(([k, l]) => <button key={k} type="button" className={wt === k ? 'on' : ''} onClick={() => setWt(k)}>{l}</button>)}</div>
        {wt === 'lab' && (
          <table>
            <thead><tr><th>병실-병상</th><th>환자번호</th><th>환자명</th><th>검사명</th><th>검체</th><th>진행상황</th></tr></thead>
            <tbody>
              {labs.map(({ p, l }, k) => <tr key={k}><td>{bedOf(p)}</td><td>{p.d.info.ptNo}</td><td>{p.r.name}</td><td className="l">{l.name}</td><td>{l.sample}</td><td>{l.value ? '판독/결과' : '검사실시'}</td></tr>)}
              {labs.length === 0 && none(6)}
            </tbody>
          </table>
        )}
        {wt === 'adm' && (
          <>
            <div className="wl-h">입원/전입환자 {adm.length}명</div>
            <table>
              <thead><tr><th>병실-병상</th><th>환자번호</th><th>환자명</th><th>성별/나이</th><th>진단명</th><th>지정의</th></tr></thead>
              <tbody>
                {adm.map(p => <tr key={p.r.id}><td>{bedOf(p)}</td><td>{p.d.info.ptNo}</td><td>{p.r.name}</td><td>{p.r.ageSex}</td><td className="l">{p.d.info.dx}</td><td>{p.d.info.doctor}</td></tr>)}
                {adm.length === 0 && none(6)}
              </tbody>
            </table>
            <div className="wl-h" style={{ marginTop: 14 }}>퇴원/전출환자 {dc.length}명</div>
            <table>
              <thead><tr><th>병실-병상</th><th>환자명</th><th>환자번호</th><th>단계</th><th>퇴원약</th><th>외래예약</th></tr></thead>
              <tbody>
                {dc.map(p => <tr key={p.r.id}><td>{bedOf(p)}</td><td>{p.r.name}</td><td>{p.d.info.ptNo}</td><td>퇴원예정</td><td>{p.d.dcmed.length ? 'Y' : ''}</td><td>{p.d.appts.length ? 'Y' : ''}</td></tr>)}
                {dc.length === 0 && none(6)}
              </tbody>
            </table>
          </>
        )}
        {wt === 'tf' && (
          <table>
            <thead><tr><th>병실-병상</th><th>환자명</th><th>혈액</th><th>혈액번호</th><th>단계</th><th>일시</th></tr></thead>
            <tbody>
              {tf.map(({ p, t }, k) => <tr key={k}><td>{bedOf(p)}</td><td>{p.r.name}</td><td className="l">{t.blood}</td><td>{t.bno}</td><td>{t.step}</td><td>{t.time}</td></tr>)}
              {tf.length === 0 && none(6)}
            </tbody>
          </table>
        )}
      </>
    );
  } else {
    const rows = pts.flatMap(p => [
      ...p.d.lines.filter(l => l.st !== '제거').map(l => ({ k: l.kind, p, s: `${l.site}${l.ins ? ` (삽입 ${l.ins})` : ''}` })),
      ...p.d.wounds.map(w => ({ k: w.kind || '드레싱', p, s: w.site })),
    ]).sort((a, b) => a.k.localeCompare(b.k));
    body = (
      <table>
        <thead><tr><th>처치종류</th><th>병상</th><th>환자명</th><th>부위</th></tr></thead>
        <tbody>
          {rows.map((x, k) => <tr key={k}><td className="l">{x.k}</td><td>{bedOf(x.p)}</td><td>{x.p.r.name}</td><td className="l">{x.s}</td></tr>)}
          {rows.length === 0 && none(4)}
        </tbody>
      </table>
    );
  }
  const wk = kind === 'work';
  const day = (data.info.vbase || '').slice(0, 10);
  const side = (
    <div className="wl-side">
      <div className="wl-t"><button type="button" className={st === 'a' ? 'on' : ''} onClick={() => setSt('a')}>전실</button><button type="button" className={st === 'b' ? 'on' : ''} onClick={() => setSt('b')}>전과/전동</button></div>
      <table><thead><tr><th>병실-병상</th><th>환자명</th><th>{st === 'a' ? '전실병상' : '전과/전동'}</th></tr></thead><tbody>{none(3)}</tbody></table>
      <div className="wl-h" style={{ marginTop: 12 }}>공지사항</div>
      <table><thead><tr><th>번호</th><th>구분</th><th>중요도</th><th>제목</th><th>등록자</th></tr></thead><tbody>{none(5)}</tbody></table>
    </div>
  );
  return (
    <div className="wl">
      {wk ? (
        <div className="wl-bar">
          <b>조회일자</b><input value={day} readOnly aria-label="조회일자" />
          <select disabled aria-label="구분"><option>병동</option></select>
          <select disabled aria-label="병동"><option>{ward}</option></select>
          <b>Team</b><select disabled aria-label="Team"><option>전체</option></select>
          <b>근무보고</b><span>D 유</span><span>E 무</span><span>N 무</span>
          <button type="button" disabled className="wl-g">조회</button>
        </div>
      ) : <div className="wl-h">{ward}</div>}
      {wk ? <div className="wl-main"><div className="wl-l">{body}</div>{side}</div> : body}
      {wk && (
        <div className="wl-foot">
          <button type="button" disabled className="wl-g">병동 SET 관리</button><button type="button" disabled className="wl-g">병동특성영역</button>
          <span style={{ flex: 1 }} />
          <button type="button" disabled className="wl-g">출력(엑셀)</button><button type="button" disabled className="wl-g">저장</button>
          <button type="button" onClick={onClose}>종료</button>
        </div>
      )}
      <style>{`
        .wl-t { display: flex; gap: 2px; margin-bottom: 8px; border-bottom: 1px solid var(--border); } .wl-t button { border: 1px solid var(--border); border-bottom: 0; background: #f3f6fa; padding: 5px 14px; font: inherit; font-weight: 600; cursor: pointer; border-radius: 4px 4px 0 0; } .wl-t button.on { background: #fff; color: var(--primary); }
        .wl-bar, .wl-foot { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 6px 0; } .wl-bar { margin-bottom: 8px; border-bottom: 1px solid var(--border); }
        .wl-bar input, .wl-bar select { padding: 2px 6px; border: 1px solid var(--border); border-radius: 3px; font: inherit; background: #fff; }
        .wl-bar input { width: 100px; } .wl-bar span { padding: 2px 6px; border: 1px solid var(--border); border-radius: 3px; background: #f6f8fb; }
        .wl-main { display: flex; gap: 12px; align-items: flex-start; } .wl-l { flex: 1; min-width: 0; overflow-x: auto; } .wl-side { width: 300px; flex: none; }
        .wl-foot { position: sticky; bottom: 0; z-index: 3; background: #fff; z-index: 3; border-top: 1px solid var(--border); margin-top: 10px; padding-top: 8px; }
        .wl-bar button, .wl-foot button { border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 3px 12px; font: inherit; cursor: pointer; }
        .wl button.wl-g:disabled { background: #eceff3; color: #94a3b8; cursor: default; }
        .wl { padding: 10px 12px; font-size: 12.5px; } .wl-h { font-weight: 700; margin-bottom: 8px; }
        .wl table { width: 100%; border-collapse: collapse; min-width: 0 !important; }
        .wl th { background: #eaf0f7; padding: 5px 8px; border: 1px solid var(--border); white-space: nowrap; }
        .wl td { padding: 5px 8px; border: 1px solid var(--border); text-align: center; } .wl td.l { text-align: left; } .wl .wl-n { color: var(--sub-text); text-align: center; padding: 14px; }
      `}</style>
    </div>
  );
}
