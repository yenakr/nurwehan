'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChartData } from '../types';
import { vnow, parseV } from '../vclock';
import { STEPS, copySheet, type Proc, type Sheet } from './proc';
import { caseOf, dayOf, injectSeg } from './cases';


// 단계별 학습 안내 (사례와 다른 주제로 예를 든다. 사후 평가에서는 보여 주지 않는다)
const GUIDE: { t: string; pts: string[]; eg?: string }[] = [
  { t: '사정이란', pts: [
    '환자의 상태를 파악하려고 자료를 모으고 정리하는 단계예요. 면담, 관찰, 측정, 기록 확인으로 모아요.',
    '주관적 자료는 환자가 말한 것, 객관적 자료는 측정하거나 관찰한 것이에요.',
    '자료는 해석을 붙이지 않고 있는 그대로 써요. "불안해 보임"보다 "손을 떨고 맥박 110회/분"처럼 써요.',
    '모든 자료가 필요하지는 않아요. 서로 연결되는 단서끼리 묶어 보면 어떤 문제를 가리키는지 보여요.'] },
  { t: '간호진단이란', pts: [
    '간호사가 독자적으로 다루는 건강문제에 대한 판단이에요. 의학적 진단(병명)과 달라요.',
    '보통 문제, 관련 요인(원인), 증상과 징후(근거) 세 부분으로 써요.',
    '우선순위는 생명과 안전에 대한 위협, 환자가 가장 힘들어하는 문제, 지금 간호로 달라질 수 있는 문제 순으로 살펴요.',
    '진단은 사정 자료로 뒷받침되어야 해요. 근거 자료가 몇 개 있는지, 서로 일관되는지 확인해요.'],
    eg: '다른 주제의 예: 낙상 위험성, 관련 요인 약물로 인한 어지러움, 근거 자료 야간에 화장실 갈 때 휘청거림' },
  { t: '계획이란', pts: [
    '목표는 간호사가 할 일이 아니라 환자에게 나타날 변화로 써요. "환자는 ~한다"의 형태예요.',
    '좋은 목표는 측정할 수 있어요. 무엇을(지표), 어느 수준까지(목표 수준), 언제까지(평가 시각) 정해요.',
    '중재는 진단의 원인에 맞고 목표를 이루는 데 도움이 되어야 해요. 왜 이 중재인지 이유를 함께 써요.',
    '중재에는 간호사가 스스로 하는 것, 처방에 따르는 것, 다른 팀과 함께하는 것이 있어요. 처방이 필요한 것은 처방 범위 안에서만 계획해요.'],
    eg: '다른 주제의 예: 변비 환자의 목표 "환자는 3일 안에 하루 1회 부드러운 변을 본다" (지표 배변 횟수와 변의 상태, 수준 하루 1회, 시각 3일 뒤)' },
  { t: '수행이란', pts: [
    '계획한 중재를 실제로 하는 단계예요. 계획한 것과 실제로 한 것은 달라질 수 있어서 따로 적어요.',
    '시각, 한 일, 환자의 반응을 함께 써요. 한 일만 쓰고 반응을 빼지 않아요.',
    '투약 전에는 환자와 처방, 약을 확인해요. 계획과 다르게 했다면 이유를 적어요.',
    '이 사례에서는 시간이 지나면 시나리오에서 실제로 수행된 간호가 열려요. 열린 정보를 보고 한 일을 기록해요.'] },
  { t: '평가란', pts: [
    '목표를 이루었는지 판단하는 단계예요. 처음 세운 목표를 바꾸지 않고, 재평가 자료와 비교해요.',
    '평가 시각에 가장 가까운 자료를 찾아 목표 수준과 견주어 보고, 달성, 부분 달성, 미달성으로 나눠요.',
    '판단 근거에는 어떤 자료가 어떤 수준이었는지 숫자와 함께 써요.',
    '달성하지 못했다면 사정, 진단, 목표, 중재 중 어디를 다시 볼지 생각해요. 앞으로의 계획은 유지, 수정, 종결 중 하나와 그 이유를 써요.'] },
];

