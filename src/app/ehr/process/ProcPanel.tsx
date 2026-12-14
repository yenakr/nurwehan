'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChartData } from '../types';
import { vnow, parseV } from '../vclock';
import { STEPS, copySheet, studentMar, type Cite, type Proc, type Sheet } from './proc';
import { NANDA3 } from './nanda3';
import { critOf } from './criteria';
import { caseOf, dayOf, injectSeg } from './cases';


// 단계별 학습 안내 (사례와 다른 주제로 예를 든다. 사후 평가에서는 보여 주지 않는다)
const GUIDE: { t: string; pts: string[]; eg?: string }[] = [
  { t: '사정', pts: ['면담, 관찰, 측정, 기록 확인으로 자료를 모음', '주관적 자료: 환자가 말한 것 / 객관적 자료: 측정, 관찰한 것', '해석 없이 있는 그대로 기록 (예: 손을 떨고 맥박 110회/분)', '서로 연결되는 단서끼리 묶어 어떤 문제를 가리키는지 확인'] },
  { t: '간호진단', pts: ['간호사가 독자적으로 다루는 건강문제 (병명과 구분)', '문제, 관련 요인, 증상과 징후로 구성', '우선순위: 생명과 안전 위협 > 환자가 가장 힘들어하는 문제 > 간호로 달라질 수 있는 문제', '사정 자료로 뒷받침되는지 확인'], eg: '예 (다른 주제): 낙상 위험성, 관련 요인 약물로 인한 어지러움, 근거 야간 보행 시 휘청거림' },
  { t: '계획', pts: ['목표는 환자에게 나타날 변화로 작성 ("환자는 ~한다")', '측정 지표, 목표 수준, 평가 시각을 정함', '중재는 진단의 원인과 목표에 맞게 선택하고 이유를 씀', '처방이 필요한 중재는 처방 범위 안에서 계획'], eg: '예 (다른 주제): 환자는 3일 안에 하루 1회 부드러운 변을 본다 (지표 배변 횟수와 변 상태, 수준 하루 1회, 시각 3일 뒤)' },
  { t: '수행', pts: ['계획한 중재와 실제 수행한 것을 따로 기록', '시각, 수행 내용, 환자 반응을 함께 씀', '계획과 달라졌다면 이유를 씀'] },
  { t: '평가', pts: ['처음 세운 목표를 바꾸지 않고 재평가 자료와 비교', '평가 시각에 가까운 자료와 목표 수준을 견주어 달성, 부분 달성, 미달성 판단', '판단 근거에 자료와 수치를 씀', '미달성이면 사정, 진단, 목표, 중재 중 어디를 다시 볼지 확인', '앞으로의 계획: 유지, 수정, 종결과 이유'] },
];

