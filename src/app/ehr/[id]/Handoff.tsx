'use client';

import type { Dispatch, SetStateAction } from 'react';
import type { ChartData, Row } from '../types';
import { RichMemo } from './NurseExtras';

const PMH = ['고혈압', '당뇨', '결핵', '간염'];
const AIDS = ['의치', '보청기', '목발', '지팡이', '의족', '의수', '의안', 'Walker', '인슐린펌프', 'Brace', '기타'];
const DEVS = ['신경자극기', '인공와우', '인공판막', '심장박동기', '유방조직확장기', '신체내외 금속물질', '기관절개관', '중심정맥관', '배액관', '인공영양관', 'VAD', '기타'];
const csv = (v?: string) => (v || '').split(',').filter(Boolean);
const sum = (t: string) => (t.match(/\d[\d,]*/g) || []).reduce((a, x) => a + Number(x.replace(/,/g, '')), 0);

// 간호인수인계: 환자 한 명의 인수인계에 필요한 정보를 한 화면에 모아 보여 준다
export default function Handoff({ data, setData, memo, onMemo }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; memo: string; onMemo: (v: string) => void }) {
  const i = data.info;
  const set = (k: string, v: string) => setData(d => ({ ...d, info: { ...d.info, [k]: v } }));
  const toggle = (k: string, x: string, cur: string[]) => set(k, (cur.includes(x) ? cur.filter(y => y !== x) : [...cur, x]).join(','));
  const pmhOn = i.pmhChk !== undefined ? csv(i.pmhChk) : PMH.filter(k => new RegExp(`${k}\\(유`).test(i.pmh || ''));
  const aids = csv(i.aids);
  const devs = csv(i.devs);
  const hpi = i.hpi !== undefined ? i.hpi : [i.cc && `C.C: ${i.cc}`, data.progress[0]?.text].filter(Boolean).join('\n');
  const vit = [...data.vitals].filter(r => r.time).sort((a, b) => (a.time || '').localeCompare(b.time || '')).slice(-1)[0];
  const [sb, db] = (vit?.bp || '').split('/');
  const meds = data.orders.filter(o => o.kind !== 'sec' && o.kind !== 'memo' && o.pri !== 'D/C' && o.st !== '취소' && (o.dose || o.route) && !/^check/i.test(o.name || ''));
  const lines = data.lines.filter(l => l.st !== '제거');
  const ioRows = [...data.io].filter(r => r.time).sort((a, b) => (b.time || '').localeCompare(a.time || '')).slice(0, 4);
  const pain = data.vitals.filter(r => r.time && r.pain).slice(-3).reverse();
  const last = (k: string) => (data.forms?.[k] || [])[0];
  const morse = last('morse'); const braden = last('braden');
  const mScore = (r?: Row) => (r ? String(Object.keys(r).filter(k => /^q\d+$/.test(k)).reduce((a, k) => a + Number(r[k] || 0), 0)) : '');
  const nut = data.nutrition;
  const yn = (k: string, label: string) => (
    <span className="ho-yn">
      <label><input type="checkbox" checked={i[k] !== '유'} onChange={() => set(k, '무')} />무</label>
      <label><input type="checkbox" checked={i[k] === '유'} onChange={() => set(k, '유')} />{label}</label>
    </span>
  );
  return (
    <div className="ho">
      <div className="ho-c">
        <section>
          <h4>현병력</h4>
          <textarea value={hpi} onChange={e => set('hpi', e.target.value)} aria-label="현병력" rows={5} />
        </section>
        <section>
          <h4>과거력<span className="ho-ck">{PMH.map(k => <label key={k}><input type="checkbox" checked={pmhOn.includes(k)} onChange={() => toggle('pmhChk', k, pmhOn)} />{k}</label>)}</span></h4>
          <div className="ho-2">
            <textarea value={i.pmh || ''} onChange={e => set('pmh', e.target.value)} aria-label="과거력" rows={4} />
            <table>
              <thead><tr><th>입원일자</th><th>진료과</th><th>지정의</th><th>주상병명</th></tr></thead>
              <tbody><tr><td>{i.admit}</td><td>{i.dept}</td><td>{i.doctor}</td><td>{i.dx}</td></tr></tbody>
            </table>
          </div>
        </section>
        <section>
          <h4>가족력<span className="ho-ck">암 가족력 {yn('fhCa', '유')}</span></h4>
          <textarea value={i.fhx || ''} onChange={e => set('fhx', e.target.value)} aria-label="가족력" rows={2} />
        </section>
        <section>
          <h4>약학식별</h4>
          <table>
            <thead><tr><th>약품명</th><th>처방일</th><th>진료과</th><th>처방의</th><th>잔여</th></tr></thead>
            <tbody>
              {meds.map((o, k) => <tr key={k}><td>{o.name}</td><td>{i.orderDate || i.admit}</td><td>{i.dept}</td><td>{i.doctor}</td><td /></tr>)}
              {meds.length === 0 && <tr><td colSpan={5} className="ho-n">No data to display</td></tr>}
            </tbody>
          </table>
        </section>
        <section>
          <h4>보조기구{yn('aidYn', '유')}</h4>
          <div className="ho-g">{AIDS.map(k => <label key={k}><input type="checkbox" checked={aids.includes(k)} onChange={() => toggle('aids', k, aids)} />{k}</label>)}</div>
          <h4>삽입관/장치{yn('devYn', '유')}</h4>
          <div className="ho-g">{DEVS.map(k => <label key={k}><input type="checkbox" checked={devs.includes(k)} onChange={() => toggle('devs', k, devs)} />{k}</label>)}</div>
        </section>
      </div>
      <div className="ho-c">
        <section>
          <h4>Line &amp; Tube, Dressing</h4>
          <table>
            <thead><tr><th>정규활동명</th><th>정규활동항목명</th><th>위치</th><th>삽입일자</th><th>제거일자</th></tr></thead>
            <tbody>
              {lines.map((l, k) => <tr key={k}><td>{/IV|PICC|CVC|Port|catheter|정맥/i.test(l.kind || '') ? 'Line' : 'Tube'}</td><td>{l.kind}</td><td>{l.site}</td><td>{l.ins}</td><td>{l.out}</td></tr>)}
              {data.wounds.map((w, k) => <tr key={`w${k}`}><td>Dressing</td><td>{w.kind}</td><td>{w.site}</td><td>{(w.time || '').slice(0, 10)}</td><td /></tr>)}
              {lines.length + data.wounds.length === 0 && <tr><td colSpan={5} className="ho-n">No data to display</td></tr>}
            </tbody>
          </table>
        </section>
        <section>
          <h4>임상관찰</h4>
          <table>
            <thead><tr><th>측정일시</th><th>SBP</th><th>DBP</th><th>PR</th><th>RR</th><th>BT</th><th>SpO2</th></tr></thead>
            <tbody>{vit ? <tr><td>{vit.time}</td><td>{sb}</td><td>{db}</td><td>{vit.hr}</td><td>{vit.rr}</td><td>{vit.bt}</td><td>{vit.spo2}</td></tr> : <tr><td colSpan={7} className="ho-n">No data to display</td></tr>}</tbody>
          </table>
        </section>
        <section>
          <h4>I/O</h4>
          <table>
            <thead><tr><th>기록일시</th><th>INTAKE 합계</th><th>OUTPUT 합계</th></tr></thead>
            <tbody>
              {ioRows.map((r, k) => <tr key={k}><td>{r.time}</td><td>{sum(r.intake || '')}</td><td>{sum(r.output || '')}</td></tr>)}
              {ioRows.length === 0 && <tr><td colSpan={3} className="ho-n">No data to display</td></tr>}
            </tbody>
          </table>
        </section>
        <section>
          <h4>통증 욕창 낙상</h4>
          <table>
            <thead><tr><th>기록일자</th><th>통증</th><th>욕창</th><th>낙상</th></tr></thead>
            <tbody>
              {pain.map((r, k) => <tr key={k}><td>{r.time}</td><td>{r.pain}</td><td>{k === 0 ? mScore(braden) : ''}</td><td>{k === 0 ? mScore(morse) : ''}</td></tr>)}
              {pain.length === 0 && <tr><td colSpan={4} className="ho-n">No data to display</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
      <div className="ho-c">
        <section>
          <h4>영양평가</h4>
          <table>
            <thead><tr><th>평가일시</th><th>내용</th></tr></thead>
            <tbody>
              {nut.map((n, k) => <tr key={k}><td>{n.time}</td><td className="ho-t">{n.text}</td></tr>)}
              {nut.length === 0 && <tr><td colSpan={2} className="ho-n">No data to display</td></tr>}
            </tbody>
          </table>
        </section>
        <section className="ho-m">
          <h4>인수인계 메모</h4>
          <RichMemo value={memo} onChange={onMemo} />
        </section>
      </div>
      <style>{`
        .ho { display: grid; grid-template-columns: repeat(auto-fit, minmax(330px, 1fr)); gap: 12px; padding: 10px 12px; font-size: 12.5px; align-items: start; box-sizing: border-box; }
        .ho-c { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
        .ho section { border: 1px solid var(--border); background: #fff; min-width: 0; }
        .ho h4 { margin: 0; padding: 5px 8px; background: #eaf0f7; border-bottom: 1px solid var(--border); font-size: 12.5px; display: flex; align-items: center; gap: 12px; }
        .ho-ck, .ho-yn { margin-left: auto; display: inline-flex; gap: 10px; font-weight: 400; }
        .ho label { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }
        .ho textarea { width: 100%; box-sizing: border-box; border: 0; padding: 6px 8px; font: inherit; line-height: 1.5; resize: vertical; background: #fff; }
        .ho-2 { display: grid; grid-template-columns: minmax(0, 1fr); }
        .ho table { width: 100%; border-collapse: collapse; min-width: 0 !important; }
        .ho th { background: #f3f6fa; padding: 4px 6px; border: 1px solid var(--border); font-weight: 600; white-space: nowrap; }
        .ho td { padding: 4px 6px; border: 1px solid var(--border); text-align: center; }
        .ho td.ho-t { text-align: left; white-space: pre-wrap; line-height: 1.5; }
        .ho td.ho-n { color: var(--sub-text); padding: 14px; }
        .ho-g { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 6px 8px; padding: 8px; }
        .ho-m .rm-ed { min-height: 240px; border-radius: 0; }
        .ho-m .rm { padding: 6px; }
      `}</style>
    </div>
  );
}
