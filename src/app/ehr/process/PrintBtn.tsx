'use client';
export default function PrintBtn() {
  return <button type="button" className="no-print" onClick={() => window.print()} style={{ padding: '6px 14px', border: '1px solid #888', background: '#fff', cursor: 'pointer' }}>인쇄</button>;
}
