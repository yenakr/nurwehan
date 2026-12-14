'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function StartBtn({ k, ai, going }: { k: string; ai: boolean; going: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async (restart: boolean) => {
    if (busy) return;
    if (restart && !confirm('진행 중인 기록을 지우고 처음부터 다시 시작할까요?')) return;
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/ehr/process/start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: k, ai, restart }) });
      const j = await r.json().catch(() => ({}));
      if ((r.ok || r.status === 409) && j.id) { router.push(`/ehr/${j.id}`); return; }
      setErr('시작하지 못했어요');
    } catch { setErr('시작하지 못했어요'); }
    setBusy(false);
  };
  const b = { padding: '10px 18px', border: 0, background: '#e8ebef', color: '#333d4b', borderRadius: 12, cursor: 'pointer', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', flex: '0 0 auto' } as const;
  return (
    <span className="ph-btns" style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
      <button type="button" disabled={busy} onClick={() => go(false)} style={{ ...b, background: 'var(--primary)', color: '#fff' }}>{going ? '이어서 하기' : '시작'}</button>
      {going && <button type="button" disabled={busy} onClick={() => go(true)} style={b}>처음부터</button>}
      {err && <span style={{ color: 'var(--sub-text)', fontSize: 12 }}>{err}</span>}
    </span>
  );
}
