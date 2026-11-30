'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

// 카드를 누르면 바로 시작한다 (이미 진행 중이면 그 기록을 연다). 진행 중인 것은 '처음부터'로 지우고 다시 시작할 수 있다.
export default function SkillCard({ startKey, no, title, goal, going, exam }: { startKey: string; no?: number; title: string; goal?: string; going: boolean; exam?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async (restart: boolean) => {
    if (busy) return;
    if (restart && !confirm('진행 중인 기록을 지우고 처음부터 다시 시작할까요?')) return;
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/ehr/skills/start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: startKey, restart }) });
      const j = await r.json().catch(() => ({}));
      if ((r.ok || r.status === 409) && j.id) { router.push(`/ehr/${j.id}`); return; }
      setErr('시작하지 못했어요');
    } catch { setErr('시작하지 못했어요'); }
    setBusy(false);
  };
  return (
    <div className="sk-c" role="button" tabIndex={0} aria-busy={busy} onClick={() => go(false)} onKeyDown={e => { if (e.key === 'Enter') go(false); }}>
      {no ? <span className="sk-n">{no}</span> : null}
      <span className="sk-t"><b>{title}</b>{goal && <small>{goal}</small>}{err && <small style={{ color: '#dc2626' }}>{err}</small>}</span>
      {exam && <span className="sk-ing" style={{ background: '#dc2626' }}>시험</span>}
      {going && !exam && <button type="button" className="sk-re" onClick={e => { e.stopPropagation(); go(true); }}>처음부터</button>}
      {going ? <span className="sk-ing">진행 중</span> : busy ? <span className="sk-go">…</span> : <span className="sk-go">›</span>}
    </div>
  );
}
