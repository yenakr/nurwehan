'use client';

import { useEffect } from 'react';
import Link from 'next/link';

// PDA 화면에서 오류가 나면 일반 오류 화면 대신 원인을 보여 준다 (캡처해서 전달할 수 있게)
export default function PdaError({ error, unstable_retry, reset }: { error: Error & { digest?: string }; unstable_retry?: () => void; reset?: () => void }) {
  useEffect(() => { console.error('[PDA]', error); }, [error]);
  const stack = (error.stack || '').split('\n').slice(0, 4).join('\n');
  const hint = /Cannot read|undefined|null/.test(error.message || '')
    ? '차트 데이터 일부가 비어 있어서 생긴 오류예요. EHR에서 이 환자 차트를 새로 불러온 뒤 다시 시도해 보세요.'
    : /fetch|network|Failed to/i.test(error.message || '')
      ? '서버와 통신에 실패했어요. 네트워크를 확인하고 다시 시도하세요.'
      : '';
  return (
    <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px' }}>
      <div className="card" style={{ maxWidth: 420, width: '100%' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: 10 }}>PDA 화면에서 오류가 났어요</h2>
        {hint && <p style={{ fontSize: '0.9rem', marginBottom: 10 }}>{hint}</p>}
        <pre style={{ fontSize: 11.5, whiteSpace: 'pre-wrap', wordBreak: 'break-all', background: '#f3f5f8', padding: 10, borderRadius: 6, margin: '0 0 12px', maxHeight: 180, overflow: 'auto' }}>
          {error.message || '알 수 없는 오류'}{error.digest ? `\ndigest: ${error.digest}` : ''}{stack ? `\n${stack}` : ''}
        </pre>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" className="btn-primary" onClick={() => (unstable_retry ?? reset)?.()}>다시 시도</button>
          <Link href="/ehr?view=list" className="btn-primary" style={{ display: 'inline-block', background: 'transparent', color: 'var(--primary)', border: '1px solid var(--border)' }}>EHR로</Link>
        </div>
      </div>
    </main>
  );
}
