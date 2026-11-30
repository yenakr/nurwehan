'use client';

import { useEffect, useState } from 'react';

// 마우스 커서 옆에 따라다니는 loading... 표시
export default function CursorLoading() {
  const [p, setP] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const mv = (e: MouseEvent) => setP({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', mv);
    return () => window.removeEventListener('mousemove', mv);
  }, []);
  return (
    <div className="cl" style={p ? { left: p.x + 16, top: p.y + 18 } : { right: 24, bottom: 24 }} role="status" aria-live="polite">
      loading<span>.</span><span>.</span><span>.</span>
      <style>{`
        .cl { position: fixed; z-index: 99999; pointer-events: none; background: rgba(20,30,50,.88); color: #fff; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 12px; white-space: nowrap; }
        .cl span { animation: cl-b 1.2s infinite; opacity: .2; }
        .cl span:nth-child(2) { animation-delay: .2s; } .cl span:nth-child(3) { animation-delay: .4s; }
        @keyframes cl-b { 0%, 60%, 100% { opacity: .2; } 30% { opacity: 1; } }
      `}</style>
    </div>
  );
}
