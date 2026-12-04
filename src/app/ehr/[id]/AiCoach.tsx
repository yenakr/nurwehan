'use client';

import { useEffect, useState } from 'react';
import AiMark from '@/components/AiMark';
import type { ChartData } from '../types';

type Ev = { text: string; src?: string };
type Sg = { text: string; why?: string; src?: string };
type Res = { suggest?: Sg[]; found?: Ev[]; missing?: string[]; goal?: string; measured?: Ev[]; question?: string; comment?: string };
type Turn = { kind: 'dx' | 'eval' | 'plan'; dx: string; res: Res | null; raw: string; ans: string; comment: string };

// 간호과정 도우미: 간호과정 진단 근거와 목표 평가를 차트 수치로 되짚어 주는 접이식 시트. EHR 기록과 구분되도록 따로 둔다.
export default function AiCoach({ id, data, left: left0, fb, fbBusy, fbLeft, onFull, onFbClose }: { id: string; data: ChartData; left: number; fb: string; fbBusy: boolean; fbLeft: number; onFull: () => void; onFbClose: () => void }) {
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [ans, setAns] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [left, setLeft] = useState(left0);
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [open]);
  const care = (data.care || []).filter(c => c.dx);
  const cur = care[Math.min(idx, Math.max(0, care.length - 1))];
  const call = async (body: Record<string, unknown>) => {
    setBusy(true); setErr('');
    try {
      const r = await fetch(`/api/ehr/${id}/coach`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(j.error === 'limit' ? '오늘 사용할 수 있는 횟수를 모두 썼어요.' : j.error === 'phi' ? '실제 환자 정보로 보이는 내용이 있어 가상 정보로 바꾼 뒤에 다시 눌러 주세요.' : j.error === 'nogoal' ? '간호과정에 목표를 먼저 적어 주세요.' : j.error === 'off' ? 'AI가 아직 켜지지 않았어요.' : `지금은 불러오지 못했어요. 잠시 뒤에 다시 눌러 주세요. (${r.status}${j.why ? ' ' + String(j.why).slice(0, 140) : j.error ? ' ' + String(j.error).slice(0, 40) : ''})`);
        return null;
      }
      if (typeof j.left === 'number') setLeft(j.left);
      return j as { result: Res | null; text: string };
    } catch { setErr('지금은 불러오지 못했어요. 잠시 뒤에 다시 눌러 주세요.'); return null; } finally { setBusy(false); }
  };
  const start = async (kind: 'dx' | 'eval' | 'plan') => {
    if (!cur || busy) return;
    const j = await call({ step: kind, care: cur });
    if (j) { setTurn({ kind, dx: cur.dx || '', res: j.result, raw: j.text, ans: '', comment: '' }); setAns(''); }
  };
  const follow = async () => {
    if (!turn || !cur || !ans.trim() || busy) return;
    const j = await call({ step: 'follow', kind: turn.kind, care: cur, answer: ans.trim() });
    if (j) setTurn({ ...turn, ans: ans.trim(), comment: j.result?.comment || j.text });
  };

  const ev = (a?: Ev[]) => (a && a.length ? a.map((e, k) => <div key={k} className="ac-ev"><p>{e.text}</p>{e.src && <small>{e.src}</small>}</div>) : <p className="ac-no">해당하는 내용이 없어요.</p>);
  const [pick, setPick] = useState(true);
  const [useOpen, setUseOpen] = useState(false);
  const selIdx = Math.min(idx, Math.max(0, care.length - 1));
  return (
    <div className="ac">
      <style>{`
        .ac { --acg: #1f7a52; --acl: #d3e8dc; --acb: #f3faf6; }
        .ac .ac-fab { position: fixed; bottom: 83px; right: 18px; z-index: 70; height: 40px; padding: 0 14px; display: inline-flex; align-items: center; gap: 6px; border: 0; background: var(--acg); color: #fff; border-radius: 20px; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; box-shadow: 0 3px 12px rgba(0,0,0,.25); }
        .ac .ac-sheet { position: fixed; bottom: 140px; right: 18px; z-index: 71; width: 420px; max-width: calc(100vw - 36px); max-height: calc(100vh - 160px); display: flex; flex-direction: column; background: var(--background, #fff); color: var(--text); border: 0; border-radius: 10px; box-shadow: 0 8px 28px rgba(0,0,0,.28); font-size: 14px; line-height: 1.65; overflow: hidden; }
                .ac .ac-hd { flex: none; padding: 0 8px 0 16px; height: 44px; display: flex; align-items: center; justify-content: space-between; background: var(--acg); color: #fff; } .ac .ac-hd b { font-size: 15px; display: inline-flex; align-items: center; gap: 7px; } .ac .ac-x { border: 0; background: none; color: #fff; font-size: 22px; line-height: 1; width: 32px; height: 32px; cursor: pointer; opacity: .85; } .ac .ac-x:hover { opacity: 1; }
        .ac .ac-top { flex: none; padding: 10px 16px; gap: 8px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
        .ac .ac-sc { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 12px 16px; display: flex; flex-direction: column; gap: 12px; }
        .ac .ac-sc > * { flex: none; } .ac .ac-sc:empty { display: none; }
        .ac .ac-ft { flex: none; padding: 10px 12px 12px 16px; border-top: 1px solid var(--border); background: var(--background, #fff); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .ac .ac-full { flex: 1; padding: 8px 14px; }
        .ac .ac-use { position: relative; flex: none; display: inline-flex; }
        .ac .ac-ib { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; border: 0; background: none; border-radius: 6px; color: var(--sub-text); cursor: pointer; } .ac .ac-ib:hover, .ac .ac-ib[aria-expanded="true"] { background: var(--muted-background); color: var(--acg); }
        .ac .ac-pop { position: absolute; right: 0; bottom: calc(100% + 8px); width: 168px; padding: 10px 12px; background: #fff; border: 1px solid var(--acl); border-radius: 8px; box-shadow: 0 6px 18px rgba(0,0,0,.16); display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
        .ac .ac-pop b { font-size: 12px; color: var(--sub-text); font-weight: 700; margin-bottom: 2px; } .ac .ac-pop > span { display: flex; justify-content: space-between; } .ac .ac-pop i { font-style: normal; font-weight: 700; color: var(--acg); }
        .ac .ac-lb { font-size: 12px; color: var(--sub-text); }
        .ac .ac-dl { display: flex; flex-direction: column; border: 1px solid var(--acl); border-radius: 6px; overflow: hidden; } .ac .ac-dl button { text-align: left; border: 0; border-bottom: 1px solid var(--acl); background: #fff; font: inherit; color: inherit; padding: 8px 12px; cursor: pointer; border-left: 3px solid transparent; } .ac .ac-dl button:last-child { border-bottom: 0; } .ac .ac-dl button:hover { background: var(--muted-background); } .ac .ac-dl button.on { font-weight: 700; border-left-color: var(--acg); background: var(--muted-background); color: var(--acg); }
        .ac .ac-cur { display: flex; align-items: center; justify-content: space-between; gap: 8px; } .ac .ac-cur b { color: var(--text); font-size: 15px; } .ac .ac-cur .ac-lb { display: block; margin-bottom: 1px; }
        .ac .ac-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; } .ac .ac-row .ac-btn { padding: 9px 8px; background: var(--acg); color: #fff; } .ac .ac-row .ac-btn:hover:not(:disabled) { background: #186343; }
        .ac .ac-btn { border: 1px solid var(--acg); background: #fff; padding: 6px 14px; border-radius: 5px; font: inherit; font-weight: 700; color: var(--acg); cursor: pointer; white-space: nowrap; } .ac .ac-btn:hover:not(:disabled) { background: var(--muted-background); } .ac .ac-btn:disabled { opacity: .4; cursor: default; }
        .ac .ac-lk { border: 0; background: none; padding: 0; font: inherit; font-size: 12.5px; color: var(--sub-text); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
        .ac .ac-sec h5 { margin: 0 0 4px; font-size: 13px; color: var(--acg); }
        .ac .ac-ev { border-left: 2px solid var(--acl); padding: 0 0 0 10px; margin-bottom: 5px; } .ac .ac-ev p { margin: 0; } .ac .ac-ev small { display: block; margin: 0; color: var(--sub-text); font-size: 12px; line-height: 1.4; }
        .ac .ac-sg { display: flex; gap: 10px; padding: 10px 0; border-top: 1px solid var(--border); } .ac .ac-sg:first-of-type { border-top: 0; padding-top: 2px; }
        .ac .ac-no1 { flex: none; width: 18px; font-weight: 800; color: var(--acg); }
        .ac .ac-t { margin: 0; font-weight: 700; line-height: 1.5; } .ac .ac-w2 { margin: 3px 0 0; font-size: 13px; line-height: 1.55; color: #4b5563; } .ac .ac-sg small { display: block; margin-top: 4px; font-size: 12px; line-height: 1.4; color: var(--sub-text); }
        .ac .ac-sec p { margin: 0; } .ac .ac-no { color: var(--sub-text); }
        .ac .ac-q { border-left: 3px solid var(--acg); padding: 2px 0 2px 10px; font-weight: 700; }
        .ac textarea { display: block; width: 100%; box-sizing: border-box; min-height: 64px; border: 1px solid var(--border); background: #fff; border-radius: 4px; font: inherit; padding: 8px 10px; color: inherit; resize: vertical; } .ac textarea:focus { outline: 2px solid var(--acl); border-color: var(--acg); }
        .ac .ac-load { margin: 0; display: flex; align-items: center; gap: 10px; color: var(--sub-text); }
        .ac .ac-spin { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid var(--acl); border-top-color: var(--acg); animation: acspin .8s linear infinite; flex: none; }
        .ac .ac-dots i { font-style: normal; animation: acdot 1.2s infinite; opacity: .2; } .ac .ac-dots i:nth-child(2) { animation-delay: .2s; } .ac .ac-dots i:nth-child(3) { animation-delay: .4s; }
        @keyframes acspin { to { transform: rotate(360deg); } } @keyframes acdot { 0%, 60%, 100% { opacity: .2; } 30% { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) { .ac .ac-spin, .ac .ac-dots i { animation: none; } .ac .ac-dots i { opacity: 1; } }
        .ac .ac-err { margin: 0; color: #b42318; font-size: 13px; } .ac .ac-left { margin: 0; color: var(--sub-text); font-size: 12px; }
      `}</style>
      <button type="button" className="ac-fab" aria-label="간호과정 도우미" onClick={() => setOpen(o => !o)}><AiMark size={14} />간호과정 도우미</button>
      {open && (
        <div className="ac-sheet" role="dialog" aria-label="간호과정 도우미">
          <div className="ac-hd"><b><AiMark size={14} />간호과정 도우미</b><button type="button" className="ac-x" aria-label="닫기" onClick={() => setOpen(false)}>×</button></div>
          <div className="ac-top">
            {care.length === 0 ? <p className="ac-left" style={{ fontSize: 13 }}>간호과정에 진단을 먼저 입력하시면 진단 근거와 목표 평가를 함께 볼 수 있어요.</p> : (
              <>
                {pick ? (
                  <div>
                    <div className="ac-lb" style={{ marginBottom: 4 }}>함께 볼 간호진단을 골라 주세요</div>
                    <div className="ac-dl" role="radiogroup" aria-label="간호진단">
                      {care.map((c, k) => <button key={k} type="button" role="radio" aria-checked={k === selIdx} className={k === selIdx ? 'on' : ''} onClick={() => { setIdx(k); setTurn(null); setErr(''); setPick(false); }}>{c.dx}</button>)}
                    </div>
                  </div>
                ) : (
                  <div className="ac-cur"><span><span className="ac-lb">간호진단</span><b>{cur?.dx}</b></span><button type="button" className="ac-ib" aria-label="간호진단 바꾸기" title="간호진단 바꾸기" onClick={() => setPick(true)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 4 3 8l4 4" /><path d="M3 8h13" /><path d="m17 12 4 4-4 4" /><path d="M21 16H8" /></svg></button></div>
                )}
                {!pick && (
                  <div className="ac-row">
                    <button type="button" className="ac-btn" disabled={busy || left <= 0} onClick={() => start('dx')}>진단 근거</button>
                    <button type="button" className="ac-btn" disabled={busy || left <= 0} onClick={() => start('eval')}>목표 평가</button>
                    <button type="button" className="ac-btn" disabled={busy || left <= 0} onClick={() => start('plan')}>중재 제안</button>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="ac-sc">
            {busy && <p className="ac-load" role="status"><span className="ac-spin" aria-hidden />차트를 살펴보고 있어요<span className="ac-dots" aria-hidden><i>.</i><i>.</i><i>.</i></span></p>}
            {err && <p className="ac-err">{err}</p>}
            {turn && turn.dx === cur?.dx && (
              <>
                {turn.res ? (
                  turn.kind === 'plan' ? (
                    <div className="ac-sec"><h5>고려해 볼 중재</h5>{turn.res.suggest && turn.res.suggest.length ? turn.res.suggest.map((x, k) => <div key={k} className="ac-sg"><span className="ac-no1">{k + 1}</span><div><p className="ac-t">{x.text}</p>{x.why && <p className="ac-w2">{x.why}</p>}{x.src && <small>{x.src}</small>}</div></div>) : <p className="ac-no">지금 차트에서 더 제안할 중재가 없어요.</p>}</div>
                  ) : turn.kind === 'dx' ? (
                    <>
                      <div className="ac-sec"><h5>차트에서 확인된 근거</h5>{ev(turn.res.found)}</div>
                      <div className="ac-sec"><h5>차트에서 확인되지 않은 근거</h5>{turn.res.missing && turn.res.missing.length ? turn.res.missing.map((m, k) => <div key={k} className="ac-ev"><p>{m}</p></div>) : <p className="ac-no">해당하는 내용이 없어요.</p>}</div>
                    </>
                  ) : (
                    <>
                      <div className="ac-sec"><h5>현재목표</h5><p>{turn.res.goal || cur?.goal}</p></div>
                      <div className="ac-sec"><h5>현재상태</h5>{ev(turn.res.measured)}</div>
                    </>
                  )
                ) : <p style={{ whiteSpace: 'pre-wrap' }}>{turn.raw}</p>}
                {turn.res?.question && <div className="ac-q">{turn.res.question}</div>}
                {!turn.comment ? (
                  <div className="ac-sec">
                    <textarea value={ans} onChange={e => setAns(e.target.value)} placeholder="생각하신 내용을 적어 주세요." aria-label="답변" />
                    <div style={{ marginTop: 8 }}><button type="button" className="ac-btn" disabled={busy || !ans.trim() || left <= 0} onClick={follow}>보내기</button></div>
                  </div>
                ) : (
                  <>
                    <div className="ac-sec"><h5>적어 주신 답변</h5><p style={{ whiteSpace: 'pre-wrap' }}>{turn.ans}</p></div>
                    <div className="ac-sec"><h5>코치의 의견</h5><p style={{ whiteSpace: 'pre-wrap' }}>{turn.comment}</p></div>
                  </>
                )}
              </>
            )}
            {fb && (
              <div className="ac-sec"><h5>차트 전체 피드백</h5><p style={{ whiteSpace: 'pre-wrap' }}>{fb}</p><div style={{ marginTop: 8 }}><button type="button" className="ac-lk" onClick={onFbClose}>닫기</button></div></div>
            )}
          </div>
          <div className="ac-ft">
            <button type="button" className="ac-btn ac-full" disabled={fbBusy || fbLeft <= 0} onClick={onFull}>{fbBusy ? '살펴보는 중' : '차트 전체 피드백'}</button>
            <span className="ac-use">
              <button type="button" className="ac-ib" aria-label="사용량 보기" title="사용량" aria-expanded={useOpen} onClick={() => setUseOpen(o => !o)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><circle cx="12" cy="7.8" r=".6" fill="currentColor" /></svg>
              </button>
              {useOpen && <span className="ac-pop" role="status"><b>오늘 남은 횟수</b><span>코치 질문<i>{left}회</i></span><span>전체 피드백<i>{fbLeft}회</i></span></span>}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
