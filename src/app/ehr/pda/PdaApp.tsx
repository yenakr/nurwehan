'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { ChartData, Row } from '../types';
import { group, slotsOf, timesFor, viewOrders, rollover, type Item } from '../ordday';
import { bagNo, isBloodName, nameTag, parseQr } from '../pda';
import { narcOf } from '../narc';
import { freqCode } from '../usage';
import { offsetOf, setVOffset, vnow } from '../vclock';
import Scanner from './Scanner';
import { SAMPLES } from '../samples';
import { migrate, shiftChart } from '../types';

type R = { id: string; ward: string; bed: string; name: string; ptNo: string };
type Res = { idx: number; name: string; patientId: string; k: 'M' | 'S' | 'B' };
const p2 = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const hm = (d: Date) => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
const dutyOf = (d: Date) => { const h = d.getHours(); return h >= 6 && h < 14 ? 'D' : h >= 14 && h < 22 ? 'E' : 'N'; };
const HIGH = /(insulin|lantus|novorapid|novomix|fiasp|pine inj|인슐린|heparin|헤파린|potassium|kcl|칼륨|morphine|모르핀|fentanyl|펜타닐|midazolam|digoxin|warfarin|propofol)/i;
const ROUTE_ORDER = ['PO', 'SL', 'IV 수액', 'IV 주사', 'IV', 'IM', 'SC', 'ID', 'INH', 'TOP'];
const FLUID = /\/(B|Bag|Btl|Bot)\b|Sod\.? ?Chloride|N\/S|\bD[SW]\b|수액|Ringer|Hartmann|Dextrose|saline|포도당|하트만/i;
const routeOf = (r: Row) => { const t = (r.route || '').trim().toUpperCase(); return t === 'IV' ? (FLUID.test(r.name || '') ? 'IV 수액' : 'IV 주사') : t; };
const freqOf = (r: Row) => { const u0 = freqCode(r); const u = u0 === (r.route || '').trim() ? '' : u0; return [u, r.cnt && `(${/^\d+$/.test(r.cnt.replace(/회$/, '')) ? `1일 ${r.cnt.replace(/회$/, '')}회` : r.cnt.replace(/회$/, '')})`].filter(Boolean).join(' '); };
const dueOf = (it: Item) => timesFor(it.r, 'med')[slotsOf(it.r).length] || '';
const minOf = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export default function PdaApp({ roster, userName, studentId = '', skill = false }: { roster: R[]; userName: string; studentId?: string; skill?: boolean }) {
  const [pid, setPid] = useState('');
  const [chart, setChart] = useState<ChartData | null>(null);
  const [cf, setCf] = useState(false); // 수행 전 5R 확인 화면
  const [mode, setMode] = useState<'home' | 'scan' | 'patient' | 'result' | 'done'>('home');
  const [done, setDone] = useState<{ title: string; rows: [string, string][] } | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [kind, setKind] = useState<'med' | 'spec' | 'blood' | 'vit'>('med');
  const [confirmed, setConfirmed] = useState(false); // 검체: '환자확인' 버튼을 눌렀는지
  const [cosign, setCosign] = useState('');
  const [vf, setVf] = useState({ sbp: '', dbp: '', hr: '', rr: '', bt: '', spo2: '' });
  const [help, setHelp] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(n => n + 1), 15000); return () => clearInterval(id); }, []);

  const load = useCallback(async (id: string) => {
    const r = await fetch(`/api/ehr/${id}/pda`, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json() as { data: ChartData };
    if ((j.data.info.mode === 'skill') !== skill) return null; // 자율 EHR과 핵심술기 EHR은 서로 환자가 안 섞인다
    setVOffset(offsetOf(j.data.info, Date.now()));
    setChart(j.data); setPid(prev => { if (prev !== id) setQueue([]); return id; });
    return j.data;
  }, []);

  // 환자를 찍기 전에도 병원(시나리오) 시각을 쓴다: 차트에 저장된 가상 시계를 먼저 읽어 온다
  useEffect(() => {
    let alive = true;
    (async () => {
      for (const r of roster.slice(0, 4)) {
        try {
          const res = await fetch(`/api/ehr/${r.id}/pda`, { cache: 'no-store' });
          if (!res.ok || !alive) continue;
          const j = await res.json() as { data: ChartData };
          if (j.data.info.vbase) { setVOffset(offsetOf(j.data.info, Date.now())); tick(n => n + 1); return; }
        } catch { /* 다음 환자로 */ }
      }
    })();
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [rf, setRf] = useState('');
  const [queue, setQueue] = useState<{ idx: number; name: string; when?: string }[]>([]); // 스캔해서 확인된 투약 (한 번에 수행)
  const back = () => setMode(pid ? 'patient' : 'home');
  const scan = async (text: string) => {
    const raw = text.trim();
    // 아직 열어 본 적 없는 환자(샘플)는 차트를 만들어서 연다
    const made: Record<string, string> = {};
    const ensure = async (no: string) => {
      if (!no || roster.some(x => x.ptNo === no || x.id === no)) return;
      const sp = SAMPLES.find(x => (x.data.info.ptNo || '') === no);
      if (!sp) return;
      try {
        const r = await fetch('/api/ehr', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: sp.title, subject: sp.subject, data: shiftChart(migrate(sp.data)) }) });
        const j = (await r.json().catch(() => ({}))) as { id?: string };
        if (j.id) made[no] = j.id;
      } catch { /* 생성 실패 */ }
    };
    const q0 = parseQr(text);
    await ensure(q0 && q0.kind === 'P' ? q0.id : !raw.includes('|') ? raw : '');
    const byNo = !raw.includes('|') ? roster.find(x => x.ptNo === raw || x.id === raw) || (made[raw] ? { id: made[raw], ptNo: raw } : undefined) : undefined;
    const s0 = q0 || (byNo ? { kind: 'P' as const, id: byNo.ptNo || byNo.id } : null);
    // QR에는 환자번호가 들어 있어 차트가 다시 만들어져도 같은 QR로 찍힌다 (예전 QR은 차트 ID)
    const s = s0 && { ...s0, id: roster.find(x => x.ptNo === s0.id)?.id || made[s0.id] || s0.id };
    if (!s) { setMsg({ t: !raw.includes('|') && /^\d+$/.test(raw) ? '환자번호를 찾을 수 없어요' : '이 시스템의 QR이 아니에요', ok: false }); back(); return; }
    if (s.kind === 'P') {
      const d = await load(s.id);
      if (!d) { setMsg({ t: `이 계정(${userName})에는 해당 환자 차트가 없어요. QR을 만든 EHR과 같은 계정으로 로그인했는지 확인하세요`, ok: false }); back(); return; }
      setMsg(d.info.discharged ? { t: '퇴원 처리된 환자예요', ok: false } : null); setRes(null); setMode('patient');
      return;
    }
    if (!pid) { setMsg({ t: '먼저 환자 팔찌를 스캔하세요', ok: false }); setMode('home'); return; }
    // 새 QR은 약명 대신 확인 코드가 들어 있다. 처방의 약명과 맞으면 약명으로 바꿔서 쓴다
    if (s.name.startsWith('~')) { const o0 = view?.orders[s.idx]; if (o0 && nameTag(o0.name || '') === s.name) s.name = o0.name || ''; }
    if (s.kind === 'M') {
      // 약은 여러 개를 연달아 찍어 확인해 두고, 마지막에 한 번에 수행한다
      const o = view?.orders[s.idx];
      setKind('med');
      if (s.id !== pid) setMsg({ t: '환자 불일치, 다른 환자의 약이에요', ok: false });
      else if (!o || (o.name || '') !== s.name) setMsg({ t: s.name.startsWith('~') ? '처방과 다른 약이에요' : `처방에 없는 약, ${s.name}`, ok: false });
      else if (queue.some(x => x.idx === s.idx && x.when === s.when)) setMsg({ t: '이미 스캔한 약이에요', ok: false });
      else { setQueue(q => [...q, { idx: s.idx, name: s.name, when: s.when }]); setMsg({ t: `${o.name}${s.when ? `, ${s.when.replace('@', ' ')}` : ''}, 확인됨`, ok: true }); }
      setMode('patient');
      return;
    }
    setConfirmed(false); setCosign('');
    setRes({ idx: s.idx, name: s.name, patientId: s.id, k: s.kind }); setMode('result');
  };

  const send = async (extra: Record<string, string>, title: string, rows: [string, string][]) => {
    setBusy(true);
    const now = vnow();
    const ev = { id: crypto.randomUUID(), date: ymd(now), time: hm(now), duty: dutyOf(now), by: userName, ...extra };
    const r = await fetch(`/api/ehr/${pid}/pda`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: ev }) });
    setBusy(false);
    if (!r.ok) { setMsg({ t: '저장에 실패했어요. 다시 시도해 주세요', ok: false }); return false; }
    await load(pid);
    setMsg(null); setRes(null); setDone({ title, rows: [...rows, ['시각', `${ymd(now)} ${hm(now)}`], ['수행자', userName]] }); setMode('done');
    return true;
  };
  const give = async () => { if (res) await send({ type: 'give', idx: String(res.idx), name: res.name, ...(narcOf(check?.o?.name) === '마약' ? { cosign: cosign.trim() } : {}) }, '미인증 서명 완료', [['환자', info?.name || ''], ['약', res.name], ['용량', `${check?.o?.dose || ''}${check?.o?.unit || ''}`], ['경로', check?.o?.route || '']]); };
  const giveSpec = async () => { if (res) await send({ type: 'spec', idx: String(res.idx), name: res.name }, '채취 기록 완료', [['환자', info?.name || ''], ['검사', res.name]]); };
  const giveBlood = async () => { if (res) await send({ type: 'blood', idx: String(res.idx), name: res.name, bno: bagNo(res.idx), cosign: cosign.trim() }, '수혈 시작 기록 완료', [['환자', info?.name || ''], ['혈액', `${res.name}, ${bagNo(res.idx)}`], ['확인자', cosign.trim()]]); };
  const saveVit = async () => {
    if (!(Object.values(vf) as string[]).some(x => x.trim())) { setMsg({ t: '입력된 수치가 없어요', ok: false }); return; }
    const L: Record<string, string> = { sbp: 'SBP', dbp: 'DBP', hr: 'PR', rr: 'RR', bt: 'BT', spo2: 'SpO₂' };
    const rows = (Object.keys(vf) as string[]).filter(k => (vf as Record<string, string>)[k].trim()).map(k => [L[k], (vf as Record<string, string>)[k]] as [string, string]);
    if (await send({ type: 'vit', ...vf }, '미인증 서명 완료', [['환자', info?.name || ''], ...rows])) setVf({ sbp: '', dbp: '', hr: '', rr: '', bt: '', spo2: '' });
  };

  const now = vnow();
  const info = chart?.info;
  // 날이 바뀌었으면 PC와 같이 지난 수행을 기록으로 넘긴 뒤 오늘 처방만 보여 준다
  const view = chart ? rollover(chart, ymd(now)) : null;
  const queued = queue.map(q => ({ ...q, o: view?.orders[q.idx] })).filter((q): q is { idx: number; name: string; when?: string; o: Row } => !!q.o && (q.o.name || '') === q.name);
  // 약 라벨의 투약 일시(날짜@시각)가 지금 줄 차례의 예정 시각과 맞는지 확인한다
  const slotCk = (q: (typeof queued)[number]) => {
    if (!q.when) return { ok: true, why: '' };
    const [d, t] = q.when.split('@');
    if (d !== ymd(now)) return { ok: false, why: `다른 날짜(${d}) 라벨이에요` };
    if (t === 'PRN') return { ok: q.o.pri === 'PRN', why: q.o.pri === 'PRN' ? '' : 'PRN 처방이 아니에요' };
    const sorted = queued.filter(x => x.idx === q.idx).map(x => (x.when || '').split('@')[1]).sort();
    const k = sorted.indexOf(t);
    const due = timesFor(q.o, 'med')[slotsOf(q.o).length + k] || '';
    if (!due) return { ok: false, why: '오늘 예정 투약이 모두 끝났어요' };
    return due === t ? { ok: true, why: '' } : { ok: false, why: `지금 차례는 ${due} 투약이에요` };
  };
  const slotBad = queued.some(q => !slotCk(q).ok);
  const needCo = queued.some(q => narcOf(q.o.name) === '마약');
  const coOk = !needCo || (cosign.trim().length >= 2 && cosign.trim() !== userName);
  const giveAll = async () => {
    if (!queued.length || !coOk) return;
    setBusy(true);
    const t0 = vnow();
    for (const q of queued) {
      const ev = { id: crypto.randomUUID(), date: ymd(t0), time: hm(t0), duty: dutyOf(t0), by: userName, type: 'give', idx: String(q.idx), name: q.name, ...(q.when ? { slot: q.when } : {}), ...(narcOf(q.o.name) === '마약' ? { cosign: cosign.trim() } : {}) };
      const r = await fetch(`/api/ehr/${pid}/pda`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: ev }) });
      if (!r.ok) { setBusy(false); setMsg({ t: '저장에 실패했어요. 다시 시도해 주세요', ok: false }); await load(pid); setQueue(qq => qq.filter(x => !queued.slice(0, queued.indexOf(q)).some(y => y.idx === x.idx))); return; }
    }
    await load(pid);
    setBusy(false); setMsg(null); setQueue([]); setCosign('');
    setDone({ title: '미인증 서명 완료', rows: [['환자', info?.name || ''], ...queued.map(q => [q.o.name || '', [q.o.dose && `${q.o.dose}${q.o.unit || ''}`, q.o.route].filter(Boolean).join(' ')] as [string, string]), ['시각', `${ymd(t0)} ${hm(t0)}`], ['수행자', userName]] });
    setMode('done');
  };
  const items = view ? group(viewOrders(view, ymd(now), ymd(now))) : null;
  const ok = (r: Row) => r.pri !== 'D/C' && r.st !== '취소';
  const meds = items ? items.med.filter(it => ok(it.r)) : [];
  const prns = items ? items.prn.filter(it => ok(it.r)) : [];
  const specs = items ? items.lab.filter(it => ok(it.r) && it.r.name) : [];
  const bloods = items ? [...items.med, ...items.base, ...items.prn].filter(it => ok(it.r) && isBloodName(it.r.name || '')) : [];

  // 5 Right 확인
  const check = (() => {
    if (!res || !chart) return null;
    const o = view?.orders[res.idx];
    const patientOk = res.patientId === pid;
    const drugOk = !!o && (o.name || '') === res.name;
    const due = o ? timesFor(o, 'med')[slotsOf(o).length] || '' : '';
    const diff = due ? Math.abs(minOf(hm(now)) - minOf(due)) : 9999;
    const prn = o?.pri === 'PRN';
    const timeState: 'ok' | 'warn' = prn || diff <= 60 ? 'ok' : 'warn';
    return { o, patientOk, drugOk, due, timeState, prn, high: !!o && HIGH.test(o.name || '') };
  })();
  const blocked = !check || !check.patientOk || !check.drugOk;

  const chip = (it: Item) => {
    const due = dueOf(it); const late = due && minOf(hm(now)) > minOf(due) + 30;
    return due ? (late ? <span className="pd-chip late">지연 {due}</span> : <span className="pd-chip">예정 {due}</span>) : <span className="pd-chip done">완료</span>;
  };
  const medCard = (it: Item, prn = false) => {
    const due = dueOf(it); const late = !prn && due && minOf(hm(now)) > minOf(due) + 30;
    return (
      <div key={it.i} className={`pd-med ${!prn && !due ? 'done' : ''} ${late ? 'late' : ''} ${queue.some(x => x.idx === it.i) ? 'scanned' : ''}`}>
        <div className="pd-mt">{queue.some(x => x.idx === it.i) && <button type="button" className="pd-sc" aria-label="확인 취소" onClick={() => setQueue(q => q.filter(x => x.idx !== it.i))}>✓</button>}<b>{it.r.name}</b>{narcOf(it.r.name) && <span className={`pd-narc ${narcOf(it.r.name) === '마약' ? 'n' : 's'}`}>{narcOf(it.r.name)}</span>}</div>
        <div className="pd-ms">{[it.r.dose && `${it.r.dose} ${it.r.unit || ''}`.trim(), it.r.route, freqOf(it.r)].filter(Boolean).join(', ')}</div>
        <div className="pd-mb">
          {!prn && (() => {
            const ts = timesFor(it.r, 'med'); const n = slotsOf(it.r).length;
            return ts.length > 0 ? <div className="pd-tm">{ts.map((t, k) => <span key={t} className={k < n ? 'ok' : k === n ? 'now' : ''}>{k < n ? '✓ ' : ''}{t}</span>)}</div> : <span />;
          })()}
          {prn ? <span className="pd-chip prn">PRN</span> : chip(it)}
        </div>
      </div>
    );
  };
  const scanBtn = (cls = '') => <button type="button" className={`pd-scanbtn ${cls}`} onClick={() => { setMsg(null); setMode('scan'); }}><CamIcon />QR코드 스캔</button>;
  const rowsOf = (list: [string, string, string][]) => (
    <table className="pd-tb"><tbody>{list.map(([k, st, t]) => <tr key={k} className={st}><th>{k}</th><td>{t}</td><td className="st"><i>{st === 'ok' ? '✓' : st === 'bad' ? '✕' : '!'}</i></td></tr>)}</tbody></table>
  );

  const allg = info?.allergy && !/^(없음|무|none|-)$/i.test(info.allergy.trim()) ? info.allergy : '';
  return (
    <div className={`pd ${mode === 'home' || mode === 'scan' ? 'pd-hv' : ''}`}>
      <style>{CSS}</style>
      <div className="pd-top">
        <div className="pd-bar">
          <Link href={skill ? '/ehr/skills' : '/ehr?view=list'} className="pd-back">← EHR</Link>
          <div className="pd-ttl"><b>PDA</b></div>
          <button type="button" className="pd-help" onClick={() => setHelp(true)} aria-label="사용법">사용법</button>
        </div>
        {chart && info && (
          <div className="pd-pc">
            <div className="pd-pn"><b>{info.name}</b><span>{info.ageSex}</span><em>{info.ward} {info.bed}</em></div>
            <div className="pd-ps">{info.ptNo}{info.dx ? `, ${info.dx}` : ''}</div>
            {allg && <div className="pd-allg">알러지, {allg}</div>}
          </div>
        )}
        {chart && info && mode === 'patient' && (
        <div className="pd-tabs pd-tabsx" role="tablist" aria-label="처방 종류">
            {([['med', '투약'], ['spec', '검체'], ['blood', '수혈'], ['vit', '임상관찰']] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{l}</button>)}
          </div>
        )}
      </div>
      {chart && mode === 'patient' && (
        <div className="pd-sticky pd-stk2">
          <div className="pd-stkr">
            {scanBtn('sm')}
            {queued.length > 0 && <button type="button" className="pd-go pd-doall" disabled={busy} onClick={() => setCf(true)}>{`수행 ${queued.length}`}</button>}
          </div>
        </div>
      )}

      {cf && chart && queued.length > 0 && (
        <div className="pd-cf" role="dialog" aria-modal="true">
          <h2 className="pd-h">투약 확인</h2>
          {rowsOf([['환자', 'ok', `${info?.name || ''} ${info?.ptNo || ''}`.trim()]])}
          {queued.map(q => {
            const o = q.o;
            const sc = slotCk(q);
            const due = q.when ? q.when.split('@')[1] : timesFor(o, 'med')[slotsOf(o).length] || '';
            const prn = o.pri === 'PRN' || due === 'PRN';
            const tOk = sc.ok && (prn || !due || Math.abs(minOf(hm(now)) - minOf(due)) <= 60);
            return (
              <div key={q.idx} className="pd-cfi">
                {rowsOf([
                  ['약', 'ok', o.name || ''],
                  ['용량', 'ok', `${o.dose || '-'}${o.unit || ''}`],
                  ['경로', 'ok', o.route || '-'],
                  ['시간', !sc.ok ? 'bad' : tOk ? 'ok' : 'warn', prn ? 'PRN' : due ? `예정 ${due} 현재 ${hm(now)}` : '오늘 예정 완료'],
                ])}
                {!sc.ok && <p className="pd-warn">{sc.why}</p>}
                {HIGH.test(o.name || '') && <p className="pd-warn">고위험 약물, 용량과 속도 재확인</p>}
              </div>
            );
          })}
          {needCo && (
            <>
              <label className="pd-vf1"><span>마약류 Co-Sign 확인자</span><input value={cosign} onChange={e => setCosign(e.target.value)} placeholder="이름/사번" aria-label="Co-Sign 확인자" /></label>
              {cosign.trim() && !coOk && <p className="pd-warn">확인자는 실시자와 다른 사람이어야 해요</p>}
            </>
          )}
          <div className="pd-sticky">
            <button type="button" className="pd-ghost" onClick={() => setCf(false)}>취소</button>
            <button type="button" className="pd-go" disabled={busy || !coOk || slotBad} onClick={async () => { await giveAll(); setCf(false); }}>{busy ? '저장 중…' : slotBad ? '수행 불가' : `수행 ${queued.length}`}</button>
          </div>
          <style>{`.pd-cf { position: fixed; inset: 0; z-index: 60; background: var(--background, #fff); overflow: auto; padding: 12px 14px 90px; box-sizing: border-box; } .pd-cfi { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border); } .pd-cf .pd-sticky { position: fixed; left: 0; right: 0; bottom: 0; }`}</style>
        </div>
      )}
      {msg && <div className={`pd-msg ${msg.ok ? 'ok' : 'bad'}`} onClick={() => setMsg(null)} role="status">{msg.t}</div>}

      {mode === 'home' && <section className="pd-sec pd-home">{scanBtn()}</section>}
      {help && (
        <div className="pd-dlg" role="dialog" aria-modal="true" onClick={() => setHelp(false)}>
          <div className="pd-dc" onClick={e => e.stopPropagation()} style={{ alignItems: 'stretch' }}>
            <b className="pd-dt">PDA 사용법</b>
            <ol className="pd-ol">
              <li><b>환자 확인</b>QR코드 스캔 → 환자 팔찌 QR을 찍으면 환자 화면이 열려요.</li>
              <li><b>투약</b>약포지 QR을 찍고 확인 항목을 본 뒤 투약 수행을 눌러요.</li>
              <li><b>검체, 수혈</b>해당 탭에서 검체/혈액 QR을 찍어 환자와 일치하는지 확인해요.</li>
              <li><b>임상관찰</b>활력징후를 입력하고 저장해요.</li>
              <li><b>다른 환자</b>다른 환자의 팔찌 QR을 찍으면 그 환자로 넘어가요.</li>
              <li><b>카메라가 안 될 때</b>스캔 화면 아래 수동입력에 QR 값을 넣고 확인을 눌러요.</li>
            </ol>
            <button type="button" className="pd-go" onClick={() => setHelp(false)}>닫기</button>
          </div>
        </div>
      )}
      <footer className="pd-foot"><b>{userName}{studentId ? ` (${studentId})` : ''}</b><span>{vParse(now)}</span></footer>

      {mode === 'scan' && (
        <section className="pd-sec">
          <Scanner onScan={scan} hint="QR코드를 사각형 안에 맞춰 주세요" />
          <button type="button" className="pd-ghost" onClick={back}>취소</button>
        </section>
      )}

      {chart && mode === 'patient' && (
        <section className="pd-sec">
          {kind === 'med' && (
            <>
              <h2 className="pd-h">투약
                <span className="pd-rf" role="group" aria-label="경로">
                  {['', ...[...new Set(meds.map(it => routeOf(it.r)).filter(Boolean))].sort((x, y) => (ROUTE_ORDER.indexOf(x) < 0 ? 99 : ROUTE_ORDER.indexOf(x)) - (ROUTE_ORDER.indexOf(y) < 0 ? 99 : ROUTE_ORDER.indexOf(y)) || x.localeCompare(y))].map(r => <button key={r} type="button" className={rf === r ? 'on' : ''} onClick={() => setRf(r)}>{r || '전체'}</button>)}
                </span>
              </h2>
              {[...new Set(meds.filter(it => !rf || routeOf(it.r) === rf).map(it => routeOf(it.r)))].sort((x, y) => (ROUTE_ORDER.indexOf(x) < 0 ? 99 : ROUTE_ORDER.indexOf(x)) - (ROUTE_ORDER.indexOf(y) < 0 ? 99 : ROUTE_ORDER.indexOf(y)) || x.localeCompare(y)).map(rt => {
                const l = meds.filter(it => routeOf(it.r) === rt);
                return <div key={rt} className="pd-rgw"><h3 className="pd-rg">{rt || 'etc'} <small>{l.length}</small></h3>{l.map(it => medCard(it))}</div>;
              })}
              {meds.length === 0 && <p className="pd-sub">No data to display</p>}
              {prns.length > 0 && <h2 className="pd-h">PRN <small>{prns.length}건</small></h2>}
              {prns.filter(it => !rf || routeOf(it.r) === rf).map(it => medCard(it, true))}
            </>
          )}
          {kind === 'spec' && (
            <>
              <h2 className="pd-h">검체 <small>{specs.length}건</small></h2>
              {specs.map(it => (
                <div key={it.i} className="pd-med">
                  <div className="pd-mt sp"><b>{it.r.name}</b>{it.r.spc ? <span className="pd-chip done">채취 {it.r.spc.split(' ')[0]}</span> : <span className="pd-chip">미채취</span>}</div>
                </div>
              ))}
              {specs.length === 0 && <p className="pd-sub">No data to display</p>}
            </>
          )}
          {kind === 'blood' && (
            <>
              <h2 className="pd-h">수혈 <small>{bloods.length}건</small></h2>
              {bloods.map(it => (
                <div key={it.i} className="pd-med">
                  <div className="pd-mt sp"><b>{it.r.name}</b><span className="pd-chip">{bagNo(it.i)}</span></div>
                </div>
              ))}
              {bloods.length === 0 && <p className="pd-sub">수혈 처방이 없어요</p>}
            </>
          )}
          {kind === 'vit' && (
            <>
              <h2 className="pd-h">임상관찰 <small>{hm(now)}</small></h2>
              <div className="pd-vf">
                {([['sbp', 'SBP'], ['dbp', 'DBP'], ['hr', 'PR'], ['rr', 'RR'], ['bt', 'BT'], ['spo2', 'SpO₂']] as const).map(([k, l], n) => (
                  <label key={k}><span>{l}</span><input inputMode="decimal" value={vf[k]} onChange={e => setVf(v => ({ ...v, [k]: e.target.value.replace(/[^0-9.]/g, '') }))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); const nx = e.currentTarget.parentElement?.parentElement?.querySelectorAll('input')[n + 1] as HTMLInputElement | undefined; nx?.focus(); } }} /></label>
                ))}
              </div>
              <button type="button" className="pd-go" disabled={busy} onClick={saveVit}>{busy ? '저장 중…' : '저장'}</button>
            </>
          )}
        </section>
      )}

      {chart && mode === 'done' && done && (
        <div className="pd-dlg" role="dialog" aria-modal="true">
          <div className="pd-dc">
            <div className="pd-big"><svg viewBox="0 0 52 52" aria-hidden="true"><path d="M14 27l8 8 16-17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
            <b className="pd-dt">{done.title}</b>
            <table className="pd-tb"><tbody>{done.rows.filter(([, v]) => v).map(([k, v]) => ['환자', '시각', '수행자', '혈압', '맥박', '호흡', '체온', 'SpO₂'].includes(k) ? <tr key={k}><th>{k}</th><td>{v}</td></tr> : <tr key={k}><td colSpan={2} className="pd-dl"><b>{k}</b><span>{v}</span></td></tr>)}</tbody></table>
            <button type="button" className="pd-go" onClick={() => { setDone(null); setMode('patient'); }}>확인</button>
          </div>
        </div>
      )}


      {chart && mode === 'result' && res && res.k === 'S' && (
        <section className="pd-sec">
          <h2 className="pd-h">검체 확인</h2>
          {rowsOf([
            ['검체', 'ok', res.name],
            ...(confirmed ? [['환자', res.patientId === pid ? 'ok' : 'bad', res.patientId === pid ? `${info?.name}, 일치` : '불일치'] as [string, string, string]] : []),
          ])}
          <div className="pd-sticky">
            <button type="button" className="pd-ghost" onClick={() => { setRes(null); setMode('patient'); }}>{blocked ? '다시 스캔' : '취소'}</button>
            {!confirmed
              ? <button type="button" className="pd-go" onClick={() => setConfirmed(true)}>환자확인</button>
              : <button type="button" className="pd-go" disabled={busy || res.patientId !== pid} onClick={giveSpec}>{busy ? '저장 중…' : res.patientId !== pid ? '수행 불가' : '채취 기록'}</button>}
          </div>
        </section>
      )}

      {chart && mode === 'result' && res && res.k === 'B' && (() => {
        const bo = view?.orders[res.idx];
        const pOk = res.patientId === pid;
        const dOk = !!bo && (bo.name || '') === res.name;
        const cs = cosign.trim();
        const csOk = cs.length >= 2 && cs !== userName;
        return (
          <section className="pd-sec">
            <h2 className="pd-h">수혈 확인</h2>
            {rowsOf([
              ['환자', pOk ? 'ok' : 'bad', pOk ? `${info?.name}, 일치` : '불일치'],
              ['혈액', dOk ? 'ok' : 'bad', dOk ? `${res.name}, ${bagNo(res.idx)}` : '처방 불일치'],
              ['실시자', 'ok', userName],
            ])}
            <label className="pd-vf1"><span>Co-Sign 확인자</span><input value={cosign} onChange={e => setCosign(e.target.value)} placeholder="이름/사번" aria-label="Co-Sign 확인자" /></label>
            {cs && !csOk && <p className="pd-warn">확인자는 실시자와 다른 사람이어야 해요</p>}
            <div className="pd-sticky">
              <button type="button" className="pd-ghost" onClick={() => { setRes(null); setMode('patient'); }}>{blocked ? '다시 스캔' : '취소'}</button>
              <button type="button" className="pd-go" disabled={busy || !pOk || !dOk || !csOk} onClick={giveBlood}>{busy ? '저장 중…' : !pOk || !dOk ? '수행 불가' : '실시 시작'}</button>
            </div>
          </section>
        );
      })()}

      {chart && mode === 'result' && check && res && res.k === 'M' && (
        <section className="pd-sec">
          <h2 className="pd-h">투약 확인</h2>
          {rowsOf([
            ['환자', check.patientOk ? 'ok' : 'bad', check.patientOk ? `${info?.name}, 일치` : '불일치'],
            ['약', check.drugOk ? 'ok' : 'bad', check.drugOk ? `${check.o?.name}` : `처방에 없는 약, ${res.name}`],
            ['용량', check.drugOk ? 'ok' : 'bad', check.o ? `${check.o.dose || '-'}${check.o.unit || ''}` : '-'],
            ['경로', check.drugOk ? 'ok' : 'bad', check.o?.route || '-'],
            ['시간', check.timeState === 'ok' ? 'ok' : 'warn', check.prn ? 'PRN' : check.due ? `예정 ${check.due}, 현재 ${hm(now)}` : '오늘 예정 완료'],
          ])}
          {check.high && <p className="pd-warn">고위험 약물, 용량/속도 재확인</p>}
          {narcOf(check.o?.name) === '마약' && (
            <>
              <label className="pd-vf1"><span>마약류 Co-Sign 확인자</span><input value={cosign} onChange={e => setCosign(e.target.value)} placeholder="이름/사번" aria-label="Co-Sign 확인자" /></label>
              {cosign.trim() && (cosign.trim().length < 2 || cosign.trim() === userName) && <p className="pd-warn">확인자는 실시자와 다른 사람이어야 해요</p>}
            </>
          )}
          <div className="pd-sticky">
            <button type="button" className="pd-ghost" onClick={() => { setRes(null); setMode('patient'); }}>{blocked ? '다시 스캔' : '취소'}</button>
            <button type="button" className="pd-go" disabled={blocked || busy || (narcOf(check.o?.name) === '마약' && (cosign.trim().length < 2 || cosign.trim() === userName))} onClick={give}>{busy ? '저장 중…' : blocked ? '수행 불가' : '투약 수행'}</button>
          </div>
        </section>
      )}
    </div>
  );
}

