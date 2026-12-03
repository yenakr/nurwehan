'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SAMPLES, WARDS, bedLabel, roomNo } from './samples';
import { emptyChart, migrate, shiftChart, type Sample } from './types';
import { newPtNo } from './directory';
import AiMark from '@/components/AiMark';
import { printNameTag } from './print';

type Item = {
  id: string; ward: string | null; bed: string | null; sampleKey: string | null;
  ptNo: string | null; name: string | null; ageSex: string | null; dx: string | null; doctor: string | null; attending?: string | null; admit: string | null;
  dept: string | null; visitTime: string | null; vstatus: string | null; ktas: string | null; zone: string | null; cc: string | null; discharged: string | null;
  submitted?: string | null; reviewed?: string | null; badges?: string | null; title?: string | null;
};
type P = Partial<Omit<Item, 'id'>>;

const BASE = new Set(SAMPLES.map(x => x.key));
const origin = (p: P | null | undefined, e?: { saved?: Item }) => {
  const k = p?.sampleKey || '';
  if (k && BASE.has(k)) return '기본';
  if (k.startsWith('v:')) return '가상';
  if ((e?.saved?.title || p?.title || '').startsWith('AI ·')) return 'AI';
  return '직접';
};
const stay = (admit: string | null | undefined) => {
  if (!admit) return '';
  const d = new Date(admit);
  if (isNaN(d.getTime())) return '';
  const n = Math.floor((Date.now() - d.getTime()) / 86400000) + 1;
  return n > 0 ? `${n}일째` : '';
};
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const nowHM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const infoOf = (d: unknown) => shiftChart(migrate(d)).info;

type View = { kind: 'ward' | 'op' | 'er' | 'dc'; name: string; group: string | null };
const VIEWS: View[] = [
  ...WARDS.map(w => ({ kind: 'ward' as const, name: w.name, group: null })),
  { kind: 'op', name: '외래', group: null },
  { kind: 'er', name: '응급', group: null },
  { kind: 'dc', name: '퇴원', group: null },
];
// 상단 탭: 병동은 층별로 하나씩, 나머지는 단독
const TOP: { label: string; idx: number[] }[] = (() => {
  const out: { label: string; idx: number[] }[] = [];
  VIEWS.forEach((v, i) => {
    const w = v.kind === 'ward' ? WARDS.find(x => x.name === v.name) : undefined;
    const label = w ? `${w.floor}층` : v.name;
    const g = out.find(o => o.label === label);
    if (g) g.idx.push(i);
    else out.push({ label, idx: [i] });
  });
  return out;
})();

