'use client';

import { useEffect, useMemo, useState } from 'react';
import { vnow } from '../vclock';
import type { ChartData, Row } from '../types';

type R = { id: string; ward: string | null; bed: string | null; name: string | null; ageSex: string | null };
type Pt = { r: R; d: ChartData };
const p2 = (n: number) => String(n).padStart(2, '0');
const ymd = (t: Date) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
const score = (r?: Row) => (r ? Object.keys(r).filter(k => /^q\d+$/.test(k)).reduce((a, k) => a + Number(r[k] || 0), 0) : null);

// ASSESSMENT TOOL: 병동 환자의 욕창(Braden), 낙상(Morse) 점수를 날짜별로 한눈에 본다
export function AsmtTool({ roster, ward, caseId, data, onClose }: { roster: R[]; ward: string; caseId: string; data: ChartData; onClose: () => void }) {
  const end0 = (data.info.vbase || ymd(vnow())).slice(0, 10);
  const back = (s: string, n: number) => { const t = new Date(`${s}T00:00:00`); t.setDate(t.getDate() - n); return ymd(t); };
  const [from, setFrom] = useState(() => back(end0, 7));
  const [to, setTo] = useState(end0);
  const [kind, setKind] = useState<'braden' | 'morse'>('braden');
  const [pts, setPts] = useState<Pt[] | null>(null);
  useEffect(() => {
    let off = false;
    (async () => {
      const got: Pt[] = [];
      for (const r of roster.filter(x => x.ward && x.ward === ward).slice(0, 40)) {
        if (r.id === caseId) { got.push({ r, d: data }); continue; }
        try {
          const res = await fetch(`/api/ehr/${r.id}/pda`, { cache: 'no-store' });
          if (res.ok) got.push({ r, d: ((await res.json()) as { data: ChartData }).data });
        } catch { /* 건너뜀 */ }
      }
      if (!off) setPts(got.sort((a, b) => (a.r.bed || '').localeCompare(b.r.bed || '', 'ko', { numeric: true })));
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ward, caseId]);
  const days = useMemo(() => { const out: string[] = []; for (let d = from; d <= to && out.length < 14; d = back(d, -1)) out.push(d); return out; }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps
  const year = from.slice(0, 4);
  const cell = (p: Pt, day: string) => {
    const recs = (p.d.forms?.[kind] || []).filter(r => `${year}-${(r.time || '').slice(0, 5)}` === day).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    const s = score(recs[recs.length - 1]);
    return s;
  };
  const rows = (pts || []).map(p => {
    const vals = days.map(d => cell(p, d));
    return { p, vals, first: vals.findIndex(v => v !== null) };
  }).filter(x => x.vals.some(v => v !== null));
  const risk = (s: number) => (kind === 'braden' ? s <= 18 : s >= 45);
  const xls = () => {
    const csv = [['병실병상', '환자번호', '환자명', ...days], ...rows.map(x => [x.p.r.bed || '', x.p.d.info.ptNo || '', x.p.r.name || '', ...x.vals.map(v => (v === null ? '' : String(v)))])].map(l => l.map(v => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `assessment_${kind}_${from}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className="as">
      <style>{`
        .as { display: flex; flex-direction: column; height: 100%; min-height: 0; font-size: 12.5px; }
        .as-q { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; padding: 10px 12px; }
        .as-q label { display: inline-flex; gap: 5px; align-items: center; font-weight: 700; }
        .as-q input[type=date], .as-q select { padding: 3px 6px; font-size: 12.5px; border: 1px solid var(--border); border-radius: 3px; }
        .as-btn { border: 1px solid var(--border); background: #fff; border-radius: 3px; padding: 4px 14px; font: inherit; font-weight: 700; cursor: pointer; } .as-btn.p { background: var(--primary); border-color: var(--primary); color: #fff; }
        .as-t { flex: 1; min-height: 0; overflow: auto; border-top: 1px solid var(--border); }
        .as-t table { min-width: 0 !important; border-collapse: collapse; }
        .as-t th { position: sticky; top: 0; background: #f1f4f9; border: 1px solid var(--border); padding: 3px 6px; white-space: nowrap; font-weight: 400; z-index: 1; }
        .as-t td { border: 1px solid #e3e8ef; padding: 2px 8px; text-align: center; white-space: nowrap; min-width: 62px; }
        .as-t td.y { background: #fffbd6; } .as-t b.r { color: #c62828; }
        .as-b { display: flex; justify-content: flex-end; gap: 8px; padding: 8px 12px; border-top: 1px solid var(--border); }
      `}</style>
      <div className="as-q">
        <label>조회기간 <input type="date" value={from} onChange={e => setFrom(e.target.value)} /> ~ <input type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
        <label><span style={{ color: '#c62828' }}>*</span>병동 <select value={ward} disabled><option>{ward}</option></select></label>
        <label>팀 <select><option>*</option></select></label>
        <label>구분
          <label style={{ fontWeight: 400 }}><input type="radio" name="as-k" checked={kind === 'braden'} onChange={() => setKind('braden')} />욕창</label>
          <label style={{ fontWeight: 400 }}><input type="radio" name="as-k" checked={kind === 'morse'} onChange={() => setKind('morse')} />낙상</label>
        </label>
        <button type="button" className="as-btn p" style={{ marginLeft: 'auto' }} onClick={() => setPts(p => (p ? [...p] : p))}>조회 (F2)</button>
      </div>
      <div className="as-t">
        {!pts ? <p style={{ padding: 16 }}>불러오는 중</p> : (
          <table>
            <thead><tr><th>병실병상</th><th>환자번호</th><th>환자명</th>{days.map(d => <th key={d}>{d}</th>)}</tr></thead>
            <tbody>
              {rows.map(x => (
                <tr key={x.p.r.id}>
                  <td>{x.p.r.bed}</td><td>{x.p.d.info.ptNo}</td><td>{x.p.r.name}</td>
                  {x.vals.map((v, k) => <td key={k} className={v !== null && k === x.first ? 'y' : ''}>{v === null ? '' : risk(v) ? <b className="r">{v}</b> : v}</td>)}
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={3 + days.length} style={{ padding: 16, color: 'var(--sub-text)' }}>No data to display</td></tr>}
            </tbody>
          </table>
        )}
      </div>
      <div className="as-b"><button type="button" className="as-btn" onClick={xls} disabled={rows.length === 0}>엑셀</button><button type="button" className="as-btn" onClick={onClose}>종료 (Esc)</button></div>
    </div>
  );
}

// 사용자 EMR 접근권한 확인: 간호사는 조회, 작성만 가능
export function EmrAccess({ userName, ward, onClose }: { userName: string; ward: string; onClose: () => void }) {
  const no = 2260000 + ([...userName].reduce((a, c) => a + c.charCodeAt(0), 0) % 1000);
  return (
    <div style={{ padding: '14px 16px', fontSize: 13 }}>
      <p style={{ margin: '0 0 14px', fontWeight: 700 }}>사용자 : {userName} / {no} &nbsp;&nbsp; 부서 : {ward}</p>
      <table style={{ width: '100%', maxWidth: 420, borderCollapse: 'collapse', textAlign: 'center', border: '2px solid #2b3a9e' }}>
        <thead><tr>{['조회', '작성', '삭제', '출력'].map(h => <th key={h} style={{ padding: 8, border: '1px solid var(--border)' }}>{h}</th>)}</tr></thead>
        <tbody><tr>{['O', 'O', 'X', 'X'].map((v, k) => <td key={k} style={{ padding: 8, border: '1px solid var(--border)', color: '#1a3fd0', fontWeight: 700 }}>{v}</td>)}</tr></tbody>
      </table>
      <div style={{ marginTop: 18, borderTop: '1px solid var(--border)', paddingTop: 10, textAlign: 'right' }}>
        <button type="button" onClick={onClose} style={{ border: '1px solid #2b3a9e', background: '#fff', borderRadius: 3, padding: '3px 12px', cursor: 'pointer' }}>종료 (Esc)</button>
      </div>
    </div>
  );
}

// Line & Tube 일괄 조회: 현재 유지 중인 라인, 튜브, 배액관을 한 표로 본다
const LT: [RegExp, string][] = [[/iv|정맥|catheter|port|picc/i, '말초정맥관'], [/foley|뇨|urin/i, '배뇨관'], [/trach|기관|airway/i, '인공기도관'], [/a-line|동맥|arterial/i, '동맥관'], [/l-tube|nasogastric|위관|peg|g-tube/i, '위관'], [/drain|배액|jp|hemovac/i, '배액관']];
export function LineTubeView({ data, onClose }: { data: ChartData; onClose?: () => void }) {
  const [tick, setTick] = useState(0);
  void tick;
  const rows = data.lines.filter(l => l.st !== '제거').map(l => {
    const kind = l.kind || '';
    const g = LT.find(([re]) => re.test(kind))?.[1] || kind;
    const m = /^(.*?)\s+(\d+\s*(?:G|Fr|FR))$/.exec(l.site || '');
    return { g, item: kind.replace(/ catheter$/i, g === '말초정맥관' ? '' : ' catheter') || g, pos: m ? m[1] : l.site || '', at: l.ins || '' };
  });
  return (
    <div style={{ fontSize: 12.5, padding: '10px 12px', display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <b style={{ color: 'var(--primary)' }}>Line &amp; Tube 일괄 조회</b>
        <span style={{ display: 'inline-flex', gap: 6 }}>
          <button type="button" onClick={() => setTick(t => t + 1)} style={{ border: '1px solid var(--border)', background: '#fff', borderRadius: 3, padding: '3px 14px', cursor: 'pointer' }}>조회</button>
          {onClose && <button type="button" onClick={onClose} style={{ border: '1px solid var(--border)', background: '#fff', borderRadius: 3, padding: '3px 14px', cursor: 'pointer' }}>종료</button>}
        </span>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', border: '1px solid var(--border)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 0 }}>
          <thead><tr>{['정규활동명', '정규활동항목명', '위치', '삽입일자'].map(h => <th key={h} style={{ background: '#f1f4f9', border: '1px solid var(--border)', padding: '4px 6px', fontWeight: 400, position: 'sticky', top: 0 }}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, k) => <tr key={k}><td style={{ border: '1px solid #e3e8ef', padding: '3px 6px' }}>{r.g}</td><td style={{ border: '1px solid #e3e8ef', padding: '3px 6px' }}>{r.item}</td><td style={{ border: '1px solid #e3e8ef', padding: '3px 6px', textAlign: 'center' }}>{r.pos}</td><td style={{ border: '1px solid #e3e8ef', padding: '3px 6px' }}>{r.at}</td></tr>)}
            {rows.length === 0 && <tr><td colSpan={4} style={{ padding: 16, textAlign: 'center', color: 'var(--sub-text)' }}>No data to display</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// 마약관리: 마약, 향정 처방의 수령 확인, 투약량과 잔량 기록, 반납, 인계 서명
import { narcOf } from '../narc';
export function NarcMgmt({ data, setData, userName, onClose }: { data: ChartData; setData: React.Dispatch<React.SetStateAction<ChartData>>; userName: string; onClose: () => void }) {
  const [msg, setMsg] = useState('');
  const [kind, setKind] = useState<Record<string, string>>({});
  const stamp = () => { const t = vnow(); return `${ymd(t)} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };
  const rows = data.orders.filter(o => o.name && o.kind !== 'sec' && o.kind !== 'memo' && o.pri !== 'D/C' && narcOf(o.name)).map(o => ({ o, k: narcOf(o.name) }));
  const rec = (n: string) => data.memos.find(m => m.type === 'narcmg' && m.item === n);
  const put = (n: string, f: Record<string, string>) => setData(d => {
    const cur = d.memos.find(m => m.type === 'narcmg' && m.item === n);
    const next: Row = { ...(cur || { type: 'narcmg', item: n }), ...f };
    return { ...d, memos: [...d.memos.filter(m => m !== cur), next] };
  });
  const last = [...data.memos].reverse().find(m => m.type === 'narchand');
  const days = (s?: string) => (s ? Math.floor((vnow().getTime() - new Date(`${s.slice(0, 10)}T00:00:00`).getTime()) / 864e5) : 0);
  const doReturn = (n: string) => {
    const r = rec(n);
    if (!r?.recv) { setMsg('수령 확인 후 반납할 수 있습니다'); return; }
    if (days(r.recv) >= 5) { setMsg('수령 후 5일이 지난 약품은 반납할 수 없습니다'); return; }
    const t = kind[n] || '잔량 반납';
    if (t === '잔량 반납' && !(Number(r.rem) > 0)) { setMsg('잔량을 입력하세요'); return; }
    put(n, { ret: `${t} ${stamp()} ${userName}` });
    setMsg('반납 처리했습니다. 반납리스트에 간호사 서명 후 전달하세요');
  };
  return (
    <div className="rw">
      <div className="rw-q"><b>마약관리</b><span style={{ marginLeft: 'auto' }}>{data.info.name} {data.info.ptNo}</span></div>
      <div className="sc"><table>
        <thead><tr><th>구분</th><th>처방명</th><th>용량</th><th>수령</th><th>투약량</th><th>잔량</th><th>반납</th></tr></thead>
        <tbody>
          {rows.map(({ o, k }, i) => {
            const r = rec(o.name || '');
            const n = o.name || '';
            return (
              <tr key={i}>
                <td className="c">{k}</td><td>{o.name}</td><td className="c">{o.dose}{o.unit}</td>
                <td className="c">{r?.recv ? `${r.recv.slice(5)} ${r.by}` : <button type="button" onClick={() => put(n, { recv: stamp(), by: userName })}>수령</button>}</td>
                <td className="c"><input style={{ width: 60 }} inputMode="decimal" value={r?.use || ''} disabled={!r?.recv} onChange={e => put(n, { use: e.target.value.replace(/[^0-9.]/g, '') })} aria-label="투약량" /></td>
                <td className="c"><input style={{ width: 60 }} inputMode="decimal" value={r?.rem || ''} disabled={!r?.recv} onChange={e => put(n, { rem: e.target.value.replace(/[^0-9.]/g, '') })} aria-label="잔량" /></td>
                <td className="c">{r?.ret ? r.ret : (
                  <span style={{ display: 'inline-flex', gap: 4 }}>
                    <select value={kind[n] || '잔량 반납'} onChange={e => setKind(x => ({ ...x, [n]: e.target.value }))} aria-label="반납 구분"><option>잔량 반납</option><option>전량 반납</option><option>폐기 반납</option></select>
                    <button type="button" onClick={() => doReturn(n)}>반납</button>
                  </span>
                )}</td>
              </tr>
            );
          })}
          {rows.length === 0 && <tr><td colSpan={7} className="none">No data to display</td></tr>}
        </tbody>
      </table></div>
      <div className="bar">
        {msg && <span style={{ marginRight: 'auto', color: '#b45309', fontWeight: 700 }}>{msg}</span>}
        {!msg && last && <span style={{ marginRight: 'auto', color: 'var(--sub-text)' }}>마지막 인계 {last.time} {last.author}</span>}
        <button type="button" onClick={() => { setData(d => ({ ...d, memos: [...d.memos, { type: 'narchand', time: stamp(), author: userName } as Row] })); setMsg('인계 확인했습니다'); }}>인계 확인</button>
        <button type="button" onClick={onClose}>종료</button>
      </div>
      <style>{`.rw{display:flex;flex-direction:column;height:100%;min-height:0;font-size:12.5px}.rw-q{display:flex;padding:10px 12px;border-bottom:1px solid var(--border)}.rw .sc{flex:1;min-height:0;overflow:auto}.rw table{width:100%;border-collapse:collapse;min-width:0!important}.rw th{background:#eaf0f7;border:1px solid var(--border);padding:4px 6px;position:sticky;top:0}.rw td{border:1px solid #e3e8ef;padding:3px 6px}.rw td.c{text-align:center}.rw td.none{padding:16px;text-align:center;color:var(--sub-text)}.rw .bar{display:flex;justify-content:flex-end;gap:8px;padding:8px 12px;border-top:1px solid var(--border)}.rw .bar button,.rw td button{border:1px solid var(--border);background:#fff;border-radius:3px;padding:3px 12px;font:inherit;cursor:pointer}`}</style>
    </div>
  );
}