const vParse = (d: Date) => `${ymd(d)} ${hm(d)}`;
const CamIcon = () => (
  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><path d="M7 12h10" />
  </svg>
);

const CSS = `
.pd-top { position: sticky; top: 0; z-index: 30; box-shadow: 0 2px 6px rgba(15,23,42,.18); }
.pd-pc { background: #fff; padding: 10px 14px; border-bottom: 3px solid var(--primary); }
.pd-pc .pd-pn b { font-size: 1.6rem; } .pd-pc .pd-pn span { font-size: 15px; } .pd-pc .pd-ps { font-size: 15px; }
.pd-tb { width: 100%; min-width: 0 !important; table-layout: fixed; border-collapse: collapse; background: #fff; border: 1px solid var(--border); border-radius: 4px; }
.pd-tb th { width: 92px; overflow-wrap: anywhere; text-align: left; padding: 18px 12px; background: #eaf0f7; font-size: 16px; border-bottom: 1px solid var(--border); }
.pd-tb td { overflow-wrap: anywhere; word-break: keep-all; padding: 18px 12px; font-size: 19px; font-weight: 600; line-height: 1.35; border-bottom: 1px solid var(--border); }
.pd-tb td.st { width: 52px; padding: 18px 6px; text-align: center; }
.pd-tb td.st i { font-style: normal; display: inline-flex; width: 34px; height: 34px; border-radius: 50%; align-items: center; justify-content: center; color: #fff; font-weight: 900; font-size: 18px; }
.pd-tb tr.ok td.st i { background: #16a34a; } .pd-tb tr.bad td.st i { background: #dc2626; } .pd-tb tr.warn td.st i { background: #d97706; }
.pd-tb tr.bad td { background: #fef2f2; color: #b91c1c; font-weight: 700; } .pd-tb tr.warn td { background: #fffbeb; }
.pd-ok { display: flex; align-items: center; gap: 12px; background: #fff; border: 1px solid var(--border); border-left: 4px solid #16a34a; border-radius: 4px; padding: 16px; }
.pd-ok i { font-style: normal; width: 44px; height: 44px; border-radius: 50%; background: #16a34a; color: #fff; font-size: 26px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; }
.pd-ok b { font-size: 1.25rem; }
.pd-tabs.pd-tabsx { margin: 0; border-radius: 0; border-width: 1px 0 0; } .pd-tabs { display: flex; gap: 0; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; background: #fff; }
.pd-tabs button { flex: 1; padding: 10px 4px; border: 0; border-right: 1px solid var(--border); background: #fff; font: inherit; font-weight: 700; color: var(--sub-text); cursor: pointer; }
.pd-tabs button:last-child { border-right: 0; } .pd-tabs button.on { background: var(--primary); color: #fff; }
.pd-vf { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.pd-vf label, .pd-vf1 { display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; font-weight: 700; color: var(--sub-text); }
.pd-vf label, .pd-vf1 { min-width: 0; } .pd-vf input, .pd-vf1 input { width: 100%; min-width: 0; box-sizing: border-box; padding: 10px; border: 1px solid var(--border); border-radius: 6px; font: inherit; font-size: 16px; color: var(--text); background: #fff; }
.pd *, .pd *::before, .pd *::after { box-sizing: border-box; }
.pd-hv { height: 100dvh; min-height: 0 !important; overflow: hidden !important; padding-bottom: 0 !important; }
.pd { width: 100%; box-sizing: border-box; overflow-x: hidden; max-width: 560px; margin: 0 auto; min-height: 100vh; background: var(--muted-background); color: var(--text); font-size: 15px; padding-bottom: 200px; }
.pd-bar { display: flex; align-items: center; gap: 12px; padding: 10px 14px; background: var(--primary); color: #fff; }
.pd-back { color: #fff; font-size: 13.5px; font-weight: 600; padding: 5px 10px; border: 1px solid rgba(255,255,255,.4); border-radius: 4px; white-space: nowrap; }
.pd-ttl { flex: 1; display: flex; flex-direction: column; line-height: 1.25; }
.pd-ttl b { font-size: 17px; letter-spacing: .02em; } .pd-ttl span { font-size: 12px; opacity: .8; }
.pd-help { margin-left: auto; border: 1px solid rgba(255,255,255,.4); background: none; color: #fff; border-radius: 4px; font: inherit; font-size: 13px; font-weight: 600; padding: 5px 10px; cursor: pointer; white-space: nowrap; }
.pd-ol { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; counter-reset: s; } .pd-ol li { counter-increment: s; position: relative; padding-left: 34px; font-size: 14px; line-height: 1.5; } .pd-ol li::before { content: counter(s); position: absolute; left: 0; top: 1px; width: 24px; height: 24px; border-radius: 50%; background: var(--primary); color: #fff; font-size: 13px; font-weight: 800; display: flex; align-items: center; justify-content: center; } .pd-ol li b { display: block; }
.pd-clk { font-size: 13px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pd-steps { list-style: none; display: flex; background: #fff; border-bottom: 1px solid var(--border); margin: 0; }
.pd-steps li { flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 11px 4px; font-size: 13px; font-weight: 600; color: var(--sub-text); border-bottom: 3px solid transparent; }
.pd-steps li i { font-style: normal; width: 20px; height: 20px; border-radius: 50%; background: var(--border); color: var(--sub-text); display: inline-flex; align-items: center; justify-content: center; font-size: 11.5px; font-weight: 800; }
.pd-steps li.on { color: var(--primary); border-bottom-color: var(--primary); } .pd-steps li.on i { background: var(--primary); color: #fff; }
.pd-steps li.past { color: var(--text); } .pd-steps li.past i { background: #16a34a; color: #fff; }
.pd-msg { margin: 12px 16px 0; padding: 11px 13px; border-radius: 4px; font-weight: 600; font-size: 14px; border-left: 4px solid; background: #fff; border-top: 1px solid var(--border); border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.pd-msg.ok { border-left-color: #16a34a; color: #166534; } .pd-msg.bad { border-left-color: #dc2626; color: #b91c1c; }
.pd-sec { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
.pd-tscan { padding: 8px 16px 10px; background: var(--background, #fff); border-bottom: 1px solid var(--border); box-sizing: border-box; }
.pd-h { margin: 6px 0 0; font-size: 1.0625rem; font-weight: 700; border-bottom: 2px solid var(--primary); padding-bottom: 7px; display: flex; justify-content: space-between; align-items: baseline; }
.pd-h small { font-size: 12.5px; font-weight: 600; color: var(--sub-text); }
.pd-rg { margin: 4px 0 0; font-size: .9375rem; font-weight: 700; color: var(--primary); display: flex; align-items: baseline; gap: 6px; } .pd-rg small { font-size: 12.5px; color: var(--sub-text); font-weight: 600; }
.pd-rgw { display: flex; flex-direction: column; gap: 10px; }
.pd-h.sm { font-size: .9375rem; border-bottom-width: 1px; border-bottom-color: var(--border); color: var(--sub-text); }
.pd-sub { margin: 0; color: var(--sub-text); font-size: 13.5px; line-height: 1.55; }
.pd-home { min-height: calc(100vh - 140px); justify-content: center; align-items: center; }
.pd-scanbtn { flex-direction: column !important; width: 220px !important; height: 220px !important; padding: 0 !important; gap: 14px !important; border-radius: 20px !important; font-size: 1.2rem !important; white-space: nowrap; }
.pd-scanbtn svg { width: 72px; height: 72px; }
.pd-foot { position: fixed; left: 0; right: 0; margin: 0 auto; width: 100%; box-sizing: border-box; bottom: 0; z-index: 30; max-width: 560px; display: flex; justify-content: space-between; align-items: center; padding: 10px 16px calc(10px + env(safe-area-inset-bottom)); background: #fff; border-top: 1px solid var(--border); font-size: 13.5px; } .pd-foot span { font-variant-numeric: tabular-nums; color: var(--sub-text); }
.pd-dlg { position: fixed; inset: 0; z-index: 40; background: rgba(8,20,40,.55); display: flex; align-items: center; justify-content: center; padding: 20px; }
.pd-dc { width: 100%; max-width: 420px; max-height: 88vh; overflow: auto; background: #fff; border-radius: 16px; padding: 28px 20px 20px; display: flex; flex-direction: column; align-items: center; gap: 14px; }
.pd-big { width: 110px; height: 110px; border-radius: 50%; background: #16a34a; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 10px #dcfce7; } .pd-big svg { width: 64px; height: 64px; }
.pd-dt { font-size: 1.4rem; text-align: center; } .pd-dl { padding: 10px 12px !important; } .pd-dl b { display: block; font-size: 15px; overflow-wrap: anywhere; } .pd-dl span { display: block; margin-top: 2px; color: var(--sub-text); font-size: 14px; } .pd-dc .pd-tb { width: 100%; } .pd-dc .pd-tb th { padding: 12px; font-size: 14px; } .pd-dc .pd-tb td { padding: 12px; font-size: 16px; } .pd-dc .pd-go { width: 100%; flex: none; }
.pd-scanbtn { display: flex; align-items: center; justify-content: center; gap: 14px; border: 0; border-radius: 4px; background: var(--accent); color: #fff; font: inherit; font-size: 1.25rem; font-weight: 800; padding: 22px; box-shadow: 0 4px 6px -1px rgba(56,189,248,.3); cursor: pointer; }
.pd-scanbtn.sm { width: 100% !important; height: 64px !important; flex-direction: row !important; gap: 12px !important; font-size: 1.1rem !important; border-radius: 8px !important; } .pd-scanbtn.sm svg { width: 30px; height: 30px; }
.pd-tm { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; } .pd-tm span { font-size: 12.5px; font-weight: 700; padding: 2px 9px; border-radius: 999px; background: #f1f5f9; color: #64748b; font-variant-numeric: tabular-nums; } .pd-tm span.ok { background: #dcfce7; color: #166534; } .pd-tm span.now { background: var(--primary); color: #fff; }
.pd-scanbtn:hover { background: var(--accent-hover); }
.pd-ghost { flex: 1; border: 1px solid var(--border); background: #fff; color: var(--text); border-radius: 4px; font: inherit; font-weight: 600; font-size: .9375rem; padding: 12px; cursor: pointer; }
.pd-ghost:hover { background: var(--muted-background); border-color: var(--sub-text); }
.pd-row { display: flex; gap: 8px; }
.pd-list { display: flex; flex-direction: column; gap: 6px; }
.pd-list button { display: flex; align-items: center; gap: 10px; text-align: left; border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 13px 12px; font: inherit; cursor: pointer; }
.pd-list button:hover { border-color: var(--primary); }
.pd-bedtag { background: #e8f0f9; color: var(--primary); border-radius: 4px; padding: 2px 8px; font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.pd-list b { flex: 1; } .pd-list em { font-style: normal; color: var(--sub-text); font-size: 13px; }
.pd-pt { margin: 12px 16px 0; padding: 12px 14px; background: #fff; border: 1px solid var(--border); border-left: 4px solid var(--primary); border-radius: 4px; }
.pd-pn { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; } .pd-pn b { font-size: 1.125rem; } .pd-pn span { color: var(--sub-text); font-size: 13.5px; }
.pd-pn em { font-style: normal; margin-left: auto; background: #e8f0f9; color: var(--primary); font-size: 12.5px; font-weight: 700; border-radius: 4px; padding: 2px 8px; }
.pd-ps { margin-top: 3px; color: var(--sub-text); font-size: 13px; }
.pd-allg { margin-top: 8px; background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; border-radius: 4px; padding: 5px 9px; font-weight: 700; font-size: 13px; }
.pd-med { background: #fff; border: 1px solid var(--border); border-left: 4px solid var(--primary); border-radius: 4px; padding: 11px 13px; display: flex; flex-direction: column; gap: 4px; }
.pd-med.late { border-left-color: #d97706; background: #fffbeb; } .pd-med.done { border-left-color: #16a34a; opacity: .7; }
.pd-mt { display: block; } .pd-mt.sp { display: flex; justify-content: space-between; align-items: center; gap: 8px; } .pd-mt b { font-size: 15.5px; overflow-wrap: anywhere; }
.pd-narc { margin-left: 6px; font-size: 11.5px; font-weight: 700; padding: 1px 7px; border-radius: 4px; color: #fff; vertical-align: 2px; } .pd-narc.n { background: #dc2626; } .pd-narc.s { background: #7c3aed; }
.pd-mb { display: flex; justify-content: space-between; align-items: flex-end; gap: 8px; }
.pd-med.scanned { border-color: #16a34a; background: #f0fdf4; } .pd-sc { border: 0; background: #16a34a; color: #fff; width: 22px; height: 22px; border-radius: 50%; font-weight: 700; font-size: 13px; margin-right: 6px; cursor: pointer; padding: 0; flex: none; }
.pd-stk2 { flex-direction: column; gap: 6px; } .pd-stkr { display: flex; gap: 8px; } .pd-stkr .pd-scanbtn { flex: 1; } .pd-doall { flex: 0 0 38%; font-size: 17px; }
.pd-co { display: flex; flex-direction: column; gap: 3px; font-size: 12px; font-weight: 700; color: var(--sub-text); } .pd-co input { padding: 8px 10px; border: 1px solid var(--border); border-radius: 4px; font: inherit; font-size: 14px; }
.pd-rf { display: inline-flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; } .pd-rf button { border: 1px solid var(--border); background: #fff; border-radius: 999px; padding: 2px 10px; font: inherit; font-size: 12.5px; font-weight: 700; color: var(--sub-text); cursor: pointer; } .pd-rf button.on { background: var(--primary); border-color: var(--primary); color: #fff; }
.pd-ms { color: var(--sub-text); font-size: 13.5px; }
.pd-chip { flex: none; font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 4px; background: #e8f0f9; color: var(--primary); }
.pd-chip.late { background: #fef3c7; color: #92400e; } .pd-chip.done { background: #dcfce7; color: #166534; } .pd-chip.prn { background: #f1f5f9; color: #475569; }
.pd-link { align-self: flex-start; border: 0; background: none; color: var(--primary); font: inherit; font-size: 12.5px; font-weight: 600; padding: 4px 0 0; text-decoration: underline; cursor: pointer; }
.pd-err { flex: 1; border: 1px solid #fecaca; background: #fef2f2; color: #b91c1c; border-radius: 4px; font: inherit; font-size: 13px; font-weight: 600; padding: 10px; cursor: pointer; }
.pd-chk { list-style: none; margin: 0; padding: 0; background: #fff; border: 1px solid var(--border); border-radius: 4px; }
.pd-chk li { display: flex; align-items: center; gap: 10px; padding: 12px 13px; border-bottom: 1px solid var(--border); } .pd-chk li:last-child { border-bottom: 0; }
.pd-chk i { flex: none; width: 24px; height: 24px; border-radius: 50%; font-style: normal; font-weight: 900; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; color: #fff; }
.pd-chk .k { width: 38px; flex: none; font-weight: 700; } .pd-chk .t { flex: 1; font-size: 14px; }
.pd-chk li.ok i { background: #16a34a; } .pd-chk li.bad { background: #fef2f2; } .pd-chk li.bad i { background: #dc2626; } .pd-chk li.bad .t { color: #b91c1c; font-weight: 700; }
.pd-chk li.warn { background: #fffbeb; } .pd-chk li.warn i { background: #d97706; } .pd-chk li.warn .t { color: #92400e; font-weight: 700; }
.pd-warn { font-size: 16px !important; margin: 0; background: #fffbeb; color: #92400e; border: 1px solid #fde68a; border-radius: 4px; padding: 9px 11px; font-size: 13.5px; font-weight: 600; }
.pd-sticky { position: fixed; left: 0; right: 0; margin: 0 auto; width: 100%; box-sizing: border-box; bottom: calc(41px + env(safe-area-inset-bottom)); z-index: 20; display: flex; gap: 8px; max-width: 560px; padding: 10px 16px; background: rgba(255,255,255,.96); border-top: 1px solid var(--border); }
.pd-sticky .pd-ghost { flex: 0 0 90px; }
.pd-go { flex: 1; border: 0; border-radius: 4px; background: var(--primary); color: #fff; font: inherit; font-size: 1rem; font-weight: 800; padding: 14px; cursor: pointer; }
.pd-go:hover:not(:disabled) { background: var(--primary-hover); } .pd-go:disabled { background: #cbd5e1; cursor: not-allowed; }
.pd-cam { position: relative; background: #0b1220; border-radius: 4px; overflow: hidden; aspect-ratio: 3 / 4; }
.pd-cam video { width: 100%; height: 100%; object-fit: cover; display: block; }
.pd-frame { position: absolute; inset: 20% 16%; border-radius: 6px; box-shadow: 0 0 0 999px rgba(8,20,40,.45);
  background: linear-gradient(var(--accent),var(--accent)) top left / 28px 4px no-repeat, linear-gradient(var(--accent),var(--accent)) top left / 4px 28px no-repeat,
  linear-gradient(var(--accent),var(--accent)) top right / 28px 4px no-repeat, linear-gradient(var(--accent),var(--accent)) top right / 4px 28px no-repeat,
  linear-gradient(var(--accent),var(--accent)) bottom left / 28px 4px no-repeat, linear-gradient(var(--accent),var(--accent)) bottom left / 4px 28px no-repeat,
  linear-gradient(var(--accent),var(--accent)) bottom right / 28px 4px no-repeat, linear-gradient(var(--accent),var(--accent)) bottom right / 4px 28px no-repeat; }
.pd-hint { position: absolute; left: 0; right: 0; bottom: 12px; text-align: center; color: #fff; font-size: 13px; margin: 0; text-shadow: 0 1px 3px rgba(0,0,0,.6); }
.pd-man { display: flex; gap: 6px; width: 100%; min-width: 0; } .pd-man input { flex: 1 1 0; min-width: 0; width: 0; box-sizing: border-box; padding: 10px !important; font-size: 16px; } .pd-man button { flex: none; white-space: nowrap; word-break: keep-all; min-width: 72px; border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 0 16px; font: inherit; font-weight: 600; }
.pd-scan { display: flex; flex-direction: column; gap: 8px; }
.pd-qrs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.pd-qr { background: #fff; border: 1px solid var(--border); border-radius: 4px; padding: 10px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px; font-size: 12.5px; } .pd-qr.wide { grid-column: 1 / -1; }
.pd-qr span { color: var(--sub-text); }
`;
