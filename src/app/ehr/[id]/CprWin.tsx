'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData, Row } from '../types';
import { RW_CSS } from './RefWins';

const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = () => { const t = vnow(); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}T${p2(t.getHours())}:${p2(t.getMinutes())}`; };
const FINDER = ['의사', '간호사', '보호자', '보조인', '타환자', '기타'];
const AIRWAY = ['기도삽관', 'Ambu bagging', '산소마스크', '기타'];
const RHYTHM = ['Asystole', 'PEA', 'VF', 'pulseless VT', '기타'];
const AFTER = ['중환자실 이송', '수술실 이송', '병실 유지', '사망', '기타'];

// CPR 기록: 환자 카드의 빨간 CPR 버튼으로 연다. 기록은 forms.cprrec 에 저장.
export function CprWin({ data, setData, userName, onClose }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string; onClose: () => void }) {
  const list: Row[] = data.forms?.cprrec || [];
  const [sel, setSel] = useState(-1);
  const blank: Row = { at: stamp(), finder: '', bcast: '', bls: '', arrive: '', lead: '', comp: '', airway: '', rhythm: '', shock: '', rosc: '', after: '', memo: '' };
  const [f, setF] = useState<Row>(blank);
  const [msg, setMsg] = useState('');
  const set = (k: string, v: string) => setF(x => ({ ...x, [k]: v }));
  const save = () => {
    const row: Row = { ...f, by: userName };
    setData(d => { const cur: Row[] = d.forms?.cprrec || []; return { ...d, forms: { ...d.forms, cprrec: sel >= 0 ? cur.map((r, j) => (j === sel ? row : r)) : [...cur, row] } }; });
    if (sel < 0) setSel(list.length);
    setMsg('저장되었습니다');
  };
  const T = (k: string, label: string, type = 'datetime-local') => <label>{label}<input type={type} value={f[k] || ''} onChange={e => set(k, e.target.value)} /></label>;
  const R = (k: string, opts: string[]) => <span className="cp-o">{opts.map(o => <label key={o}><input type="radio" name={`cp-${k}`} checked={f[k] === o} onChange={() => set(k, o)} />{o}</label>)}</span>;
  return (
    <div className="rw cp">
      <div className="cp-g">
        <section className="cp-l">
          <h4>CPR 기록 목록</h4>
          <div className="sc">
            {list.length === 0 && <div className="none">No data to display</div>}
            {list.map((r, n) => <button key={n} type="button" className={n === sel ? 'on' : ''} onClick={() => { setSel(n); setF(r); }}>{(r.at || '').replace('T', ' ')}</button>)}
          </div>
          <button type="button" onClick={() => { setSel(-1); setF({ ...blank, at: stamp() }); setMsg(''); }}>신규기록</button>
        </section>
        <div className="sc cp-f">
          <h4>기본정보</h4>
          <div className="box"><span>{data.info.ptNo} {data.info.name} {data.info.ageSex}</span><span>{data.info.ward} {data.info.bed}</span>{T('at', '발생일시')}</div>
          <h4>발생 당시 상황</h4>
          <div className="box"><span>첫 발견자</span>{R('finder', FINDER)}{T('bcast', '방송시간')}{T('bls', 'BLS 시작')}</div>
          <h4>CPR팀 도착</h4>
          <div className="box">{T('arrive', '도착일시')}<label>지도<input type="text" value={f.lead || ''} onChange={e => set('lead', e.target.value)} /></label></div>
          <h4>처치</h4>
          <div className="box"><span>가슴압박 시작</span>{T('comp', '')}<span>기도유지</span>{R('airway', AIRWAY)}<span>초기 심전도</span>{R('rhythm', RHYTHM)}<label>제세동(회)<input type="number" min="0" value={f.shock || ''} onChange={e => set('shock', e.target.value)} style={{ width: 56 }} /></label>{T('rosc', '자발순환회복')}<span>심정지 후 이송</span>{R('after', AFTER)}</div>
          <h4>추가기록</h4>
          <textarea rows={3} value={f.memo || ''} onChange={e => set('memo', e.target.value)} aria-label="추가기록" />
        </div>
      </div>
      <div className="bar"><span className="msg">{msg}</span><button type="button" className="p" onClick={save}>저장</button><button type="button" onClick={onClose}>종료</button></div>
      <style>{RW_CSS}{`
        .cp-g { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 8px; flex: 1; min-height: 0; }
        .cp-l { display: flex; flex-direction: column; gap: 6px; min-height: 0; border: 1px solid var(--border); padding: 0 0 6px; }
        .cp-l .sc { border: 0; } .cp-l .sc button { display: block; width: 100%; text-align: left; border-radius: 0; border-width: 0 0 1px; font-weight: 400; }
        .cp-l .sc button.on { background: #dbe8f7; } .cp-l > button { margin: 0 6px; }
        .cp h4 { margin: 8px 0 4px; font-size: 12.5px; padding: 0; background: none; border: 0; } .cp-l h4 { margin: 0; padding: 4px 8px; background: #eaf0f7; border-bottom: 1px solid var(--border); }
        .cp-f { padding: 0 8px 8px; } .cp-o { display: inline-flex; gap: 4px 10px; flex-wrap: wrap; }
      `}</style>
    </div>
  );
}
