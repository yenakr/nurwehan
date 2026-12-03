'use client';

import { useEffect, useMemo, useState } from 'react';
import AiMark from '@/components/AiMark';
import type { ChartData } from '../types';
import { SKILLS, briefOf, cfgOf, gradeChart, hasGive, recordsOf } from './scn';

// 핵심술기 EHR: 처음 열 때 상황 안내 창 + 오른쪽 아래 동그라미 버튼(상황, 체크리스트, 사용법 질문, 제출)
export default function SkillPanel({ id, data, ai, aiLeft, onSubmit }: { id: string; data: ChartData; ai: boolean; aiLeft: number; onSubmit: () => void }) {
  const key = data.info.skill || '';
  const sc = SKILLS.find(x => x.key === key);
  const cfg = cfgOf(data.info);
  const exam = data.info.skExam === '1';
  const locked = !!data.info.submitted;
  const seenKey = `sk.intro.${id}`;
  const [intro, setIntro] = useState(false);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'info' | 'check' | 'ask'>('info');
  const [q, setQ] = useState('');
  const [ans, setAns] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(aiLeft);
  useEffect(() => { try { if (!localStorage.getItem(seenKey) && !data.info.submitted) setIntro(true); } catch { /* 저장 불가 */ } }, [seenKey, data.info.submitted]);
  const items = useMemo(() => (cfg ? gradeChart(key, cfg, data) : []), [key, cfg, data]);
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [open]);
  if (!sc || !cfg) return null;
  const real = items.filter(i => !i.manual);
  const okN = real.filter(i => i.ok).length;
  const groups = Array.from(new Set(items.map(i => i.group)));
  const brief = briefOf(key, cfg);
  const closeIntro = () => { setIntro(false); try { localStorage.setItem(seenKey, '1'); } catch { /* 저장 불가 */ } };
  const ask = async () => {
    if (!q.trim()) return;
    setBusy(true); setAns('');
    try {
      const r = await fetch('/api/ehr/skills/help', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { setAns(j.text); setLeft(j.left ?? 0); } else setAns(j.error === 'limit' ? '오늘 질문 횟수를 모두 썼어요.' : '답을 가져오지 못했어요.');
    } catch { setAns('답을 가져오지 못했어요.'); }
    setBusy(false);
  };
  const submit = () => onSubmit();
  const sents = cfg.situation.split(/(?<=\.)\s+/).map(x => x.trim()).filter(Boolean);
  const Situation = () => (
    <>
      <div className="skp-pt">
        <div className="skp-pn"><b>{cfg.name}</b><span>{cfg.age}/{cfg.sex}</span><em>{cfg.ward} {cfg.bed}</em></div>
        <div className="skp-dx">{cfg.dx}</div>
        <div className="skp-chips"><span className={/^(무|없음)/.test(cfg.allergy) ? '' : 'warn'}>알레르기 {cfg.allergy}</span><span>시작 {cfg.clock}</span></div>
      </div>
      {sents[0] && <p className="skp-lead">{sents[0]}</p>}
      {sents.length > 1 && <ol className="skp-steps">{sents.slice(1).map((x, k) => <li key={k}><i>{k + 1}</i><span>{x}</span></li>)}</ol>}
      <div className="skp-rec"><b>EHR에 남길 기록</b>{recordsOf(key).map(r => <span key={r}>{r}</span>)}</div>
    </>
  );
  return (
    <div className="skp">
      <style>{`
        .skp .skp-fab{position:fixed;right:18px;bottom:76px;z-index:70;width:54px;height:54px;border-radius:50%;border:0;background:var(--primary);color:#fff;font-size:24px;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.3)}
        .skp .skp-sheet{position:fixed;right:18px;bottom:140px;z-index:70;width:340px;max-width:calc(100vw - 36px);max-height:min(70vh,560px);display:flex;flex-direction:column;background:var(--background);color:var(--text);border:1px solid var(--primary);border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.25);font-size:13px}
        .skp .skp-tabs{display:flex;border-bottom:1px solid var(--border)}
        .skp .skp-tabs button{flex:1;padding:9px 4px;border:0;background:none;color:inherit;cursor:pointer;font-size:13px;border-bottom:2px solid transparent}
        .skp .skp-tabs button.on{border-bottom-color:var(--primary);color:var(--primary);font-weight:700}
        .skp .skp-body{padding:10px 12px;overflow:auto;flex:1}
        .skp .skp-foot{padding:8px 12px;border-top:1px solid var(--border)}
        .skp h4{margin:10px 0 4px;font-size:12px;color:var(--sub-text)}
        .skp table{width:100%;min-width:0 !important;border-collapse:collapse;font-size:12px;margin:2px 0 6px}
        .skp th,.skp td{border:1px solid var(--border);padding:3px 6px;text-align:left;vertical-align:top}
        .skp th{background:var(--muted-background)}
        .skp ol{margin:0;padding-left:18px;line-height:1.55}
        .skp ul{list-style:none;margin:0;padding:0}
        .skp li{padding:3px 0}
        .skp ul li{border-bottom:1px solid var(--border)}
        .skp li small{display:block;color:var(--sub-text);margin-left:20px}
        .skp .skp-btn{padding:9px 20px;border-radius:7px;border:0;font-weight:700;background:var(--primary);color:#fff;cursor:pointer;font-size:13px}
        .skp .skp-btn:disabled{opacity:.5}
        .skp .skp-warn{background:#fef2f2;color:#991b1b;border-radius:6px;padding:5px 8px;margin:4px 0}
        .skp .skp-ans{white-space:pre-wrap;background:var(--muted-background);border-radius:8px;padding:8px;margin-top:8px;line-height:1.55}
        .skp input.skp-q{width:100% !important;padding:7px 8px;border:1px solid var(--border);border-radius:6px;background:var(--background);color:inherit}
        .skp .skp-ov{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.5);display:grid;place-items:center;padding:16px}
        .skp .skp-modal{background:var(--background);color:var(--text);border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;padding:20px;font-size:14px}
        .skp .skp-modal h3{margin:0 0 12px;font-size:18px;display:flex;align-items:center;gap:8px;color:var(--primary)}
        .skp .skp-modal h3 em{font-style:normal;font-size:11px;font-weight:700;color:#fff;background:var(--primary);border-radius:999px;padding:2px 8px}
        .skp .skp-pt{border:1px solid var(--border);border-left:4px solid var(--primary);border-radius:6px;background:var(--muted-background);padding:10px 12px}
        .skp .skp-pn{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
        .skp .skp-pn b{font-size:16px;color:var(--text)}
        .skp .skp-pn span{color:var(--sub-text)}
        .skp .skp-pn em{margin-left:auto;font-style:normal;font-weight:700;font-size:12px;color:var(--primary);background:#fff;border:1px solid var(--border);border-radius:999px;padding:2px 9px}
        .skp .skp-dx{margin-top:4px;color:var(--text);font-size:13px}
        .skp .skp-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
        .skp .skp-chips span{font-size:12px;font-weight:600;border-radius:4px;padding:2px 8px;background:#fff;border:1px solid var(--border);color:var(--sub-text)}
        .skp .skp-chips span.warn{background:#fef2f2;border-color:#fecaca;color:#b91c1c}
        .skp .skp-lead{margin:12px 0 0;font-weight:700;font-size:15px;line-height:1.5;color:var(--text)}
        .skp ol.skp-steps{margin:10px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
        .skp .skp-steps li{display:flex;gap:8px;align-items:flex-start;padding:0;line-height:1.55}
        .skp .skp-steps i{flex:none;width:20px;height:20px;border-radius:50%;background:var(--primary);color:#fff;font-style:normal;font-size:11px;font-weight:700;display:grid;place-items:center;margin-top:2px}
        .skp .skp-rec{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:12px;padding-top:10px;border-top:1px dashed var(--border)}
        .skp .skp-rec b{font-size:12px;color:var(--sub-text);margin-right:2px}
        .skp .skp-rec span{font-size:12px;font-weight:600;color:var(--primary);background:#e8f0f9;border-radius:999px;padding:3px 10px}
        @media (prefers-color-scheme: dark){.skp .skp-warn{background:#450a0a;color:#fca5a5}}
      `}</style>

      {intro && (
        <div className="skp-ov">
          <div className="skp-modal">
            <h3>{sc.title}<em>{exam ? '시험' : '핵심술기'}</em></h3>
            <Situation />
            <div style={{ textAlign: 'right', marginTop: 12 }}><button type="button" className="skp-btn" onClick={closeIntro}>EHR 열기</button></div>
          </div>
        </div>
      )}

      <button type="button" className="skp-fab" aria-label="핵심술기 가이드" onClick={() => setOpen(o => !o)}>{open ? '✕' : '🎯'}</button>
      {open && (
        <div className="skp-sheet">
          <div className="skp-tabs">
            <button type="button" aria-label="닫기" onClick={() => setOpen(false)} style={{ flex: '0 0 40px', fontSize: 18 }}>✕</button>
            <button type="button" className={tab === 'info' ? 'on' : ''} onClick={() => setTab('info')}>상황</button>
            {!exam && <button type="button" className={tab === 'check' ? 'on' : ''} onClick={() => setTab('check')}>기록 확인 {okN}/{real.length}</button>}
            {ai && !exam && <button type="button" className={tab === 'ask' ? 'on' : ''} onClick={() => setTab('ask')}>사용법 질문</button>}
          </div>
          <div className="skp-body">
            {tab === 'info' && <Situation />}
            {tab === 'check' && !exam && (
              <>
                {hasGive(key) && <p style={{ margin: '0 0 6px' }}><a href={`/ehr/pda?mode=skill&only=${id}`} target="_blank" rel="noreferrer">PDA 열기 ↗</a></p>}
                {groups.map(g => (
                  <div key={g}><h4>{g}</h4>
                    <ul>{items.filter(i => i.group === g).map(i => <li key={i.id}>{i.manual ? '▫️' : i.ok ? '✅' : '⬜'} {i.label}{!i.ok && !i.manual && <small>{i.tip}</small>}</li>)}</ul>
                  </div>
                ))}
              </>
            )}
            {tab === 'ask' && ai && !exam && (
              <>
                <p style={{ margin: '0 0 6px', color: 'var(--sub-text)' }}>EHR 사용법만 물어볼 수 있어요. 정답은 알려주지 않아요.</p>
                <input className="skp-q" value={q} maxLength={300} placeholder="예: 활력징후는 어디서 입력해요?" onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !busy) ask(); }} />
                <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button type="button" className="skp-btn" disabled={busy || left <= 0 || !q.trim()} onClick={ask}><AiMark size={12} /> {busy ? '찾는 중…' : '물어보기'}</button>
                  <span style={{ fontSize: 11, color: 'var(--sub-text)' }}>오늘 {left}회</span>
                </div>
                {ans && <div className="skp-ans">{ans}</div>}
              </>
            )}
          </div>
          {exam && <div className="skp-foot">
              {locked ? <span>제출했어요.</span> : <button type="button" className="skp-btn" onClick={submit}>제출</button>}
            </div>}
        </div>
      )}
    </div>
  );
}