export default function EhrHome({ cases, initialView, ai, aiLeft, extra }: { cases: Item[]; initialView?: string; ai?: boolean; aiLeft?: number; extra?: Sample[] }) {
  const router = useRouter();
  const [vi, setVi] = useState(() => Math.max(0, VIEWS.findIndex(v => v.name === initialView)));
  const [openG, setOpenG] = useState<string | null>(null);
  const [start, setStart] = useState(!initialView); // 실행 직후에는 빈 화면: 환자번호 조회 또는 병동 목록
  const [qno, setQno] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [ctx, setCtx] = useState<{ x: number; y: number; saved?: Item; p: P } | null>(null);
  const view = VIEWS[vi];
  useEffect(() => { if (view.kind === 'ward') { try { localStorage.setItem('ehr.lastWard', view.name); } catch { /* 저장 불가 */ } } }, [view]);
  const wardName = view.kind === 'op' ? '외래' : view.kind === 'er' ? '응급실' : view.name;
  const active = cases.filter(c => !c.discharged);

  const open = async (key: string, existing: Item | undefined, make: () => { title: string; subject: string | null; data: unknown }) => {
    if (busy) return;
    if (existing) {
      router.push(`/ehr/${existing.id}`);
      return;
    }
    setBusy(key);
    setErr('');
    try {
      const res = await fetch('/api/ehr', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(make()) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.id) throw new Error();
      router.push(`/ehr/${j.id}`);
    } catch {
      setErr('열 수 없어요');
      setBusy(null);
    }
  };

  // 병동: 병상 단위 / 외래·응급: 샘플 + 직접 추가한 환자
  type Entry = { key: string; label: string; room?: { no: number; size: number; first: boolean }; p: P | null; saved?: Item; make: () => { title: string; subject: string | null; data: unknown } };
  let entries: Entry[] = [];
  if (view.kind === 'ward') {
    const w = WARDS.find(x => x.name === view.name)!;
    w.rooms.forEach((size, ri) => {
      for (let b = 1; b <= size; b++) {
        const bed = bedLabel(w, ri + 1, b);
        const sample = [...SAMPLES, ...(extra || [])].find(sp => sp.data.info.ward === w.name && sp.data.info.bed === bed);
        const savedAny = sample ? cases.find(c => c.sampleKey === sample.key) : undefined;
        const dcSample = !!savedAny?.discharged; // 퇴원한 샘플 환자의 병상은 비워둔다
        const saved = dcSample ? undefined : sample ? savedAny : active.find(c => c.ward === w.name && c.bed === bed);
        entries.push({
          key: `${w.name}:${bed}`,
          label: bed,
          room: { no: roomNo(w, ri + 1), size, first: b === 1 },
          saved,
          p: saved ?? (sample && !dcSample ? infoOf(sample.data) : null),
          make: () => sample && !dcSample
            ? { title: sample.title, subject: sample.subject, data: shiftChart(migrate(sample.data)) }
            : { title: '새 환자', subject: w.name, data: { ...emptyChart(), info: { ward: w.name, bed, ptNo: newPtNo(), admit: today() } } },
        });
      }
    });
    // 병상 구성에서 빠진 병상에 저장된 차트도 목록에서 사라지지 않게 남긴다
    const known = new Set(entries.map(e => e.label));
    active.filter(c => c.ward === w.name && c.bed && !known.has(c.bed)).forEach(c => {
      const rn = Number(String(c.bed).split('-')[0]) || 0;
      entries.push({ key: `x:${c.id}`, label: c.bed || '', room: { no: rn, size: 1, first: true }, saved: c, p: c, make: () => ({ title: '', subject: null, data: {} }) });
    });
  } else if (view.kind === 'dc') {
    cases.filter(c => c.discharged).sort((a, b) => (b.discharged || '').localeCompare(a.discharged || '')).forEach(c => entries.push({ key: c.id, label: '', saved: c, p: c, make: () => ({ title: '', subject: null, data: {} }) }));
  } else {
    const samples = [...SAMPLES, ...(extra || [])].filter(s => s.data.info.ward === wardName);
    const savedHere = active.filter(c => c.ward === wardName);
    const savedAll = cases.filter(c => c.ward === wardName);
    const used = new Set<string>();
    samples.forEach(s => {
      if (savedAll.some(c => c.sampleKey === s.key && c.discharged)) return; // 퇴원한 샘플은 목록에서 제외
      const saved = savedHere.find(c => c.sampleKey === s.key);
      if (saved) used.add(saved.id);
      entries.push({ key: s.key, label: '', saved, p: saved ?? infoOf(s.data), make: () => ({ title: s.title, subject: s.subject, data: shiftChart(migrate(s.data)) }) });
    });
    savedHere.filter(c => !used.has(c.id)).forEach(c => entries.push({ key: c.id, label: '', saved: c, p: c, make: () => ({ title: '', subject: null, data: {} }) }));
    entries.sort((a, b) => (a.p?.visitTime || '').localeCompare(b.p?.visitTime || ''));
  }

  const newPatient = () => open(`new:${wardName}`, undefined, () => ({
    title: '새 환자',
    subject: view.name,
    data: { ...emptyChart(), info: { ward: wardName, ptNo: newPtNo(), admit: today(), visitTime: nowHM(), vstatus: view.kind === 'er' ? '대기' : '접수', ...(view.kind === 'er' ? { ktas: '3', zone: '응급', dept: 'ER' } : {}) } },
  }));

  const aiPatient = async () => {
    if (busy || view.kind === 'dc') return;
    const free = view.kind === 'ward' ? entries.find(e => !e.p) : undefined;
    if (view.kind === 'ward' && !free) { setErr('빈 병상이 없어요'); return; }
    setBusy('ai');
    setErr('');
    try {
      const res = await fetch('/api/ehr/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: view.kind, ward: wardName, bed: free?.label }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.id) { setErr(res.status === 429 ? '오늘 횟수를 다 썼어요' : '만들지 못했어요'); setBusy(null); return; }
      router.push(`/ehr/${j.id}`);
    } catch {
      setErr('만들지 못했어요');
      setBusy(null);
    }
  };

  if (start) {
    const find = () => {
      const t = qno.trim();
      if (!t) { setErr('환자번호를 입력해 주세요'); return; }
      const saved = cases.find(c => !c.discharged && c.ptNo === t);
      if (saved) { router.push(`/ehr/${saved.id}`); return; }
      const sp = [...SAMPLES, ...(extra || [])].find(x => x.data.info.ptNo === t);
      if (sp) { const ex = cases.find(c => c.sampleKey === sp.key && !c.discharged); void open(sp.key, ex, () => ({ title: sp.title, subject: sp.subject, data: shiftChart(migrate(sp.data)) })); return; }
      setErr('해당 환자번호를 찾을 수 없어요');
    };
    let last = '';
    try { last = localStorage.getItem('ehr.lastPt') || ''; } catch { /* 무시 */ }
    const lastCase = cases.find(c => c.id === last && !c.discharged);
    return (
      <div className="ehrWard">
        <div className="shell" style={{ alignItems: 'center', justifyContent: 'center', display: 'flex', flexDirection: 'column', gap: 14, minHeight: 360 }}>
          <b style={{ fontSize: 18 }}>병동뷰</b>
          <form onSubmit={e => { e.preventDefault(); setErr(''); find(); }} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <input value={qno} onChange={e => { setQno(e.target.value); setErr(''); }} placeholder="환자번호" aria-label="환자번호" style={{ padding: '6px 10px', border: '1px solid var(--border)', borderRadius: 4, font: 'inherit', width: 160 }} />
            <button type="submit" disabled={!!busy} style={{ padding: '6px 14px', border: '1px solid var(--primary)', background: 'var(--primary)', color: '#fff', borderRadius: 4, font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>조회</button>
          </form>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" onClick={() => setStart(false)} style={{ padding: '6px 14px', border: '1px solid var(--border)', background: '#fff', borderRadius: 4, font: 'inherit', cursor: 'pointer' }}>병동 목록</button>
            {lastCase && <button type="button" onClick={() => router.push(`/ehr/${lastCase.id}`)} style={{ padding: '6px 14px', border: '1px solid var(--border)', background: '#fff', borderRadius: 4, font: 'inherit', cursor: 'pointer' }}>최근 환자 {lastCase.name}</button>}
          </div>
          {err && <p style={{ color: '#b91c1c', margin: 0 }}>{err}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="ehrWard">
      <div className="shell">
        <div className="top">
          <span className="logo">병동뷰</span>
          <nav role="tablist">
            {TOP.map(t => {
              const active = t.idx.includes(vi);
              const multi = t.idx.length > 1;
              const special = VIEWS[t.idx[0]].kind !== 'ward';
              return (
                <div key={t.label} className="mi">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`${active ? 'on' : ''} ${special ? 'sp' : ''}`}
                    onClick={() => {
                      if (multi) setOpenG(openG === t.label ? null : t.label);
                      else { setVi(t.idx[0]); setOpenG(null); }
                    }}
                  >
                    {t.label}{multi ? ' ▾' : ''}
                  </button>
                  {multi && openG === t.label && (
                    <div className="dd">
                      {t.idx.map(i => (
                        <button key={i} type="button" className={vi === i ? 'on' : ''} onClick={() => { setVi(i); setOpenG(null); }}>{VIEWS[i].name}</button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
          {ai && view.kind !== 'dc' && <button type="button" className="aipt" onClick={aiPatient} disabled={!!busy || !aiLeft} title={`AI 가상 환자 ${aiLeft ?? 0}회`} aria-label={`AI 가상 환자 ${aiLeft ?? 0}회`} style={{ marginLeft: 'auto', padding: '6px 10px' }}><AiMark size={20} /></button>}
        </div>
        <div className="tw">
          <table>
            <thead>
              {view.kind === 'ward' && <tr><th>병실</th><th>병상</th><th>환자번호</th><th>이름</th><th>나이/성별</th><th>진료과</th><th className="dx">진단명</th><th>지정의</th><th>주치의</th><th>입원일</th><th>재원</th></tr>}
              {view.kind === 'op' && <tr><th>예약시간</th><th>환자번호</th><th>이름</th><th>나이/성별</th><th>진료과</th><th>주치의</th><th className="dx">내원사유</th><th>상태</th></tr>}
              {view.kind === 'dc' && <tr><th>퇴원일</th><th>환자번호</th><th>이름</th><th>나이/성별</th><th>병동/병상</th><th>진료과</th><th className="dx">진단명</th><th>지정의</th><th>주치의</th></tr>}
              {view.kind === 'er' && <tr><th>도착</th><th>KTAS</th><th>이름</th><th>나이/성별</th><th className="dx">주호소</th><th>구역</th><th>담당의</th><th>상태</th></tr>}
            </thead>
            <tbody>
              {entries.map(e => {
                const p = e.p;
                const roomCell = e.room?.first ? (
                  <td className="room" rowSpan={e.room.size}>
                    <b>{e.room.no}</b>
                    <span>{e.room.size}인실</span>
                  </td>
                ) : null;
                if (!p) {
                  return (
                    <tr key={e.key} className="empty" onClick={() => open(e.key, undefined, e.make)}>
                      {roomCell}
                      <td className="bed">{e.label}</td>
                      <td colSpan={8} className="plus">{busy === e.key ? '…' : '+'}</td>
                    </tr>
                  );
                }
                const nm = busy === e.key ? '…' : <>{p.name}<span className="org">{origin(p, e)}</span>{e.saved?.submitted && <span className={`sbd ${e.saved.reviewed ? 'rv' : ''}`}>{e.saved.reviewed ? '확인' : '제출'}</span>}</>;
                return (
                  <tr key={e.key} onClick={() => open(e.key, e.saved, e.make)} onContextMenu={ev => { ev.preventDefault(); setCtx({ x: Math.min(ev.clientX, window.innerWidth - 190), y: Math.min(ev.clientY, window.innerHeight - 220), saved: e.saved, p }); }}>
                    {view.kind === 'ward' && (
                      <>
                        {roomCell}
                        <td className="bed">{e.label}</td><td>{p.ptNo}</td><td className="nm">{nm}{p.badges && p.badges.split(',').map(b => <i key={b} className={`bdg b_${b}`}>{b}</i>)}</td><td>{p.ageSex}</td><td>{p.dept}</td>
                        <td className="dx">{p.dx}</td><td>{p.doctor}</td><td>{p.attending}</td><td>{p.admit}</td><td>{stay(p.admit)}</td>
                      </>
                    )}
                    {view.kind === 'dc' && (
                      <>
                        <td className="bed">{p.discharged}</td><td>{p.ptNo}</td><td className="nm">{nm}{p.badges && p.badges.split(',').map(b => <i key={b} className={`bdg b_${b}`}>{b}</i>)}</td><td>{p.ageSex}</td>
                        <td>{p.ward} {p.bed}</td><td>{p.dept}</td><td className="dx">{p.dx}</td><td>{p.doctor}</td><td>{p.attending}</td>
                      </>
                    )}
                    {view.kind === 'op' && (
                      <>
                        <td className="bed">{p.visitTime}</td><td>{p.ptNo}</td><td className="nm">{nm}{p.badges && p.badges.split(',').map(b => <i key={b} className={`bdg b_${b}`}>{b}</i>)}</td><td>{p.ageSex}</td>
                        <td>{p.dept}</td><td>{p.doctor}</td><td className="dx">{p.cc}</td><td><span className="stt">{p.vstatus}</span></td>
                      </>
                    )}
                    {view.kind === 'er' && (
                      <>
                        <td className="bed">{p.visitTime}</td><td><span className={`kt k${p.ktas}`}>{p.ktas}</span></td><td className="nm">{nm}{p.badges && p.badges.split(',').map(b => <i key={b} className={`bdg b_${b}`}>{b}</i>)}</td><td>{p.ageSex}</td>
                        <td className="dx">{p.cc}</td><td>{p.zone}</td><td>{p.doctor}</td><td><span className="stt">{p.vstatus}</span></td>
                      </>
                    )}
                  </tr>
                );
              })}
              {view.kind !== 'ward' && view.kind !== 'dc' && (
                <tr className="empty" onClick={newPatient}>
                  <td colSpan={8} className="plus">{busy === `new:${wardName}` ? '…' : '+'}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {ctx && (
        <>
          <div className="ctxbg" onClick={() => setCtx(null)} onContextMenu={ev => { ev.preventDefault(); setCtx(null); }} />
          <div className="ctx" style={{ left: ctx.x, top: ctx.y }}>
            <b>{ctx.p.name}</b>
            {ctx.saved && <button type="button" onClick={() => router.push(`/ehr/${ctx.saved!.id}`)}>차트 열기</button>}
            <button type="button" onClick={() => { printNameTag(ctx.p as Record<string, string | null | undefined>); setCtx(null); }}>네임지 출력</button>
            {ctx.saved && (['투약', '주사', '수액'] as const).map(k => (
              <button key={k} type="button" onClick={() => router.push(`/ehr/${ctx.saved!.id}?print=${encodeURIComponent(k)}`)}>{k} 라벨 출력</button>
            ))}
          </div>
        </>
      )}
      {err && <p className="err">{err}</p>}

      <style jsx global>{`
        .ehrWard .shell { border: 1px solid #94a3b8; background: #fff; border-radius: 4px; overflow: hidden; font-size: 13px; color: #1f2937; }
        .ehrWard .top { display: flex; align-items: stretch; background: linear-gradient(#233a5c, #17283f); }
        .ehrWard .logo { flex: 0 0 auto; display: flex; align-items: center; padding: 0 18px; color: #e8c97a; font-weight: 800; letter-spacing: 1px; border-right: 1px solid rgba(255,255,255,0.15); }
        .ehrWard .top nav { display: flex; flex-wrap: wrap; }
        .ehrWard .mi { position: relative; }
        .ehrWard .top nav .mi > button { flex: 0 0 auto; border: 0; background: transparent; color: #e5ebf3; padding: 12px 16px; font-size: 13px; font-weight: 600; font-family: inherit; cursor: pointer; border-right: 1px solid rgba(255,255,255,0.08); }
        .ehrWard .dd { position: absolute; top: 100%; left: 0; z-index: 20; min-width: 130px; background: #fff; border: 1px solid #94a3b8; box-shadow: 0 6px 16px rgba(15,23,42,0.18); display: flex; flex-direction: column; }
        .ehrWard .dd button { border: 0; background: #fff; text-align: left; padding: 9px 14px; font-size: 13px; font-family: inherit; color: #1f2937; cursor: pointer; white-space: nowrap; }
        .ehrWard .dd button:hover { background: #eef6ff; }
        .ehrWard .dd button.on { color: #0e4a84; font-weight: 800; }
        .ehrWard .top nav .mi > button.sp { color: #f5d98b; }
        .ehrWard .top nav .mi > button.on { color: #38d6ff; box-shadow: inset 0 -3px 0 #38d6ff; }
        .ehrWard .tw { overflow-x: auto; min-height: calc(100vh - 220px); }
        .ehrWard table { width: 100%; border-collapse: collapse; }
        .ehrWard th { background: #e9edf1; border: 1px solid #cfd5dc; padding: 7px 8px; font-size: 12px; font-weight: 700; white-space: nowrap; }
        .ehrWard td { border: 1px solid #e1e5ea; padding: 8px; white-space: nowrap; }
        .ehrWard td.dx { white-space: normal; min-width: 200px; }
        .ehrWard tbody tr { cursor: pointer; }
        .ehrWard tbody tr:hover { background: #eef6ff; }
        .ehrWard td.room { text-align: center; vertical-align: middle; background: #eef1f5; width: 84px; border-right: 2px solid #cfd5dc; }
        .ehrWard td.room b { display: block; font-size: 15px; color: #1e293b; }
        .ehrWard td.room span { font-size: 11.5px; color: #64748b; }
        .ehrWard td.plus { color: #cbd5e1; font-size: 16px; padding: 6px 8px; }
        .ehrWard tr.empty:hover td.plus { color: #1d4e89; }
        .ehrWard td.bed { background: #f6f7f9; font-weight: 700; color: #334155; width: 70px; }
        .ehrWard .bdg { font-style: normal; font-size: 10.5px; font-weight: 700; margin-left: 4px; padding: 1px 5px; border-radius: 4px; color: #fff; background: #64748b; white-space: nowrap; }
        .ehrWard .b_낙상, .ehrWard .b_욕창 { background: #d97706; }
        .ehrWard .b_격리 { background: #7c3aed; }
        .ehrWard .b_금식 { background: #0e4a84; }
        .ehrWard .b_알레르기 { background: #dc2626; }
        .ehrWard td.nm { font-weight: 800; color: #0e4a84; }
        .ehrWard tr.empty td { color: #94a3b8; }
        .ehrWard .stt { background: #e8f0fb; color: #1d4e89; border-radius: 4px; padding: 2px 8px; font-size: 12px; font-weight: 700; }
        .ehrWard .kt { display: inline-block; min-width: 22px; text-align: center; border-radius: 4px; padding: 1px 6px; font-weight: 800; color: #fff; background: #94a3b8; }
        .ehrWard .k1 { background: #dc2626; } .ehrWard .k2 { background: #ea580c; } .ehrWard .k3 { background: #ca8a04; }
        .ehrWard .k4 { background: #16a34a; } .ehrWard .k5 { background: #64748b; }
        .ehrWard .org { margin-left: 6px; font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--border); color: var(--sub-text); }
        .ehrWard .sbd { margin-left: 6px; font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 4px; background: #e8f0fb; color: #1d4e89; }
        .ehrWard .sbd.rv { background: #e3f3e8; color: #2f7a46; }
        .ehrWard .aipt { display: inline-flex; align-items: center; gap: 5px; margin: 0 0 0 8px; align-self: center; border: 1px solid #e8c97a; background: transparent; color: #e8c97a; border-radius: 999px; padding: 6px 14px; font: inherit; font-size: 0.8125rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
        .ehrWard .top .aipt:last-child { margin-right: 10px; }
        .ehrWard .aipt:disabled { opacity: 0.5; }
        .ehrWard .top nav .mi > button, .ehrWard .aipt, .ehrWard .logo { white-space: nowrap; }
        .ehrWard table { min-width: 720px; }
        @media (max-width: 860px) {
          .ehrWard .top { flex-wrap: wrap; }
          .ehrWard .logo { flex: 1 1 100%; padding: 8px 14px; border-right: 0; border-bottom: 1px solid rgba(255,255,255,0.15); }
          .ehrWard .top nav { flex: 1 1 100%; flex-wrap: nowrap; overflow-x: auto; }
          .ehrWard .top nav .mi > button { padding: 10px 13px; }
          .ehrWard .top .aipt { margin-top: 6px; margin-bottom: 6px; }
        }
        .ehrWard .ctxbg { position: fixed; inset: 0; z-index: 50; }
        .ehrWard .ctx { position: fixed; z-index: 51; width: 180px; background: #fff; border: 1px solid #94a3b8; box-shadow: 0 6px 16px rgba(15,23,42,0.22); display: flex; flex-direction: column; }
        .ehrWard .ctx b { padding: 8px 12px; font-size: 12.5px; color: #0e4a84; border-bottom: 1px solid #e1e5ea; }
        .ehrWard .ctx button { border: 0; background: #fff; text-align: left; padding: 9px 12px; font-size: 13px; font-family: inherit; color: #1f2937; cursor: pointer; }
        .ehrWard .ctx button:hover { background: #eef6ff; }
        .ehrWard .err { color: #b91c1c; font-size: 0.8125rem; margin-top: 10px; }
      `}</style>
    </div>
  );
}