const nowIso = () => new Date().toISOString();
const hm = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// 간호과정 연습: 오른쪽에 붙는 작업 창. 단계, 환자 자료, 내가 쓴 내용을 한 화면에서 본다.
export default function ProcPanel({ data, setData, setClock, id, status, win }: {
  win?: boolean; data: ChartData; setData: (f: (d: ChartData) => ChartData) => void; setClock: (v: string) => void; id: string; status: 'saved' | 'saving' | 'error' }) {
  const proc = data.proc as Proc;
  const c = caseOf(proc.key);
  const [open0, setOpen] = useState(true);
  const open = win || open0;
  const [tick, setTick] = useState(0);
  const [fbBusy, setFbBusy] = useState(false);
  const [tried, setTried] = useState<number | null>(null);
  const [fbErr, setFbErr] = useState('');
  const asked = useRef(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 5000); return () => clearInterval(t); }, []);
  const upd = (fn: (p: Proc) => Proc) => setData(d => (d.proc ? { ...d, proc: fn(d.proc) } : d));
  const rev = proc.phase === 'rev';
  const sheet: Sheet = rev && proc.rev ? proc.rev.sheet : proc.work;
  const setSheet = (fn: (s: Sheet) => Sheet) => upd(p => (p.phase === 'rev' && p.rev ? { ...p, rev: { ...p.rev, sheet: fn(p.rev.sheet) } } : { ...p, work: fn(p.work) }));
  const post = proc.post;
  const own = post && !(c && c.items.length); // 사례를 직접 쓰는 사후 평가
  const step = proc.step;
  const locked = !!proc.locked && proc.phase === 'work';
  const frozen = proc.phase === 'fb' || proc.phase === 'end';
  const ro = frozen || (locked && step <= 2);

  // 가상 시계가 지나면 해당 수행, 재평가 자료를 공개하고 차트에 기록한다 (계획을 제출한 뒤부터)
  const nowMs = useMemo(() => vnow().getTime(), [tick, data.info.vbase, data.info.vreal]); // eslint-disable-line react-hooks/exhaustive-deps
  const due = c && proc.locked && proc.phase === 'work' ? c.segs.filter(s => (parseV(dayOf(s.at)) ?? Infinity) <= nowMs && !proc.shown.includes(s.id)) : [];
  const dueKey = due.map(s => s.id).join(',');
  useEffect(() => {
    if (!due.length) return;
    setData(d => {
      if (!d.proc) return d;
      let x = d;
      const add: string[] = [];
      for (const s of due) { if (!d.proc.shown.includes(s.id)) { x = injectSeg(x, s); add.push(s.id); } }
      return add.length ? { ...x, proc: { ...(x.proc as Proc), shown: [...d.proc.shown, ...add] } } : d;
    });
  }, [dueKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownSegs = c ? c.segs.filter(s => (proc.phase === 'work' || rev ? proc.shown : proc.draft?.shown || proc.shown).includes(s.id)) : [];
  const nextSeg = c && proc.locked && proc.phase === 'work' ? c.segs.find(s => !proc.shown.includes(s.id)) : undefined;
  const clockHM = (() => { const d = new Date(nowMs); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; })();

  const items = c?.items || [];
  const picked = [...items.filter(i => sheet.assess.picks.includes(i.id)).map(i => ({ id: i.id, text: i.text })), ...sheet.assess.cites.map(x => ({ id: x.id, text: x.text }))];
  const [nOpen, setNOpen] = useState(false);
  const [nQ, setNQ] = useState('');
  const goalSheet = proc.locked?.sheet.plan && !rev ? proc.locked.sheet : sheet; // 평가는 처음 세운 목표와 비교한다

  // 단계별로 빠진 곳
  const miss = (s: Sheet, upto: number): string[] => {
    const m: string[] = [];
    if (upto >= 0 && !(own ? s.assess.caseText.trim() : s.assess.picks.length + s.assess.cites.length)) m.push(own ? '사정: 사례 자료' : '사정: 자료 선택');
    if (upto >= 0 && !(s.assess.subj.trim() || s.assess.obj.trim())) m.push('사정: 자료 기록');
    if (upto >= 1 && !s.dx.text.trim()) m.push('진단: 간호진단');
    if (upto >= 1 && !s.dx.rel.trim()) m.push('진단: 관련 요인');
    if (upto >= 1 && !(own ? s.dx.note.trim() : s.dx.basis.length)) m.push('진단: 근거 자료');
    if (upto >= 2) {
      if (!s.plan.goal.trim()) m.push('계획: 목표');
      if (!s.plan.indicator.trim() || !s.plan.target.trim()) m.push('계획: 측정 기준');
      if (!s.plan.evalAt) m.push('계획: 평가 시각');
      if (!s.plan.ivs.some(i => i.text.trim())) m.push('계획: 중재');
    }
    if (upto >= 3 && !s.done.some(x => x.text.trim())) m.push('수행: 수행 기록');
    if (upto >= 4) {
      if (!s.ev.judge) m.push('평가: 달성 여부');
      if (!s.ev.basis.trim()) m.push('평가: 판단 근거');
      if (!s.ev.later.trim()) m.push('평가: 앞으로의 계획');
    }
    return m;
  };
  const B = (l: string, empty = true) => (empty && tried !== null && miss(sheet, tried).includes(l) ? ' bad' : '');
  const attempt = (upto: number, fn: () => void) => {
    const m = miss(sheet, upto);
    if (!m.length) { setTried(null); fn(); return; }
    setTried(upto);
    const k = STEPS.findIndex(x => m[0].startsWith(x));
    if (k >= 0 && k !== step) goStep(k);
  };
  const stepDone = (k: number) => miss(sheet, k).filter(x => x.startsWith(STEPS[k])).length === 0;

  const goStep = (k: number) => { upd(p => ({ ...p, step: k })); bodyRef.current?.scrollTo({ top: 0 }); };
  const submitPlan = () => {
    if (!confirm('진단과 계획을 제출할까요? 제출 후에는 고칠 수 없습니다.')) return;
    upd(p => ({ ...p, locked: { at: nowIso(), sheet: copySheet(p.work) }, step: 3 }));
    bodyRef.current?.scrollTo({ top: 0 });
  };
  const submitDraft = () => {
    const m = miss(sheet, 4);
    if (m.length) return;
    if (!confirm(post ? '제출할까요? 제출 후에는 고칠 수 없습니다.' : '초안을 제출할까요? 제출 후에는 고칠 수 없습니다.')) return;
    upd(p => ({ ...p, phase: post ? 'end' : 'fb', draft: { at: nowIso(), sheet: copySheet(p.work), shown: [...p.shown] } }));
    bodyRef.current?.scrollTo({ top: 0 });
  };
  const askFb = async () => {
    const p = data.proc as Proc;
    if (!p.draft) return;
    setFbBusy(true); setFbErr('');
    try {
      const r = await fetch('/api/ehr/process/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, sheet: p.draft.sheet, locked: p.locked?.sheet, shown: p.draft.shown }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.fb) upd(q => ({ ...q, fb: j.fb }));
      else setFbErr(j.error === 'limit' ? '오늘 피드백 횟수 초과' : j.error === 'phi' ? '개인정보로 보이는 내용이 있어 요청하지 못함. 담당 교수에게 문의' : '피드백을 불러오지 못함');
    } catch { setFbErr('피드백을 불러오지 못함'); }
    setFbBusy(false);
  };
  useEffect(() => {
    if (proc.phase === 'fb' && proc.ai && proc.draft && !proc.fb && !asked.current) { asked.current = true; askFb(); }
  }, [proc.phase, proc.ai, proc.fb]); // eslint-disable-line react-hooks/exhaustive-deps
  const startRev = () => { upd(p => ({ ...p, phase: 'rev', step: 0, rev: { sheet: copySheet((p.draft as NonNullable<Proc['draft']>).sheet) } })); bodyRef.current?.scrollTo({ top: 0 }); };
  const submitRev = () => {
    if (miss(sheet, 4).length) return;
    if (!confirm('수정본을 제출할까요? 제출 후에는 고칠 수 없습니다.')) return;
    upd(p => (p.rev ? { ...p, phase: 'end', rev: { ...p.rev, at: nowIso() } } : p));
  };
  const save = () => upd(p => ({ ...p, saved: nowIso() }));

  const T = (v: string, f: (s: string) => void, rows = 3, ph = '', lb = '') => <textarea className={`pp-ta${B(lb, !v.trim())}`} rows={rows} value={v} placeholder={ph} readOnly={ro} onChange={e => f(e.target.value)} />;
  const I = (v: string, f: (s: string) => void, ph = '', lb = '') => <input className={`pp-in${B(lb, !v.trim())}`} value={v} placeholder={ph} readOnly={ro} onChange={e => f(e.target.value)} />;
  const a = sheet.assess, dx = sheet.dx, pl = sheet.plan;
  const flip = (list: string[], id2: string) => (list.includes(id2) ? list.filter(x => x !== id2) : [...list, id2]);

  const Seg = ({ s }: { s: NonNullable<typeof c>['segs'][number] }) => (
    <div className="pp-seg"><b>{s.title}</b>{s.lines.map((l, i) => <p key={i}>{l}</p>)}</div>
  );

  const Guide = () => (post ? null : (
    <details className="pp-gd" key={step}><summary>{GUIDE[step].t}</summary>
      <ul>{GUIDE[step].pts.map((x, i) => <li key={i}>{x}</li>)}</ul>
      {GUIDE[step].eg && <p className="pp-mute">{GUIDE[step].eg}</p>}
    </details>
  ));

  const body = () => {
    if (proc.phase === 'fb') return (
      <div className="pp-sec">
        {proc.ai ? (
          <>
            {fbBusy && <p className="pp-mute">피드백 작성 중</p>}
            {fbErr && <p className="pp-mute">{fbErr}</p>}
            {fbErr && !fbBusy && <button type="button" className="pp-b" onClick={askFb}>다시 불러오기</button>}
            {proc.fb && <FbView fb={proc.fb} />}
          </>
        ) : <p className="pp-mute">수정할 부분을 확인한 뒤 수정을 시작하세요.</p>}
        <div className="pp-row"><button type="button" className="pp-b pri" disabled={fbBusy} onClick={startRev}>수정 시작</button></div>
      </div>
    );
    if (proc.phase === 'end') return (
      <div className="pp-sec">
        <h4>제출 완료</h4>
        {proc.fb && <><h5>AI 피드백</h5><FbView fb={proc.fb} /></>}
        <h5>{post ? '제출한 내용' : '처음 목표'}</h5>
        <Summary s={post ? proc.draft?.sheet || sheet : proc.locked?.sheet || proc.draft?.sheet || sheet} />
        {!post && proc.rev && <><h5>수정본</h5><Summary s={proc.rev.sheet} /></>}
      </div>
    );
    if (step === 0) return (
      <div className="pp-sec">
        <h4>1. 사정</h4>
        {Guide()}
        {own ? (
          <>
            <label>사례 자료</label>
            {T(a.caseText, v => setSheet(s => ({ ...s, assess: { ...s.assess, caseText: v } })), 6, '', '사정: 사례 자료')}
          </>
        ) : (
          <>
            <div className={`pp-cited${B('사정: 자료 선택')}`}>
                <b>사정 자료</b>
                {a.cites.length === 0 && <p className="pp-mute">EHR 화면에서 기록을 우클릭해 추가</p>}
                {a.cites.map(x => (
                  <div key={x.id} className="pp-ci">
                    <p><small>{x.src}</small>{x.text}</p>
                    <div className="pp-seg2">{!ro && <button type="button" aria-label="삭제" onClick={() => setSheet(s => ({ ...s, assess: { ...s.assess, cites: s.assess.cites.filter(y => y.id !== x.id) }, dx: { ...s.dx, basis: s.dx.basis.filter(y => y !== x.id) } }))}>&times;</button>}{(['주관적', '객관적'] as const).map(g => <button key={g} type="button" disabled={ro} className={x.g === g ? 'on' : ''} onClick={() => setSheet(s => ({ ...s, assess: { ...s.assess, cites: s.assess.cites.map(y => (y.id === x.id ? { ...y, g } : y)) } }))}>{g}</button>)}</div>
                  </div>
                ))}
              </div>
          </>
        )}
        <label>주관적 자료</label>
        {T(a.subj, v => setSheet(s => ({ ...s, assess: { ...s.assess, subj: v } })), 3, '', '사정: 자료 기록')}
        <label>객관적 자료</label>
        {T(a.obj, v => setSheet(s => ({ ...s, assess: { ...s.assess, obj: v } })), 3, '', '사정: 자료 기록')}
      </div>
    );
    if (step === 1) return (
      <div className="pp-sec">
        <h4>2. 진단</h4>
        <p className="pp-lead">NANDA-I 진단명을 고르고 관련 요인과 근거 자료를 정해요. 진단명은 목록에서만 고를 수 있어요.</p>
        {Guide()}
        <label>간호진단 (NANDA-I)</label>
        <button type="button" className={`pp-nd ${dx.text ? 'on' : ''}${B('진단: 간호진단')}`} disabled={ro} onClick={() => { setNOpen(o => !o); setNQ(''); }}>{dx.text || '눌러서 간호진단 선택'}<span>{nOpen ? '닫기' : '선택'}</span></button>
        {nOpen && !ro && (
          <div className="pp-nl">
            <input className="pp-in" autoFocus value={nQ} placeholder="진단명 검색" onChange={e => setNQ(e.target.value)} />
            <div className="pp-nlist">
              {NANDA3.map(g => ({ no: g.no, d: g.d, i: g.i as unknown as [string, string][] })).map(g => { const q = nQ.trim().toLowerCase(); const it = g.i.filter(([k, e]) => !q || k.toLowerCase().includes(q) || e.toLowerCase().includes(q)); return it.length ? (
                <div key={g.no}><b>{g.no}. {g.d}</b>{it.map(([k, e]) => <button key={k + e} type="button" className={dx.text === k ? 'on' : ''} onClick={() => { setSheet(s => ({ ...s, dx: { ...s.dx, text: k } })); setNOpen(false); }}>{k}<small>{e}</small></button>)}</div>
              ) : null; })}
            </div>
          </div>
        )}
        <label>관련 요인</label>
        {I(dx.rel, v => setSheet(s => ({ ...s, dx: { ...s.dx, rel: v } })), '예: 수술 부위 조직 손상', '진단: 관련 요인')}
        {!own && (
          <>
            <label>근거 자료</label>
            <div className={`pp-grp${B('진단: 근거 자료')}`}>
            {picked.length ? picked.map(i => (
              <label key={i.id} className="pp-chk"><input type="checkbox" disabled={ro} checked={dx.basis.includes(i.id)} onChange={() => setSheet(s => ({ ...s, dx: { ...s.dx, basis: flip(s.dx.basis, i.id) } }))} /><span>{i.text}</span></label>
            )) : <p className="pp-mute">사정에서 고른 자료 없음</p>}
            </div>
          </>
        )}
        <label>{own ? '근거 자료와 설명' : '근거 설명'}</label>
        {T(dx.note, v => setSheet(s => ({ ...s, dx: { ...s.dx, note: v } })), 3, '', '진단: 근거 자료')}
      </div>
    );
    if (step === 2) return (
      <div className="pp-sec">
        <h4>3. 계획</h4>
        <p className="pp-lead">목표를 측정할 수 있게 쓰고, 중재와 그 이유를 적어요.</p>
        {Guide()}
        <label>환자 목표</label>
        {T(pl.goal, v => setSheet(s => ({ ...s, plan: { ...s.plan, goal: v } })), 2, '', '계획: 목표')}
        <div className="pp-two">
          <div><label>측정 지표</label>{I(pl.indicator, v => setSheet(s => ({ ...s, plan: { ...s.plan, indicator: v } })), '예: 통증 점수', '계획: 측정 기준')}</div>
          <div><label>목표 수준</label>{I(pl.target, v => setSheet(s => ({ ...s, plan: { ...s.plan, target: v } })), '예: 3점 이하', '계획: 측정 기준')}</div>
        </div>
        <label>평가 시각</label>
        <input className={`pp-in pp-time${B('계획: 평가 시각', !pl.evalAt)}`} type="time" value={pl.evalAt} readOnly={ro} disabled={ro} onChange={e => setSheet(s => ({ ...s, plan: { ...s.plan, evalAt: e.target.value } }))} />
        <label>간호중재</label>
        {pl.ivs.map((iv, k) => (
          <div key={k} className="pp-iv">
            {T(iv.text, v => setSheet(s => ({ ...s, plan: { ...s.plan, ivs: s.plan.ivs.map((x, j) => (j === k ? { ...x, text: v } : x)) } })), 2, '중재 내용', k === 0 ? '계획: 중재' : '')}
            {T(iv.why, v => setSheet(s => ({ ...s, plan: { ...s.plan, ivs: s.plan.ivs.map((x, j) => (j === k ? { ...x, why: v } : x)) } })), 2, '이유')}
            {!ro && pl.ivs.length > 1 && <button type="button" className="pp-x" onClick={() => setSheet(s => ({ ...s, plan: { ...s.plan, ivs: s.plan.ivs.filter((_, j) => j !== k) } }))}>삭제</button>}
          </div>
        ))}
        {!ro && pl.ivs.length < 8 && <button type="button" className="pp-b" onClick={() => setSheet(s => ({ ...s, plan: { ...s.plan, ivs: [...s.plan.ivs, { text: '', why: '' }] } }))}>중재 추가</button>}
        {!own && !proc.locked && !rev && (
          <div className="pp-row"><button type="button" className="pp-b pri" onClick={() => attempt(2, submitPlan)}>진단과 계획 제출</button></div>
        )}
      </div>
    );
    if (step === 3) return (
      <div className="pp-sec">
        <h4>4. 수행</h4>
        <p className="pp-lead">계획을 제출하면 수행 정보가 열려요. 한 일을 시간 순서로 기록해요.</p>
        {Guide()}
        <h5>계획한 중재</h5>
        <ol className="pp-ol">{(proc.locked?.sheet.plan.ivs || sheet.plan.ivs).filter(i => i.text.trim()).map((i, k) => <li key={k}>{i.text}</li>)}</ol>
        {!own && (
          <>
            {!proc.locked && !rev && <p className="pp-mute">계획 제출 후 열려요.</p>}
            {(proc.locked || rev) && (
              <>
                <h5>수행 정보</h5>
                {shownSegs.filter(s => s.kind === 'do').map(s => <Seg key={s.id} s={s} />)}
                {!shownSegs.some(s => s.kind === 'do') && <p className="pp-mute">열린 정보 없음</p>}
                {nextSeg && !rev && <div className="pp-row"><button type="button" className="pp-b" onClick={() => setClock(dayOf(nextSeg.at))}>시간 경과 ({nextSeg.at}까지)</button><span className="pp-mute">현재 {clockHM}</span></div>}
              </>
            )}
          </>
        )}
        {!own && (proc.locked || rev) && (() => {
          const mine = studentMar(data.mar);
          if (!mine.length) return null;
          const line = (m: Record<string, string>) => `${m.name} ${m.dose || ''} ${m.route || ''} 투여함${m.note ? ` (${m.note})` : ''}`.replace(/\s+/g, ' ');
          return (
            <>
              <h5>차트에 기록한 투약</h5>
              {mine.map((m, k) => {
                const t = (m.time || '').slice(11, 16);
                const added = sheet.done.some(x => x.time === t && x.text.includes(m.name));
                return (
                  <div key={k} className="pp-ci">
                    <p><small>{t}</small>{m.name} {m.dose} {m.route}{m.slot ? `, ${m.slot}` : ''}</p>
                    {!frozen && !added && <button type="button" className="pp-b" onClick={() => setSheet(s => { const blank = s.done.findIndex(x => !x.text.trim() && !x.time); const row = { time: t, text: line(m) }; return { ...s, done: blank >= 0 ? s.done.map((y, j) => (j === blank ? row : y)) : s.done.length < 12 ? [...s.done, row] : s.done }; })}>수행 기록에 넣기</button>}
                  </div>
                );
              })}
            </>
          );
        })()}
        <h5>수행 기록</h5>
        {sheet.done.map((x, k) => (
          <div key={k} className="pp-dn">
            <input className="pp-in pp-time" type="time" value={x.time} readOnly={frozen} disabled={frozen} onChange={e => setSheet(s => ({ ...s, done: s.done.map((y, j) => (j === k ? { ...y, time: e.target.value } : y)) }))} />
            <textarea className={`pp-ta${B('수행: 수행 기록', !x.text.trim())}`} rows={2} value={x.text} readOnly={frozen} placeholder="수행한 내용" onChange={e => setSheet(s => ({ ...s, done: s.done.map((y, j) => (j === k ? { ...y, text: e.target.value } : y)) }))} />
            {!frozen && sheet.done.length > 1 && <button type="button" className="pp-x" onClick={() => setSheet(s => ({ ...s, done: s.done.filter((_, j) => j !== k) }))}>삭제</button>}
          </div>
        ))}
        {!frozen && sheet.done.length < 12 && <button type="button" className="pp-b" onClick={() => setSheet(s => ({ ...s, done: [...s.done, { time: '', text: '' }] }))}>수행 추가</button>}
      </div>
    );
    return (
      <div className="pp-sec">
        <h4>5. 평가</h4>
        <p className="pp-lead">처음 목표와 재평가 자료를 비교해서 달성 여부를 판단해요.</p>
        {Guide()}
        {!own && (
          <div className="pp-goal"><b>{rev ? '현재 목표' : '처음 목표'}</b>
            <p>{goalSheet.plan.goal || '(목표 없음)'}</p>
            <p className="pp-mute">{goalSheet.plan.indicator} {goalSheet.plan.target}, 평가 시각 {goalSheet.plan.evalAt || '-'}</p>
            {rev && proc.locked && <p className="pp-mute">처음 목표: {proc.locked.sheet.plan.goal}</p>}</div>
        )}
        {!own && shownSegs.filter(s => s.kind === 're').map(s => <Seg key={s.id} s={s} />)}
        {!own && !shownSegs.some(s => s.kind === 're') && <p className="pp-mute">열린 재평가 자료 없음</p>}
        {!own && nextSeg && !rev && <div className="pp-row"><button type="button" className="pp-b" onClick={() => setClock(dayOf(nextSeg.at))}>시간 경과 ({nextSeg.at}까지)</button><span className="pp-mute">현재 {clockHM}</span></div>}
        <label>목표 달성 여부</label>
        <div className={`pp-rad${B('평가: 달성 여부')}`}>{(['달성', '부분 달성', '미달성'] as const).map(j => <label key={j}><input type="radio" name="pj" disabled={frozen} checked={sheet.ev.judge === j} onChange={() => setSheet(s => ({ ...s, ev: { ...s.ev, judge: j } }))} />{j}</label>)}</div>
        <label>{own ? '재평가 자료와 판단 근거' : '판단 근거 (처음 목표와 재평가 자료를 비교해요)'}</label>
        {T(sheet.ev.basis, v => setSheet(s => ({ ...s, ev: { ...s.ev, basis: v } })), 4, '', '평가: 판단 근거')}
        <label>앞으로의 계획</label>
        {T(sheet.ev.later, v => setSheet(s => ({ ...s, ev: { ...s.ev, later: v } })), 3, '', '평가: 앞으로의 계획')}
        {!frozen && (
          <div className="pp-row">
            <button type="button" className="pp-b pri" onClick={() => attempt(4, rev ? submitRev : submitDraft)}>{post ? '제출' : rev ? '수정본 제출' : '초안 제출'}</button>
          </div>
        )}
      </div>
    );
  };

  const phaseLabel = post ? '사후 평가' : { work: '초안 작성', fb: '피드백', rev: '수정본 작성', end: '제출 완료' }[proc.phase];
  return (
    <>
      <style>{CSS}</style>
      {!open && !win && <button type="button" className="pp-tab" onClick={() => setOpen(true)}>간호과정</button>}
      {open && (
        <aside className={win ? 'pp pp-win' : 'pp'}>
          <div className="pp-h">
            <div><b>간호과정</b><span>{c ? c.title : ''}{!own && c ? `, ${c.name} ${c.age}/${c.sex}` : ''}</span></div>
            {!win && <button type="button" className="pp-x" onClick={() => setOpen(false)}>접기</button>}
          </div>
          <div className="pp-ph">{phaseLabel}{!post && <>{proc.ai ? ' | AI 피드백' : ''}</>}{c && !own ? <> | 현재 {clockHM}</> : null}</div>
          {(proc.phase === 'work' || rev) && (
            <nav className="pp-st">{STEPS.map((n, k) => (
              <button key={n} type="button" className={`${step === k ? 'on' : ''} ${step !== k && (k <= 2 && locked ? true : k < 4 && stepDone(k)) ? 'dn' : ''}`} onClick={() => goStep(k)}>{k + 1} {n}</button>
            ))}</nav>
          )}
          {(step > 0 || proc.locked || proc.phase !== 'work') && <div className="pp-sum">
            <div><em>진단</em><span>{(proc.locked?.sheet.dx.text || sheet.dx.text) || '-'}</span></div>
            <div><em>목표</em><span>{(proc.locked?.sheet.plan.goal || sheet.plan.goal) || '-'}{(proc.locked?.sheet.plan.evalAt || sheet.plan.evalAt) ? ` (${proc.locked?.sheet.plan.evalAt || sheet.plan.evalAt})` : ''}</span></div>
            <div><em>수행</em><span>{sheet.done.filter(x => x.text.trim()).length}건 기록</span></div>
          </div>}
          <div className="pp-body" ref={bodyRef}>{body()}</div>
          <div className="pp-f">
            <span className="pp-mute">{status === 'saving' ? '저장 중…' : status === 'error' ? '저장 실패' : proc.saved ? `임시 저장 ${hm(proc.saved)}` : '자동 저장됨'}</span>
            <button type="button" className="pp-b" disabled={frozen} onClick={save}>임시 저장</button>
            {(proc.phase === 'work' || rev) && <>
              <button type="button" className="pp-b" disabled={step === 0} onClick={() => goStep(step - 1)}>이전</button>
              <button type="button" className="pp-b pri" disabled={step === 4} onClick={() => goStep(step + 1)}>다음</button>
            </>}
          </div>
        </aside>
      )}
    </>
  );
}

function Summary({ s }: { s: Sheet }) {
  return (
    <div className="pp-sm">
      <p><b>진단</b> {s.dx.text}{s.dx.rel ? `, 관련 요인: ${s.dx.rel}` : ''}</p>
      <p><b>목표</b> {s.plan.goal} ({s.plan.indicator} {s.plan.target}, {s.plan.evalAt})</p>
      <p><b>중재</b> {s.plan.ivs.filter(i => i.text.trim()).map(i => i.text).join(' / ')}</p>
      <p><b>수행</b> {s.done.filter(x => x.text.trim()).map(x => `${x.time} ${x.text}`).join(' / ')}</p>
      <p><b>평가</b> {s.ev.judge}. {s.ev.basis}</p>
      <p><b>앞으로</b> {s.ev.later}</p>
    </div>
  );
}

function FbView({ fb }: { fb: NonNullable<Proc['fb']> }) {
  return (
    <div className="pp-fb">
      {fb.good && <><h4 className="pp-fbh">잘 연결된 부분</h4><p className="pp-fbg">{fb.good}</p></>}
      {fb.checks.length > 0 && <h4 className="pp-fbh">제안</h4>}
      {fb.checks.map((k, i) => (
        <div key={i} className="pp-fbi"><span className="pp-fbs">{i + 1}. {k.step}</span><p>{k.issue}</p><p className="pp-fbr"><b>제안</b>{k.recheck}</p>{k.ref && critOf(k.ref) && <p className="pp-fbb">기준: {critOf(k.ref)!.topic}</p>}</div>
      ))}
    </div>
  );
}

const CSS = `
.pp-tab{position:fixed;right:0;top:50%;z-index:70;transform:translateY(-50%);writing-mode:vertical-rl;padding:16px 9px;border:0;background:var(--primary);color:#fff;font-size:13px;font-weight:700;cursor:pointer;border-radius:12px 0 0 12px}
.pp{position:fixed;right:0;top:52px;bottom:0;z-index:70;width:min(440px,100vw);display:flex;flex-direction:column;background:#fff;border-left:1px solid #e5e8eb;font-size:14px;color:#191f28;box-sizing:border-box}
.pp *{box-sizing:border-box}
.pp-win{position:static;width:100%;max-width:none;flex:1;min-height:0;margin:0;border-left:0;display:grid;grid-template-columns:270px minmax(0,1fr);grid-template-rows:auto auto auto auto 1fr auto}
.pp-win>.pp-h,.pp-win>.pp-ph,.pp-win>.pp-st,.pp-win>.pp-sum{grid-column:1}
.pp-win>.pp-h{grid-row:1;padding:20px 20px 4px 24px}.pp-win>.pp-ph{grid-row:2;padding-left:24px}.pp-win>.pp-st{grid-row:3;flex-direction:column;padding:4px 20px 12px 24px}.pp-win>.pp-sum{grid-row:4;margin:0 20px 8px 24px}
.pp-win>.pp-st button{padding:11px 14px;text-align:left}
.pp-win>.pp-body{grid-column:2;grid-row:1/6;padding:24px 32px 20px;border-left:1px solid #f2f4f6}
.pp-win>.pp-f{grid-column:2;grid-row:6;padding:12px 32px 16px}
.pp-win-m{}
@media (max-width:760px){.pp-win{display:flex;flex-direction:column;overflow-y:auto}.pp-win>.pp-h{padding:14px 16px 4px}.pp-win>.pp-ph{padding:0 16px 8px}.pp-win>.pp-st{flex-direction:row;overflow-x:auto;padding:4px 16px 8px;scrollbar-width:none}.pp-win>.pp-st button{flex:0 0 auto;padding:9px 14px;text-align:center}.pp-win>.pp-sum{margin:0 16px 8px}.pp-win>.pp-body{border-left:0;border-top:1px solid #f2f4f6;padding:16px;overflow:visible;flex:none}.pp-win>.pp-f{position:sticky;bottom:0;background:#fff;border-top:1px solid #f2f4f6;padding:10px 16px calc(10px + env(safe-area-inset-bottom))}.pp-fbi{padding:16px}}
.pp-h{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:18px 20px 4px}
.pp-h div{display:flex;flex-direction:column;gap:3px;min-width:0}.pp-h b{font-size:20px;font-weight:800;letter-spacing:-.01em}.pp-h span{color:#6b7684;font-size:14px;overflow-wrap:anywhere}
.pp-h .pp-x{align-self:flex-start;text-decoration:none;color:#8b95a1;font-size:13px;padding:4px 0}
.pp-ph{padding:0 20px 12px;color:#8b95a1;font-size:12.5px}
.pp-st{display:flex;gap:6px;padding:0 20px 12px}
.pp-st button{flex:1;padding:9px 0;border:0;border-radius:12px;background:#f2f4f6;font-size:13.5px;font-weight:600;color:#6b7684;cursor:pointer;white-space:nowrap}
.pp-st button:hover{background:#e8ebef}
.pp-st button.dn{background:color-mix(in srgb,var(--primary) 12%,white);color:var(--primary)}
.pp-st button.on{background:var(--primary);color:#fff;font-weight:700}
.pp-nd{display:flex;justify-content:space-between;align-items:center;width:100%;padding:14px;border:2px solid transparent;border-radius:14px;background:#f2f4f6;font:inherit;font-size:15px;color:#8b95a1;text-align:left;cursor:pointer}
.pp-nd.on{color:#191f28;font-weight:700}.pp-nd span{font-size:13px;color:var(--primary);font-weight:700}
.pp-nl{margin-top:8px;padding:10px;border-radius:14px;background:#f7f8fa}
.pp-nlist{max-height:260px;overflow-y:auto;margin-top:8px}.pp-nlist b{display:block;margin:10px 4px 4px;font-size:12px;color:#8b95a1}
.pp-nlist button{display:block;width:100%;text-align:left;padding:10px 12px;border:0;border-radius:10px;background:none;font:inherit;font-size:14px;color:#333d4b;cursor:pointer}.pp-nlist button:hover{background:#eceff3}.pp-nlist button.on{color:var(--primary);font-weight:700}
.pp-lead{margin:0 0 12px;color:#4e5968;font-size:14px;line-height:1.55}
.pp-chips{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}
.pp-chips button{padding:7px 13px;border:0;border-radius:999px;background:#f2f4f6;color:#4e5968;font-size:13px;font-weight:600;cursor:pointer}
.pp-chips button.on{background:#191f28;color:#fff}
.pp-srcs{display:flex;flex-direction:column;gap:6px;max-height:300px;overflow-y:auto;margin-bottom:6px}
.pp-src{display:block;width:100%;text-align:left;padding:11px 14px;border:2px solid transparent;border-radius:14px;background:#f7f8fa;font:inherit;font-size:14px;line-height:1.5;color:#333d4b;cursor:pointer}
.pp-src small,.pp-ci small{display:block;font-size:12px;color:#8b95a1;margin-bottom:2px}
.pp-src:hover{background:#f2f4f6}.pp-src.on{border-color:var(--primary);background:color-mix(in srgb,var(--primary) 8%,white);color:#191f28}
.pp-sec .bad{outline:2px solid #f04452;outline-offset:-2px;border-radius:14px}.pp-grp{border-radius:14px}.pp-cited{margin:14px 0 4px}.pp-cited>b{display:block;font-size:15px;font-weight:800;margin-bottom:6px}
.pp-ci{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid #f2f4f6}.pp-ci p{margin:0;font-size:14px;line-height:1.5;min-width:0;overflow-wrap:anywhere}
.pp-seg2{display:flex;flex:none;background:#f2f4f6;border-radius:10px;padding:2px}.pp-seg2 button{border:0;background:none;padding:5px 9px;border-radius:8px;font-size:12px;font-weight:600;color:#6b7684;cursor:pointer}.pp-seg2 button.on{background:#fff;color:#191f28}
.pp-sum{margin:0 20px 8px;padding:12px 14px;border-radius:14px;background:#f2f4f6;display:flex;flex-direction:column;gap:4px;font-size:13px}
.pp-sum div{display:flex;gap:10px}.pp-sum em{flex:none;width:30px;font-style:normal;color:#8b95a1}.pp-sum span{min-width:0;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pp-body{flex:1;min-height:0;overflow-y:auto;padding:8px 20px 20px}
.pp-gd{margin:0 0 12px;padding:10px 14px;border-radius:14px;background:#f2f4f6}.pp-gd summary{cursor:pointer;color:#4e5968;font-size:13px;font-weight:600}.pp-gd ul{margin:8px 0 2px;padding-left:18px}.pp-gd li{margin:4px 0;line-height:1.6;color:#333d4b}
.pp-sec h4{margin:4px 0 10px;font-size:22px;font-weight:800;letter-spacing:-.02em}.pp-sec h5{margin:20px 0 8px;font-size:15px;font-weight:700}
.pp-sec label{display:block;margin:18px 0 6px;font-weight:700;font-size:14px;color:#333d4b}
.pp-sec label.pp-chk{display:flex;gap:12px;align-items:flex-start;font-weight:400;margin:8px 0;padding:13px 14px;border-radius:14px;background:#f7f8fa;cursor:pointer;line-height:1.5;font-size:14px;color:#333d4b}
.pp-chk input{appearance:none;-webkit-appearance:none;flex:none;width:20px;height:20px;margin:1px 0 0;border-radius:50%;border:2px solid #cfd5dc;background:#fff;display:grid;place-content:center}
.pp-chk input:checked{background:var(--primary);border-color:var(--primary)}
.pp-chk input:checked::after{content:'';width:5px;height:9px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(45deg) translate(-1px,-1px)}
.pp-chk:has(input:checked){background:color-mix(in srgb,var(--primary) 9%,white);color:#191f28}
.pp-chk span{min-width:0;overflow-wrap:anywhere}
.pp-grp{margin-top:14px}.pp-grp>b{display:block;padding:0 2px 2px;font-size:15px;font-weight:800;color:#191f28}
.pp-ta,.pp-in{width:100%;padding:13px 14px;border:2px solid transparent;border-radius:14px;font:inherit;line-height:1.55;background:#f2f4f6;color:inherit;resize:vertical;outline:none}
.pp-ta:focus,.pp-in:focus{border-color:var(--primary);background:#fff}
.pp-ta:read-only,.pp-in:read-only{background:#f7f8fa;color:#4e5968}
.pp-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pp-time{width:130px}
.pp-iv,.pp-dn{display:flex;flex-direction:column;gap:8px;margin:10px 0;padding:14px;border-radius:16px;background:#f7f8fa}
.pp-iv .pp-ta,.pp-dn .pp-ta,.pp-dn .pp-in{background:#fff}
.pp-b{padding:10px 16px;border:0;background:#e8ebef;color:#333d4b;border-radius:12px;font-size:14px;font-weight:700;cursor:pointer}
.pp-b.pri{background:var(--primary);color:#fff}.pp-b:disabled{opacity:.4;cursor:default}
.pp-x{align-self:flex-end;border:0;background:none;color:#8b95a1;font-size:13px;cursor:pointer;text-decoration:underline}
.pp-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:16px}
.pp-mute{color:#8b95a1;font-size:13px;margin:6px 0}
.pp-seg{margin:10px 0;padding:14px;border-radius:16px;background:#f7f8fa}.pp-seg b{display:block;margin-bottom:4px}.pp-seg p{margin:4px 0;overflow-wrap:anywhere;line-height:1.6}
.pp-goal{margin:6px 0 12px;padding:14px;border-radius:16px;background:#f2f4f6}.pp-goal p{margin:4px 0;overflow-wrap:anywhere}
.pp-rad{display:flex;gap:8px}.pp-rad label{flex:1;font-weight:700;display:flex;gap:6px;align-items:center;justify-content:center;margin:0;padding:12px 4px;border-radius:12px;background:#f2f4f6;cursor:pointer;font-size:14px}
.pp-rad label:has(input:checked){background:var(--primary);color:#fff}.pp-rad input{display:none}
.pp-ol{margin:4px 0;padding-left:20px}.pp-ol li{margin:4px 0;overflow-wrap:anywhere;line-height:1.55}
.pp-fb{margin:0;font-size:15px}.pp-fb p{margin:0;overflow-wrap:anywhere;line-height:1.75;word-break:keep-all}.pp-ned{display:flex;gap:6px;margin-top:8px}.pp-ned button{border:0;border-radius:999px;padding:6px 12px;background:#f2f4f6;color:#6b7684;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}.pp-ned button.on{background:var(--primary);color:#fff}.pp-nlist small{display:block;margin-top:2px;font-size:12px;font-weight:400;color:#8b95a1}.pp-fbh{margin:22px 0 10px;font-size:13px;font-weight:700;color:#6b7684;letter-spacing:0}.pp-fbh:first-child{margin-top:0}.pp-fbg{color:#191f28}.pp-fbi{margin:0 0 12px;padding:18px 20px;border-radius:16px;background:#f7f8fa}.pp-fbs{display:block;margin-bottom:8px;font-size:13px;font-weight:700;color:var(--primary)}.pp-fbi p{color:#191f28}.pp-fbi .pp-fbr{margin-top:12px;padding-top:12px;border-top:1px solid #e5e8eb;color:#4e5968;font-size:14.5px}.pp-fbb{margin:10px 0 0!important;font-size:12.5px!important;color:#8b95a1!important}.pp-fbr b{display:block;margin-bottom:2px;font-size:12.5px;color:#6b7684}
.pp-sm p{margin:6px 0;overflow-wrap:anywhere;line-height:1.6}
.pp-f{display:flex;align-items:center;gap:8px;padding:12px 20px 16px;border-top:1px solid #f2f4f6}.pp-f .pp-mute{flex:1;margin:0;font-size:12px}
`;
