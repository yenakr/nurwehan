'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';

export default function LogoutButton() {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleLogout = async () => {
    setBusy(true);
    setErr('');
    try {
      const res = await fetch('/api/logout', { method: 'POST' });
      if (res.ok) {
        setAsk(false);
        router.push('/');
        router.refresh();
      } else {
        setErr('로그아웃 중 오류가 발생했어요.');
      }
    } catch (e) {
      console.error('Logout error:', e);
      setErr('로그아웃 중 오류가 발생했어요.');
    }
    setBusy(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setAsk(true)}
        className="btn-outline"
        style={{ padding: '6px 12px', fontSize: '0.8125rem' }}
      >
        로그아웃
      </button>
      {ask && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="로그아웃 확인"
          onClick={() => !busy && setAsk(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(25,31,40,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <div onClick={e => e.stopPropagation()} style={{ width: 320, maxWidth: '100%', background: '#fff', color: '#191f28', borderRadius: 20, padding: '26px 22px 18px', boxSizing: 'border-box' }}>
            <b style={{ display: 'block', fontSize: 17, fontWeight: 800, textAlign: 'center' }}>정말 로그아웃하시겠어요?</b>
            {err && <p style={{ margin: '10px 0 0', textAlign: 'center', color: '#e5484d', fontSize: 13 }}>{err}</p>}
            <div style={{ display: 'flex', gap: 8, marginTop: 22 }}>
              <button type="button" autoFocus disabled={busy} onClick={() => setAsk(false)} style={{ flex: 1, padding: '13px 0', border: 0, borderRadius: 12, background: '#f2f4f6', color: '#4e5968', font: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>아니오</button>
              <button type="button" disabled={busy} onClick={handleLogout} style={{ flex: 1, padding: '13px 0', border: 0, borderRadius: 12, background: 'var(--primary)', color: '#fff', font: 'inherit', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>{busy ? '…' : '예'}</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
