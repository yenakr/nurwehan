'use client';
import { useState } from 'react';
import type { ChartData } from '../types';

const today = () => new Date().toISOString().slice(0, 10);

/** 식사내역조회: 식이처방과 식사발행 내역 */
export function MealQuery({ data }: { data: ChartData }) {
  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 7); return d.toISOString().slice(0, 10); });
  const [to, setTo] = useState(today());
  const rows = [
    ...data.dietord.map(r => ({ kind: r.kind || '환자', diet: r.type || '', s: r.start || '', e: r.end || '' })),
    ...data.memos.filter(m => m.type === '식사발행').map(m => ({ kind: m.who || '', diet: `${m.meal || ''} ${m.name || ''}`.trim(), s: m.date || '', e: m.end || '' })),
  ].filter(r => (!r.s || r.s.slice(0, 10) <= to) && (!r.e || r.e.slice(0, 10) >= from)).sort((a, b) => b.s.localeCompare(a.s));
  return (
    <div className="mb-w">
      <div className="mb-f"><label>조회기간 <input type="date" value={from} onChange={e => setFrom(e.target.value)} /> ~ <input type="date" value={to} onChange={e => setTo(e.target.value)} /></label></div>
      <div className="mb-t"><table className="ns-nlist"><thead><tr><th>구분</th><th>식이</th><th>시작일</th><th>종료일</th></tr></thead><tbody>
        {rows.map((r, k) => <tr key={k}><td>{r.kind}</td><td>{r.diet}</td><td>{r.s}</td><td>{r.e}</td></tr>)}
        {rows.length === 0 && <tr><td colSpan={4} className="ns-nnone">No data to display</td></tr>}
      </tbody></table></div>
      <style>{`.mb-w { display: flex; flex-direction: column; gap: 8px; font-size: 13px; } .mb-f input, .mb-g input, .mb-g select { padding: 3px 6px; } .mb-t { overflow: auto; max-height: 60vh; } .mb-g { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: end; } .mb-g label { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--sub-text); } .mb-g button { padding: 5px 14px; border: 1px solid var(--primary); background: var(--primary); color: #fff; border-radius: 4px; cursor: pointer; }`}</style>
    </div>
  );
}

/** 혈액관리: 수혈 단계별 기록 입력과 조회 */
export function BloodMgmt({ data, setData, userName }: { data: ChartData; setData: (f: (d: ChartData) => ChartData) => void; userName: string }) {
  const nowT = () => { const d = new Date(); return `${today()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const [f, setF] = useState({ step: '확인', blood: '', bno: '', bp: '', pr: '', rr: '', bt: '', note: '' });
  const [msg, setMsg] = useState('');
  const set = (k: string, v: string) => setF(x => ({ ...x, [k]: v }));
  const save = () => {
    if (!f.blood.trim() || !f.bno.trim()) { setMsg('혈액명과 혈액번호를 입력하세요.'); return; }
    setData(d => ({ ...d, transfusion: [...d.transfusion, { time: nowT(), ...f, author: userName }] }));
    setF(x => ({ ...x, bp: '', pr: '', rr: '', bt: '', note: '' }));
    setMsg('저장했어요.');
  };
  const rows = [...data.transfusion].sort((a, b) => (b.time || '').localeCompare(a.time || ''));
  return (
    <div className="mb-w">
      <div className="mb-g">
        <label>단계<select value={f.step} onChange={e => set('step', e.target.value)}>{['확인', '시작', '수혈중', '종료', '특이사항'].map(s => <option key={s}>{s}</option>)}</select></label>
        <label>혈액명<input value={f.blood} placeholder="F-RBC(400cc)" onChange={e => set('blood', e.target.value)} /></label>
        <label>혈액번호<input value={f.bno} onChange={e => set('bno', e.target.value)} /></label>
        {(['bp', 'pr', 'rr', 'bt'] as const).map(k => <label key={k}>{k.toUpperCase()}<input style={{ width: 64 }} value={f[k]} onChange={e => set(k, e.target.value)} /></label>)}
        <label>이상반응 / 비고<input value={f.note} onChange={e => set('note', e.target.value)} /></label>
        <button type="button" onClick={save}>저장</button>
      </div>
      {msg && <p style={{ margin: 0, color: 'var(--sub-text)' }}>{msg}</p>}
      <div className="mb-t"><table className="ns-nlist"><thead><tr><th>일시</th><th>단계</th><th>혈액명</th><th>혈액번호</th><th>BP</th><th>PR</th><th>RR</th><th>BT</th><th>비고</th><th>작성자</th></tr></thead><tbody>
        {rows.map((r, k) => <tr key={k}><td>{r.time}</td><td>{r.step}</td><td>{r.blood}</td><td>{r.bno}</td><td>{r.bp}</td><td>{r.pr}</td><td>{r.rr}</td><td>{r.bt}</td><td>{r.note}</td><td>{r.author}</td></tr>)}
        {rows.length === 0 && <tr><td colSpan={10} className="ns-nnone">No data to display</td></tr>}
      </tbody></table></div>
      <style>{`.mb-w { display: flex; flex-direction: column; gap: 8px; font-size: 13px; } .mb-g input, .mb-g select { padding: 3px 6px; } .mb-t { overflow: auto; max-height: 60vh; } .mb-g { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: end; } .mb-g label { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--sub-text); } .mb-g button { padding: 5px 14px; border: 1px solid var(--primary); background: var(--primary); color: #fff; border-radius: 4px; cursor: pointer; }`}</style>
    </div>
  );
}
