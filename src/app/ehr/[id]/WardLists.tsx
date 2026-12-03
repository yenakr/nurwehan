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
  const [wt, setWt] = useState<'lab' | 'adm' | 'tf' | 'rep'>('lab');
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
  const day = (data.info.vbase || '').slice(0, 10);
  let body: React.ReactNode = null;
  if (!pts) body = <div className="wl-n" style={{ padding: 20 }}>불러오는 중</div>;
  else if (kind === 'round') {
    const dn = (d0?: string) => { const m = (d0 || '').match(/\d{4}-\d{2}-\d{2}/); if (!m) return ''; const base = new Date(`${(data.info.vbase || '').slice(0, 10) || m[0]}T00:00:00`); return String(Math.round((base.getTime() - new Date(`${m[0]}T00:00:00`).getTime()) / 86400000) + 1); };
    // 소방 등급: 직접 입력값(fire)이 없으면 이동 방법으로 추정 (A 스스로 대피, B 부분 도움, C 전적 도움)
    const fire = (d: ChartData) => (/^[ABC]$/.test(d.info.fire || '') ? d.info.fire : /침대|카트|stretcher|누운/i.test(d.info.method || '') ? 'C' : /휠체어|부축|보조/.test(d.info.method || '') ? 'B' : d.info.method ? 'A' : '');
    const rn = (d: ChartData) => (d.info.iso && !/^(없음|해당 없음)$/.test(d.info.iso) ? d.info.iso : '');
    body = (
      <div className="wl-rn">
        <table>
          <thead><tr><th>선택</th><th>No.</th><th>병실</th><th>환자번호</th><th>환자명</th><th>낙상</th><th>욕창</th><th>소방</th><th>진료과</th><th>주치의</th><th>입원일</th><th>HD</th><th>수술일</th><th>POD</th><th>상병명</th><th>수술명</th><th>감염</th></tr></thead>
          <tbody>
            {pts.map((p, n) => { const sg = p.d.surgery[0]; const pod = sg ? Number(dn(sg.date)) - 1 : null; return (
              <tr key={p.r.id}><td><input type="checkbox" aria-label="선택" /></td><td>{n + 1}</td><td>{bedOf(p)}</td><td>{p.d.info.ptNo}</td><td>{p.r.name}</td>
                <td>{score((p.d.forms?.morse || [])[0]) ?? p.d.info.fall ?? ''}</td><td>{score((p.d.forms?.braden || [])[0]) ?? p.d.info.bedsore ?? ''}</td>
                <td>{fire(p.d)}</td><td>{p.d.info.dept}</td><td>{p.d.info.doctor}</td><td>{(p.d.info.admit || '').slice(5)}</td><td>{dn(p.d.info.admit)}</td>
                <td>{sg ? (sg.date || '').slice(5) : ''}</td><td>{pod !== null && pod >= 0 ? pod : ''}</td>
                <td className="l">{p.d.info.dx}</td><td className="l">{sg?.name || ''}</td><td>{rn(p.d)}</td></tr>
            ); })}
            {pts.length === 0 && none(17)}
          </tbody>
        </table>
      </div>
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
        <div className="wl-t">{([['lab', '검사/수술'], ['adm', '입/퇴원,전입/전출'], ['tf', '수혈'], ['rep', '근무보고']] as const).map(([k, l]) => <button key={k} type="button" className={wt === k ? 'on' : ''} onClick={() => setWt(k)}>{l}</button>)}</div>
        {wt === 'lab' && (
          <table>
            <thead><tr><th>병실-병상</th><th>환자번호</th><th>환자명</th><th>검사종류명</th><th>검사명</th><th>예약시간</th><th>예약장소</th><th>메모</th><th>전동</th><th>이송</th><th>완료</th><th>진행상황</th><th>처방결과</th></tr></thead>
            <tbody>
              {labs.map(({ p, l }, k) => <tr key={k}><td>{bedOf(p)}</td><td>{p.d.info.ptNo}</td><td>{p.r.name}</td><td>{l.sample || ''}</td><td className="l">{l.name}</td><td>{(l.time || '').slice(-5)}</td><td /><td /><td /><td /><td>{l.value ? 'Y' : ''}</td><td>{l.value ? '판독/결과' : '검사실시'}</td><td>{l.value ? '결과' : ''}</td></tr>)}
              {labs.length === 0 && none(13)}
            </tbody>
          </table>
        )}
        {wt === 'adm' && (
          <>
            <div className="wl-h">입원: {adm.length}, 전입: 0 / 퇴원: {dc.length}, 전출: 0</div>
            <table>
              <thead><tr><th>진료과</th><th>병실</th><th>환자번호</th><th>환자명</th><th>성별</th><th>나이</th><th>경로</th><th>수속예정시간</th><th>수속시간</th><th>입실시간</th><th>진단명</th><th>입원목적</th><th>주치의</th><th>지정의</th><th>메모</th><th>구분</th></tr></thead>
              <tbody>
                {adm.map(p => { const as = (p.r.ageSex || '').split('/'); return <tr key={p.r.id}><td>{p.d.info.dept}</td><td>{bedOf(p)}</td><td>{p.d.info.ptNo}</td><td>{p.r.name}</td><td>{(as[1] || '').trim()}</td><td>{(as[0] || '').trim()}</td><td>{p.d.info.route || ''}</td><td /><td /><td /><td className="l">{p.d.info.dx}</td><td>{p.d.info.purpose || ''}</td><td>{p.d.info.attending || ''}</td><td>{p.d.info.doctor}</td><td /><td>입원</td></tr>; })}
                {adm.length === 0 && none(16)}
              </tbody>
            </table>
            <div className="wl-h" style={{ marginTop: 14 }}>퇴원/전출환자 {dc.length}명</div>
            <table>
              <thead><tr><th>병실-병상</th><th>환자명</th><th>환자번호</th><th>단계</th><th>퇴원심사</th><th>메모</th><th>퇴원약(예정)</th><th>퇴원약</th><th>퇴실종료시</th><th>외래예약</th><th>재입원예약</th></tr></thead>
              <tbody>
                {dc.map(p => <tr key={p.r.id}><td>{bedOf(p)}</td><td>{p.r.name}</td><td>{p.d.info.ptNo}</td><td>퇴원예정</td><td /><td /><td>{p.d.dcmed.length ? 'Y' : ''}</td><td>{p.d.dcmed.some(m => m.st === '확인') ? 'Y' : ''}</td><td /><td>{p.d.appts.length ? 'Y' : ''}</td><td /></tr>)}
                {dc.length === 0 && none(11)}
              </tbody>
            </table>
          </>
        )}
        {wt === 'rep' && (
          <table>
            <thead><tr><th>구분</th><th>병상수</th><th>환자수</th><th>입원</th><th>퇴원</th><th>당일입퇴원</th><th>수술</th><th>전입</th><th>전출</th></tr></thead>
            <tbody>
              {['Day', 'Eve', 'Night'].map(g => <tr key={g}><td>{g}</td><td>{roster.filter(r => r.ward === ward).length}</td><td>{pts.length}</td><td>{g === 'Day' ? adm.length : 0}</td><td>{g === 'Day' ? dc.length : 0}</td><td>0</td><td>{g === 'Day' ? pts.filter(p => p.d.surgery.some(x => (x.date || '') === day)).length : 0}</td><td>0</td><td>0</td></tr>)}
            </tbody>
          </table>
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
  const side = (
    <div className="wl-side">
      <div className="wl-t"><button type="button" className={st === 'a' ? 'on' : ''} onClick={() => setSt('a')}>전실</button><button type="button" className={st === 'b' ? 'on' : ''} onClick={() => setSt('b')}>전과/전동</button></div>
      <table><thead><tr><th>환자번호</th><th>환자명</th><th>현재병실</th><th>예정병실</th><th>신청일</th><th>종료일</th></tr></thead><tbody>{none(6)}</tbody></table>
      <div className="wl-h" style={{ marginTop: 12, display: 'flex', alignItems: 'center' }}>공지사항<span style={{ flex: 1 }} /><button type="button" disabled className="wl-g">등록</button></div>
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
          <button type="button" disabled className="wl-g">병동 SET 관리 &rsaquo;</button><button type="button" disabled className="wl-g">병동특성영역 &rsaquo;</button>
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
        .wl-rn { overflow-x: auto; } .wl-main { display: flex; gap: 12px; align-items: flex-start; } .wl-l { flex: 1; min-width: 0; overflow-x: auto; } .wl-side { width: 300px; flex: none; }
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