const nowIso = () => new Date().toISOString();
const hm = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// 간호과정 연습: 오른쪽에 붙는 작업 창. 단계, 환자 자료, 내가 쓴 내용을 한 화면에서 본다.
export default function ProcPanel({ data, setData, setClock, id, status }: { data: ChartData; setData: (f: (d: ChartData) => ChartData) => void; setClock: (v: string) => void; id: string; status: 'saved' | 'saving' | 'error' }) {
  const proc = data.proc as Proc;
  const c = caseOf(proc.key);
  const [open, setOpen] = useState(true);
  const [tick, setTick] = useState(0);
  const [fbBusy, setFbBusy] = useState(false);
  const [fbErr, setFbErr] = useState('');
  const asked = useRef(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 5000); return () => clearInterval(t); }, []);
  const upd = (fn: (p: Proc) => Proc) => setData(d => (d.proc ? { ...d, proc: fn(d.proc) } : d));
  const rev = proc.phase === 'rev';
  const sheet: Sheet = rev && proc.rev ? proc.rev.sheet : proc.work;
  const setSheet = (fn: (s: Sheet) => Sheet) => upd(p => (p.phase === 'rev' && p.rev ? { ...p, rev: { ...p.rev, sheet: fn(p.rev.sheet) } } : { ...p, work: fn(p.work) }));
  const post = proc.post;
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
  const picked = items.filter(i => sheet.assess.picks.includes(i.id));
  const goalSheet = proc.locked?.sheet.plan && !rev ? proc.locked.sheet : sheet; // 평가는 처음 세운 목표와 비교한다

  // 단계별로 빠진 곳
  const miss = (s: Sheet, upto: number): string[] => {
    const m: string[] = [];
    if (upto >= 0 && !(post ? s.assess.caseText.trim() : s.assess.picks.length)) m.push(post ? '사정: 사례 자료' : '사정: 자료 선택');
    if (upto >= 0 && !(s.assess.subj.trim() || s.assess.obj.trim())) m.push('사정: 자료 기록');
    if (upto >= 1 && !s.dx.text.trim()) m.push('진단: 간호진단');
    if (upto >= 1 && !(post ? s.dx.note.trim() : s.dx.basis.length)) m.push('진단: 근거 자료');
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
  const stepDone = (k: number) => miss(sheet, k).filter(x => x.startsWith(STEPS[k])).length === 0;

  const goStep = (k: number) => { upd(p => ({ ...p, step: k })); bodyRef.current?.scrollTo({ top: 0 }); };
  const submitPlan = () => {
    if (!confirm('진단과 목표, 계획을 제출할까요?\n제출하면 이 내용은 고칠 수 없고, 시간이 지나면서 수행과 재평가 자료가 열려요.')) return;
    upd(p => ({ ...p, locked: { at: nowIso(), sheet: copySheet(p.work) }, step: 3 }));
    bodyRef.current?.scrollTo({ top: 0 });
  };
  const submitDraft = () => {
    const m = miss(sheet, 4);
    if (m.length) return;
    if (!confirm(post ? '제출할까요? 제출한 뒤에는 고칠 수 없어요.' : '초안을 제출할까요?\n제출한 뒤에는 초안을 고칠 수 없어요.')) return;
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
      else setFbErr(j.error === 'limit' ? '오늘 피드백 횟수를 모두 썼어요.' : j.error === 'phi' ? '개인정보로 보이는 내용이 있어 요청하지 못했어요. 이름, 번호 등을 지우고 초안을 다시 제출할 수 없으니 교수님께 문의해 주세요.' : '피드백을 불러오지 못했어요.');
    } catch { setFbErr('피드백을 불러오지 못했어요.'); }
    setFbBusy(false);
  };
  useEffect(() => {
    if (proc.phase === 'fb' && proc.ai && proc.draft && !proc.fb && !asked.current) { asked.current = true; askFb(); }
  }, [proc.phase, proc.ai, proc.fb]); // eslint-disable-line react-hooks/exhaustive-deps
  const startRev = () => { upd(p => ({ ...p, phase: 'rev', step: 0, rev: { sheet: copySheet((p.draft as NonNullable<Proc['draft']>).sheet) } })); bodyRef.current?.scrollTo({ top: 0 }); };
  const submitRev = () => {
    if (miss(sheet, 4).length) return;
    if (!confirm('수정본을 제출할까요? 제출한 뒤에는 고칠 수 없어요.')) return;
    upd(p => (p.rev ? { ...p, phase: 'end', rev: { ...p.rev, at: nowIso() } } : p));
  };
  const save = () => upd(p => ({ ...p, saved: nowIso() }));

  const T = (v: string, f: (s: string) => void, rows = 3, ph = '') => <textarea className="pp-ta" rows={rows} value={v} placeholder={ph} readOnly={ro} onChange={e => f(e.target.value)} />;
  const I = (v: string, f: (s: string) => void, ph = '') => <input className="pp-in" value={v} placeholder={ph} readOnly={ro} onChange={e => f(e.target.value)} />;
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
        <h4>초안을 제출했어요</h4>
        {proc.ai ? (
          <>
            {fbBusy && <p className="pp-mute">피드백을 만드는 중이에요. 잠시만 기다려 주세요.</p>}
            {fbErr && <p className="pp-mute">{fbErr}</p>}
            {fbErr && !fbBusy && <button type="button" className="pp-b" onClick={askFb}>다시 불러오기</button>}
            {proc.fb && <FbView fb={proc.fb} />}
          </>
        ) : <p className="pp-mute">초안을 다시 읽어 보고, 고칠 곳이 있는지 확인해 보세요.</p>}
        <div className="pp-row"><button type="button" className="pp-b pri" disabled={fbBusy} onClick={startRev}>수정 시작</button></div>
      </div>
    );
    if (proc.phase === 'end') return (
      <div className="pp-sec">
        <h4>{post ? '제출했어요' : '수정본까지 제출했어요'}</h4>
        <p className="pp-mute">제출한 내용은 고칠 수 없어요. 아래에서 다시 볼 수 있어요.</p>
        {proc.fb && <><h5>AI 피드백</h5><FbView fb={proc.fb} /></>}
        <h5>{post ? '제출한 내용' : '처음 목표'}</h5>
        <Summary s={proc.locked?.sheet || proc.draft?.sheet || sheet} />
        {!post && proc.rev && <><h5>수정본</h5><Summary s={proc.rev.sheet} /></>}
      </div>
    );
    if (step === 0) return (
      <div className="pp-sec">
        <h4>1. 사정</h4>
        {Guide()}
        {post ? (
          <>
            <label>사례 자료 (환자 정보와 사정 자료)</label>
            {T(a.caseText, v => setSheet(s => ({ ...s, assess: { ...s.assess, caseText: v } })), 6, '직접 정한 환자와 자료를 써요')}
          </>
        ) : (
          <>
            <p className="pp-mute">환자 기록에서 간호문제와 관련 있다고 생각하는 자료를 골라요.</p>
            {(['주관적', '객관적'] as const).map(g => (
              <div key={g} className="pp-grp"><b>{g} 자료</b>
                {items.filter(i => i.g === g).map(i => (
                  <label key={i.id} className="pp-chk"><input type="checkbox" disabled={ro} checked={a.picks.includes(i.id)} onChange={() => setSheet(s => ({ ...s, assess: { ...s.assess, picks: flip(s.assess.picks, i.id) } }))} /><span>{i.text}</span></label>
                ))}
              </div>
            ))}
          </>
        )}
        <label>주관적 자료 기록</label>
        {T(a.subj, v => setSheet(s => ({ ...s, assess: { ...s.assess, subj: v } })), 3, '환자가 말한 내용')}
        <label>객관적 자료 기록</label>
        {T(a.obj, v => setSheet(s => ({ ...s, assess: { ...s.assess, obj: v } })), 3, '측정, 관찰한 내용')}
      </div>
    );
    if (step === 1) return (
      <div className="pp-sec">
        <h4>2. 진단</h4>
        {Guide()}
        <label>우선순위 간호진단 1개</label>
        {I(dx.text, v => setSheet(s => ({ ...s, dx: { ...s.dx, text: v } })), '예: 급성 통증')}
        {!post && (
          <>
            <label>이 진단의 근거가 된 사정 자료</label>
            {picked.length ? picked.map(i => (
              <label key={i.id} className="pp-chk"><input type="checkbox" disabled={ro} checked={dx.basis.includes(i.id)} onChange={() => setSheet(s => ({ ...s, dx: { ...s.dx, basis: flip(s.dx.basis, i.id) } }))} /><span>{i.text}</span></label>
            )) : <p className="pp-mute">사정 단계에서 고른 자료가 여기에 나와요.</p>}
          </>
        )}
        <label>{post ? '근거가 되는 자료와 설명' : '근거 설명 (선택)'}</label>
        {T(dx.note, v => setSheet(s => ({ ...s, dx: { ...s.dx, note: v } })), 3)}
      </div>
    );
    if (step === 2) return (
      <div className="pp-sec">
        <h4>3. 계획</h4>
        {Guide()}
        <label>환자 목표</label>
        {T(pl.goal, v => setSheet(s => ({ ...s, plan: { ...s.plan, goal: v } })), 2, '환자가 어떤 상태가 되는 것이 목표인가요')}
        <div className="pp-two">
          <div><label>측정 지표</label>{I(pl.indicator, v => setSheet(s => ({ ...s, plan: { ...s.plan, indicator: v } })), '예: 통증 점수')}</div>
          <div><label>목표 수준</label>{I(pl.target, v => setSheet(s => ({ ...s, plan: { ...s.plan, target: v } })), '예: 3점 이하')}</div>
        </div>
        <label>평가 시각</label>
        <input className="pp-in pp-time" type="time" value={pl.evalAt} readOnly={ro} disabled={ro} onChange={e => setSheet(s => ({ ...s, plan: { ...s.plan, evalAt: e.target.value } }))} />
        <label>간호중재 (진단과 목표에 연결해서 써요)</label>
        {pl.ivs.map((iv, k) => (
          <div key={k} className="pp-iv">
            {T(iv.text, v => setSheet(s => ({ ...s, plan: { ...s.plan, ivs: s.plan.ivs.map((x, j) => (j === k ? { ...x, text: v } : x)) } })), 2, '중재 내용')}
            {T(iv.why, v => setSheet(s => ({ ...s, plan: { ...s.plan, ivs: s.plan.ivs.map((x, j) => (j === k ? { ...x, why: v } : x)) } })), 2, '이 중재가 목표에 어떻게 도움이 되나요')}
            {!ro && pl.ivs.length > 1 && <button type="button" className="pp-x" onClick={() => setSheet(s => ({ ...s, plan: { ...s.plan, ivs: s.plan.ivs.filter((_, j) => j !== k) } }))}>삭제</button>}
          </div>
        ))}
        {!ro && pl.ivs.length < 8 && <button type="button" className="pp-b" onClick={() => setSheet(s => ({ ...s, plan: { ...s.plan, ivs: [...s.plan.ivs, { text: '', why: '' }] } }))}>중재 추가</button>}
        {!post && !proc.locked && !rev && (
          <div className="pp-row"><button type="button" className="pp-b pri" disabled={miss(sheet, 2).length > 0} onClick={submitPlan}>진단과 계획 제출</button>
            {miss(sheet, 2).length > 0 && <span className="pp-mute">빠진 곳: {miss(sheet, 2).join(', ')}</span>}</div>
        )}
      </div>
    );
    if (step === 3) return (
      <div className="pp-sec">
        <h4>4. 수행</h4>
        {Guide()}
        <h5>계획한 중재</h5>
        <ol className="pp-ol">{(proc.locked?.sheet.plan.ivs || sheet.plan.ivs).filter(i => i.text.trim()).map((i, k) => <li key={k}>{i.text}</li>)}</ol>
        {!post && (
          <>
            {!proc.locked && !rev && <p className="pp-mute">진단과 계획을 제출하면 시간이 지나며 수행 정보가 열려요.</p>}
            {(proc.locked || rev) && (
              <>
                <h5>시나리오에서 수행된 간호</h5>
                {shownSegs.filter(s => s.kind === 'do').map(s => <Seg key={s.id} s={s} />)}
                {!shownSegs.some(s => s.kind === 'do') && <p className="pp-mute">아직 열린 수행 정보가 없어요.</p>}
                {nextSeg && !rev && <div className="pp-row"><button type="button" className="pp-b" onClick={() => setClock(dayOf(nextSeg.at))}>시간 경과 ({nextSeg.at}까지)</button><span className="pp-mute">현재 {clockHM}</span></div>}
              </>
            )}
          </>
        )}
        <h5>실제 수행한 간호 기록</h5>
        {sheet.done.map((x, k) => (
          <div key={k} className="pp-dn">
            <input className="pp-in pp-time" type="time" value={x.time} readOnly={frozen} disabled={frozen} onChange={e => setSheet(s => ({ ...s, done: s.done.map((y, j) => (j === k ? { ...y, time: e.target.value } : y)) }))} />
            <textarea className="pp-ta" rows={2} value={x.text} readOnly={frozen} placeholder="수행한 내용" onChange={e => setSheet(s => ({ ...s, done: s.done.map((y, j) => (j === k ? { ...y, text: e.target.value } : y)) }))} />
            {!frozen && sheet.done.length > 1 && <button type="button" className="pp-x" onClick={() => setSheet(s => ({ ...s, done: s.done.filter((_, j) => j !== k) }))}>삭제</button>}
          </div>
        ))}
        {!frozen && sheet.done.length < 12 && <button type="button" className="pp-b" onClick={() => setSheet(s => ({ ...s, done: [...s.done, { time: '', text: '' }] }))}>수행 추가</button>}
      </div>
    );
    return (
      <div className="pp-sec">
        <h4>5. 평가</h4>
        {Guide()}
        {!post && (
          <div className="pp-goal"><b>{rev ? '현재 목표' : '처음 세운 목표'}</b>
            <p>{goalSheet.plan.goal || '(목표 없음)'}</p>
            <p className="pp-mute">{goalSheet.plan.indicator} {goalSheet.plan.target}, 평가 시각 {goalSheet.plan.evalAt || '-'}</p>
            {rev && proc.locked && <p className="pp-mute">처음 목표: {proc.locked.sheet.plan.goal}</p>}</div>
        )}
        {!post && shownSegs.filter(s => s.kind === 're').map(s => <Seg key={s.id} s={s} />)}
        {!post && !shownSegs.some(s => s.kind === 're') && <p className="pp-mute">재평가 자료는 시간이 지나면 열려요. 수행 단계에서 시간을 보내 보세요.</p>}
        {!post && nextSeg && !rev && <div className="pp-row"><button type="button" className="pp-b" onClick={() => setClock(dayOf(nextSeg.at))}>시간 경과 ({nextSeg.at}까지)</button><span className="pp-mute">현재 {clockHM}</span></div>}
        <label>목표 달성 여부</label>
        <div className="pp-rad">{(['달성', '부분 달성', '미달성'] as const).map(j => <label key={j}><input type="radio" name="pj" disabled={frozen} checked={sheet.ev.judge === j} onChange={() => setSheet(s => ({ ...s, ev: { ...s.ev, judge: j } }))} />{j}</label>)}</div>
        <label>{post ? '재평가 자료와 판단 근거' : '판단 근거 (처음 목표와 재평가 자료를 비교해요)'}</label>
        {T(sheet.ev.basis, v => setSheet(s => ({ ...s, ev: { ...s.ev, basis: v } })), 4)}
        <label>앞으로의 계획 (유지, 수정, 종결과 이유)</label>
        {T(sheet.ev.later, v => setSheet(s => ({ ...s, ev: { ...s.ev, later: v } })), 3)}
        {!frozen && (
          <div className="pp-row">
            <button type="button" className="pp-b pri" disabled={miss(sheet, 4).length > 0} onClick={rev ? submitRev : submitDraft}>{post ? '제출' : rev ? '수정본 제출' : '초안 제출'}</button>
            {miss(sheet, 4).length > 0 && <span className="pp-mute">빠진 곳: {miss(sheet, 4).join(', ')}</span>}
          </div>
        )}
      </div>
    );
  };

  const phaseLabel = post ? '사후 평가' : { work: '초안 작성', fb: '초안 제출 완료', rev: '수정본 작성', end: '제출 완료' }[proc.phase];
  return (
    <>
      <style>{CSS}</style>
      {!open && <button type="button" className="pp-tab" onClick={() => setOpen(true)}>간호과정</button>}
      {open && (
        <aside className="pp">
          <div className="pp-h">
            <div><b>간호과정 연습</b><span>{c ? c.title : ''}{!post && c ? `, ${c.name} ${c.age}/${c.sex}` : ''}</span></div>
            <button type="button" className="pp-x" onClick={() => setOpen(false)}>접기</button>
          </div>
          <div className="pp-ph">{phaseLabel}{!post && <> | AI 피드백 {proc.ai ? '사용' : '사용 안 함'}</>}{c && !post ? <> | 현재 {clockHM}</> : null}</div>
          {(proc.phase === 'work' || rev) && (
            <nav className="pp-st">{STEPS.map((n, k) => (
              <button key={n} type="button" className={step === k ? 'on' : ''} onClick={() => goStep(k)}>{k + 1} {n}{k <= 2 && locked ? ' (제출)' : k < 4 && stepDone(k) ? ' ✓' : ''}</button>
            ))}</nav>
          )}
          <div className="pp-sum">
            <div><em>진단</em><span>{(proc.locked?.sheet.dx.text || sheet.dx.text) || '-'}</span></div>
            <div><em>목표</em><span>{(proc.locked?.sheet.plan.goal || sheet.plan.goal) || '-'}{(proc.locked?.sheet.plan.evalAt || sheet.plan.evalAt) ? ` (${proc.locked?.sheet.plan.evalAt || sheet.plan.evalAt})` : ''}</span></div>
            <div><em>수행</em><span>{sheet.done.filter(x => x.text.trim()).length}건 기록</span></div>
          </div>
          <div className="pp-body" ref={bodyRef}>{body()}</div>
          <div className="pp-f">
            <span className="pp-mute">{status === 'saving' ? '저장 중…' : status === 'error' ? '저장 실패' : proc.saved ? `임시 저장 ${hm(proc.saved)}` : '자동 저장됨'}</span>
            <button type="button" className="pp-b" disabled={frozen} onClick={save}>임시 저장</button>
            {(proc.phase === 'work' || rev) && <>
              <button type="button" className="pp-b" disabled={step === 0} onClick={() => goStep(step - 1)}>이전</button>
              <button type="button" className="pp-b" disabled={step === 4} onClick={() => goStep(step + 1)}>다음</button>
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
      <p><b>진단</b> {s.dx.text}</p>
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
      {fb.good && <><b>잘 연결한 부분</b><p>{fb.good}</p></>}
      {fb.checks.length > 0 && <b>다시 확인할 부분</b>}
      {fb.checks.map((k, i) => (
        <div key={i} className="pp-fbi"><p><b>{i + 1}. {k.step}</b> {k.issue}</p><p className="pp-mute">다시 확인: {k.recheck}</p></div>
      ))}
      <p className="pp-mute">학습을 돕는 참고 의견이에요. 점수나 정답이 아니에요.</p>
    </div>
  );
}

const CSS = `
.pp-tab{position:fixed;right:0;top:50%;z-index:70;transform:translateY(-50%);writing-mode:vertical-rl;padding:14px 7px;border:1px solid var(--primary);border-right:0;background:var(--primary);color:#fff;font-size:13px;cursor:pointer;border-radius:4px 0 0 4px}
.pp{position:fixed;right:0;top:52px;bottom:0;z-index:70;width:min(430px,100vw);display:flex;flex-direction:column;background:var(--background,#fff);border-left:1px solid var(--border,#ccc);font-size:13px;color:var(--text,#222);box-sizing:border-box}
.pp *{box-sizing:border-box}
.pp-h{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:10px 12px 6px;border-bottom:1px solid var(--border,#ccc)}
.pp-h div{display:flex;flex-direction:column;gap:2px;min-width:0}.pp-h b{font-size:14px}.pp-h span{color:var(--sub-text);overflow-wrap:anywhere}
.pp-ph{padding:5px 12px;color:var(--sub-text);font-size:12px;border-bottom:1px solid var(--border,#ccc)}
.pp-st{display:flex;border-bottom:1px solid var(--border,#ccc)}
.pp-st button{flex:1;padding:8px 2px;border:0;border-bottom:2px solid transparent;background:none;font-size:12px;color:var(--sub-text);cursor:pointer;white-space:nowrap}
.pp-st button.on{color:var(--primary);border-bottom-color:var(--primary);font-weight:700}
.pp-sum{padding:6px 12px;border-bottom:1px solid var(--border,#ccc);display:flex;flex-direction:column;gap:2px}
.pp-sum div{display:flex;gap:8px}.pp-sum em{flex:none;width:30px;font-style:normal;color:var(--sub-text)}.pp-sum span{min-width:0;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pp-body{flex:1;min-height:0;overflow-y:auto;padding:10px 12px}
.pp-gd{margin:0 0 8px;padding:4px 8px;border:1px solid var(--border,#ccc);border-radius:3px}.pp-gd summary{cursor:pointer;color:var(--primary);font-size:12px}.pp-gd ul{margin:6px 0 4px;padding-left:18px}.pp-gd li{margin:3px 0;line-height:1.55}
.pp-sec h4{margin:0 0 8px;font-size:14px}.pp-sec h5{margin:14px 0 4px;font-size:13px}
.pp-sec label{display:block;margin:10px 0 3px;font-weight:600}
.pp-sec label.pp-chk{display:flex;gap:6px;align-items:flex-start;font-weight:400;margin:4px 0}.pp-chk input{margin-top:2px;flex:none}.pp-chk span{min-width:0;overflow-wrap:anywhere}
.pp-grp{margin-top:8px}.pp-grp>b{display:block;padding-bottom:3px;border-bottom:1px solid var(--border,#ccc)}
.pp-ta,.pp-in{width:100%;padding:6px 8px;border:1px solid var(--border,#bbb);border-radius:3px;font:inherit;background:var(--background,#fff);color:inherit;resize:vertical}
.pp-ta:read-only,.pp-in:read-only{background:var(--muted-background,#f5f5f5)}
.pp-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pp-time{width:120px}
.pp-iv,.pp-dn{display:flex;flex-direction:column;gap:4px;margin:6px 0;padding-bottom:8px;border-bottom:1px dotted var(--border,#ccc)}
.pp-dn .pp-time{width:110px}
.pp-b{padding:5px 10px;border:1px solid var(--border,#aaa);background:var(--background,#fff);color:inherit;border-radius:3px;font-size:12px;cursor:pointer}
.pp-b.pri{background:var(--primary);border-color:var(--primary);color:#fff}.pp-b:disabled{opacity:.45;cursor:default}
.pp-x{align-self:flex-end;border:0;background:none;color:var(--sub-text);font-size:12px;cursor:pointer;text-decoration:underline}
.pp-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}
.pp-mute{color:var(--sub-text);font-size:12px;margin:4px 0}
.pp-seg{margin:6px 0;padding:6px 8px;border:1px solid var(--border,#ccc);border-radius:3px}.pp-seg p{margin:3px 0;overflow-wrap:anywhere}
.pp-goal{margin:4px 0 8px;padding:6px 8px;border:1px solid var(--primary);border-radius:3px}.pp-goal p{margin:3px 0;overflow-wrap:anywhere}
.pp-rad{display:flex;gap:14px}.pp-rad label{font-weight:400;display:flex;gap:4px;align-items:center;margin:2px 0}
.pp-ol{margin:4px 0;padding-left:20px}.pp-ol li{margin:2px 0;overflow-wrap:anywhere}
.pp-fb{margin:8px 0}.pp-fb p{margin:4px 0;overflow-wrap:anywhere;line-height:1.55}.pp-fbi{margin:6px 0;padding-top:6px;border-top:1px dotted var(--border,#ccc)}
.pp-sm p{margin:4px 0;overflow-wrap:anywhere;line-height:1.5}
.pp-f{display:flex;align-items:center;gap:6px;padding:8px 12px;border-top:1px solid var(--border,#ccc)}.pp-f .pp-mute{flex:1;margin:0}
`;
