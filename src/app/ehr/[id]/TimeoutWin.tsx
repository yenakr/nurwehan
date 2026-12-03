'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData, Row } from '../types';
import { RW_CSS } from './RefWins';

const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = () => { const t = vnow(); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };

const STEPS: { key: string; title: string; role: string; items: string[] }[] = [
  { key: 'a', title: '1. 담당 간호사 확인', role: '담당 간호사', items: ['환자확인', '시술부위 표시', '시술동의서', '진정시술 시 치아상태'] },
  { key: 'b', title: '2. 시술실 간호사 확인', role: '시술실 간호사', items: ['환자확인', '시술명', '시술부위(표시)', '시술동의서', '장비, 기구 준비', '진정시술 시 치아상태'] },
  { key: 'c', title: '3. 타임아웃 (시술실, 시술의사)', role: '시술의사', items: ['팀원 이름, 역할 확인', '환자 확인', '시술명', '체위 및 시술부위', '장비, 기구 준비'] },
];

// 시술 전 점검: 시술 전 타임아웃 체크리스트. 검사 처방 우클릭에서 연다.
export function TimeoutWin({ data, setData, userName, proc, onClose }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string; proc: string; onClose: () => void }) {
  const i = data.info;
  const saved: Row[] = data.forms?.timeout || [];
  const old = saved.find(r => r.proc === proc);
  const [name, setName] = useState(proc);
  const [date, setDate] = useState(old?.date || stamp().slice(0, 10));
  const [ck, setCk] = useState<Record<string, boolean>>(() => { try { return JSON.parse(old?.ck || '{}'); } catch { return {}; } });
  const [sig, setSig] = useState<Record<string, string>>(() => { try { return JSON.parse(old?.sig || '{}'); } catch { return {}; } });
  const [msg, setMsg] = useState('');
  const save = () => {
    const row: Row = { proc: name, date, ck: JSON.stringify(ck), sig: JSON.stringify(sig), by: userName, time: stamp() };
    setData(d => { const cur: Row[] = d.forms?.timeout || []; const has = cur.some(r => r.proc === proc); return { ...d, forms: { ...d.forms, timeout: has ? cur.map(r => (r.proc === proc ? row : r)) : [...cur, row] } }; });
    setMsg('저장되었습니다');
  };
  return (
    <div className="rw to">
      <table className="to-h">
        <tbody>
          <tr><th>등록번호</th><td>{i.ptNo}</td><th>진료과</th><td>{i.dept}</td><th>성명</th><td>{i.name}</td><th>성별/나이</th><td>{i.ageSex}</td></tr>
          <tr><th>담당의</th><td>{i.doctor}</td><th>시술일자</th><td><input type="date" value={date} onChange={e => setDate(e.target.value)} /></td><th>시술명</th><td colSpan={3}><input type="text" value={name} onChange={e => setName(e.target.value)} style={{ width: '100%' }} /></td></tr>
        </tbody>
      </table>
      <div className="sc to-b">
        {STEPS.map(s => (
          <section key={s.key} className="to-s">
            <h4>{s.title}</h4>
            <div className="to-i">{s.items.map(t => (
              <label key={t}><input type="checkbox" checked={!!ck[`${s.key}:${t}`]} onChange={() => setCk(c => ({ ...c, [`${s.key}:${t}`]: !c[`${s.key}:${t}`] }))} />{t}</label>
            ))}</div>
            <div className="to-g"><span>{s.role}</span>{sig[s.key] ? <><b>{sig[s.key]}</b><button type="button" onClick={() => setSig(g => ({ ...g, [s.key]: '' }))}>취소</button></> : <button type="button" onClick={() => setSig(g => ({ ...g, [s.key]: `${stamp().slice(11)} ${userName}` }))}>서명</button>}</div>
          </section>
        ))}
      </div>
      <div className="bar"><span className="msg">{msg}</span><button type="button" className="p" onClick={save}>저장</button><button type="button" onClick={onClose}>닫기</button></div>
      <style>{RW_CSS}{`
        .to-h th { width: 64px; background: #eaf0f7; }
        .to-b { padding: 0; }
        .to-s { border-bottom: 1px solid var(--border); padding: 6px 10px 8px; }
        .to-s h4 { margin: 0 0 6px; font-size: 12.5px; }
        .to-i { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px 12px; }
        .to-g { display: flex; gap: 8px; align-items: center; margin-top: 6px; justify-content: flex-end; }
        .to-g span { color: var(--sub-text); }
      `}</style>
    </div>
  );
}
