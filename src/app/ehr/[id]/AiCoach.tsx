'use client';

import { useEffect, useState } from 'react';
import AiMark from '@/components/AiMark';
import type { ChartData } from '../types';

type Ev = { text: string; src?: string };
type Res = { found?: Ev[]; missing?: string[]; goal?: string; measured?: Ev[]; question?: string; comment?: string };
type Turn = { kind: 'dx' | 'eval'; dx: string; res: Res | null; raw: string; ans: string; comment: string };

// AI 코치: 간호과정 진단 근거와 목표 평가를 차트 수치로 되짚어 주는 접이식 시트. EHR 기록과 구분되도록 따로 둔다.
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
        setErr(j.error === 'limit' ? '오늘 사용할 수 있는 횟수를 모두 썼어요.' : j.error === 'phi' ? '실제 환자 정보로 보이는 내용이 있어 가상 정보로 바꾼 뒤에 다시 눌러 주세요.' : j.error === 'nogoal' ? '간호과정에 목표를 먼저 적어 주세요.' : '지금은 불러오지 못했어요. 잠시 뒤에 다시 눌러 주세요.');
        return null;
      }
      if (typeof j.left === 'number') setLeft(j.left);
      return j as { result: Res | null; text: string };
    } catch { setErr('지금은 불러오지 못했어요. 잠시 뒤에 다시 눌러 주세요.'); return null; } finally { setBusy(false); }
  };
  const start = async (kind: 'dx' | 'eval') => {
    if (!cur || busy) return;
    const j = await call({ step: kind, care: cur });
    if (j) { setTurn({ kind, dx: cur.dx || '', res: j.result, raw: j.text, ans: '', comment: '' }); setAns(''); }
  };
  const follow = async () => {
    if (!turn || !cur || !ans.trim() || busy) return;
    const j = await call({ step: 'follow', kind: turn.kind, care: cur, answer: ans.trim() });
    if (j) setTurn({ ...turn, ans: ans.trim(), comment: j.result?.comment || j.text });
  };
  const list = (a?: Ev[]) => (a && a.length ? a.map((e, k) => <li key={k}>{e.text}{e.src && <span className="ac-src"> 차트 근거: {e.src}</span>}</li>) : <li className="ac-no">해당하는 내용이 없어요.</li>);
  return (
    <div className="ac">
      <style>{`
        .ac { --acg: #1f7a52; --acl: #d3e8dc; --acb: #f3faf6; }
        .ac .ac-fab { position: fixed; bottom: 83px; right: 18px; z-index: 70; height: 40px; padding: 0 14px; display: inline-flex; align-items: center; gap: 6px; border: 0; background: var(--acg); color: #fff; border-radius: 20px; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; box-shadow: 0 3px 12px rgba(0,0,0,.25); }
        .ac .ac-sheet { position: fixed; bottom: 140px; right: 18px; z-index: 71; width: 360px; max-width: calc(100vw - 36px); max-height: min(72vh, 600px); display: flex; flex-direction: column; background: var(--background, #fff); color: var(--text); border: 1px solid var(--acg); border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.25); font-size: 13px; line-height: 1.6; overflow: hidden; }
        .ac .ac-hd { padding: 11px 14px 9px; background: var(--acb); border-bottom: 1px solid var(--acl); } .ac .ac-hd b { font-size: 14.5px; color: var(--acg); display: inline-flex; align-items: center; gap: 6px; } .ac .ac-hd small { display: block; color: var(--sub-text); font-size: 12px; margin-top: 2px; }
        .ac .ac-bd { padding: 10px 14px 14px; overflow: auto; display: flex; flex-direction: column; gap: 10px; }
        .ac textarea { width: 100%; box-sizing: border-box; border: 1px solid var(--border); background: #fff; border-radius: 4px; font: inherit; padding: 6px 8px; color: inherit; height: 64px; resize: none; } .ac textarea:focus { outline: 2px solid var(--acl); border-color: var(--acg); }
        .ac .ac-dl { display: flex; flex-direction: column; margin-top: 4px; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; } .ac .ac-dl button { text-align: left; border: 0; border-bottom: 1px solid var(--border); background: #fff; font: inherit; color: inherit; padding: 7px 10px; cursor: pointer; border-left: 3px solid transparent; } .ac .ac-dl button:last-child { border-bottom: 0; } .ac .ac-dl button:hover { background: var(--acb); } .ac .ac-dl button.on { font-weight: 700; border-left-color: var(--acg); background: var(--acb); color: var(--acg); }
        .ac .ac-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .ac .ac-btn { border: 1px solid var(--acg); background: #fff; padding: 4px 11px; border-radius: 4px; font: inherit; font-weight: 700; color: var(--acg); cursor: pointer; } .ac .ac-btn:hover:not(:disabled) { background: var(--acb); } .ac .ac-btn:disabled { opacity: .4; cursor: default; }
        .ac h5 { margin: 4px 0 0; font-size: 12.5px; color: var(--acg); } .ac ul { margin: 2px 0 0; padding-left: 18px; } .ac li { margin-bottom: 3px; }
        .ac .ac-src { display: block; color: var(--sub-text); font-size: 12px; } .ac .ac-no { color: var(--sub-text); list-style: none; margin-left: -18px; }
        .ac .ac-full { border-top: 1px solid var(--acl); padding-top: 10px; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
        .ac .ac-q { border-top: 1px solid var(--acl); padding-top: 10px; font-weight: 700; } .ac .ac-me { color: var(--text); } .ac .ac-err { color: #b42318; font-size: 12.5px; } .ac .ac-left { color: var(--sub-text); font-size: 12px; }
      `}</style>
      <button type="button" className="ac-fab" aria-label="AI 코치" onClick={() => setOpen(o => !o)}><AiMark size={14} />AI 코치</button>
      {open && (
        <div className="ac-sheet" role="dialog" aria-label="AI 코치">
          <div className="ac-hd"><b><AiMark size={14} />AI 코치</b><small>차트와 별개의 학습 도우미예요. 기록으로 저장되지 않아요.</small></div>
          <div className="ac-bd">
            {care.length === 0 && <p>간호과정에 진단을 먼저 입력하시면 진단 근거와 목표 평가를 함께 볼 수 있어요.</p>}
            {care.length > 0 && (
              <>
                <div>
                  <span className="ac-left">함께 볼 간호진단</span>
                  <div className="ac-dl" role="radiogroup" aria-label="간호진단">
                    {care.map((c, k) => <button key={k} type="button" role="radio" aria-checked={k === Math.min(idx, care.length - 1)} className={k === Math.min(idx, care.length - 1) ? 'on' : ''} onClick={() => { setIdx(k); setTurn(null); setErr(''); }}>{c.dx}</button>)}
                  </div>
                </div>
                <div className="ac-row">
                  <button type="button" className="ac-btn" disabled={busy || left <= 0} onClick={() => start('dx')}>진단 근거 보기</button>
                  <button type="button" className="ac-btn" disabled={busy || left <= 0} onClick={() => start('eval')}>목표 평가하기</button>
                </div>
                {busy && <p className="ac-left">차트를 살펴보고 있어요.</p>}
                {err && <p className="ac-err">{err}</p>}
                {turn && turn.dx === cur?.dx && (
                  <>
                    {turn.res ? (
                      turn.kind === 'dx' ? (
                        <>
                          <h5>차트에서 확인된 근거</h5><ul>{list(turn.res.found)}</ul>
                          <h5>차트에서 확인되지 않은 근거</h5><ul>{turn.res.missing && turn.res.missing.length ? turn.res.missing.map((m, k) => <li key={k}>{m}</li>) : <li className="ac-no">해당하는 내용이 없어요.</li>}</ul>
                        </>
                      ) : (
                        <>
                          <h5>세우신 목표</h5><p style={{ margin: '2px 0 0' }}>{turn.res.goal || cur?.goal}</p>
                          <h5>지금 차트의 값</h5><ul>{list(turn.res.measured)}</ul>
                        </>
                      )
                    ) : <p style={{ whiteSpace: 'pre-wrap' }}>{turn.raw}</p>}
                    {turn.res?.question && <p className="ac-q">{turn.res.question}</p>}
                    {!turn.comment ? (
                      <>
                        <textarea value={ans} onChange={e => setAns(e.target.value)} placeholder="생각하신 내용을 적어 주세요." aria-label="답변" />
                        <div><button type="button" className="ac-btn" disabled={busy || !ans.trim() || left <= 0} onClick={follow}>답변 보내기</button></div>
                      </>
                    ) : (
                      <>
                        <h5>적어 주신 답변</h5><p className="ac-me" style={{ margin: '2px 0 0', whiteSpace: 'pre-wrap' }}>{turn.ans}</p>
                        <h5>코치의 의견</h5><p style={{ margin: '2px 0 0', whiteSpace: 'pre-wrap' }}>{turn.comment}</p>
                      </>
                    )}
                  </>
                )}
                <p className="ac-left">오늘 남은 횟수 {left}회</p>
              </>
            )}
            <div className="ac-full">
              <button type="button" className="ac-btn" disabled={fbBusy || fbLeft <= 0} onClick={onFull}>{fbBusy ? '차트를 살펴보고 있어요' : '차트 전체 피드백 받기'}</button>
              <span className="ac-left"> 간호기록과 간호과정 전체를 살펴봐요. 오늘 남은 횟수 {fbLeft}회</span>
              {fb && (<><h5>차트 전체 피드백</h5><p style={{ margin: '2px 0 0', whiteSpace: 'pre-wrap' }}>{fb}</p><button type="button" className="ac-btn" onClick={onFbClose}>닫기</button></>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
