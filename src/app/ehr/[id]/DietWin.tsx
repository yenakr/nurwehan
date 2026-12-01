'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData, Row } from '../types';

const p2 = (n: number) => String(n).padStart(2, '0');
const MEALS = ['조식', '중식', '석식'];
const CLS = ['금식', '소아식', '고급식', '성인식', '조유식', '식(의사확인)', '경관유동식', '산모식'];
const KINDS = ['일반식', '서양식', '치료식', '검사식'];
const FORMS = ['상식(밥)', '연식(죽)', '유동식(미음)'];
const SPECIAL: { g: string; items: string[] }[] = [
  { g: '주식류(밥)', items: ['수분많이(진밥)', '쌀밥 제공', '잡곡밥 제공', '밥많이', '밥적게'] },
  { g: '반찬류', items: ['반찬 다진 것', '반찬 잘게 썬 것', '생채소 제외', '국물 제외'] },
  { g: '기타', items: ['식기 따로', '수저 제공', '젓가락 제외'] },
];
const TIMES: [string, string, string, string, string][] = [
  ['조식', '당일 06:30', '당일 06:30', '당일 07:15', '당일 07:15 ~ 12:00'],
  ['중식', '당일 10:30', '당일 10:30', '당일 12:00', '당일 12:00 ~ 17:30'],
  ['석식', '당일 16:30', '당일 16:30', '당일 17:30', '당일 17:30 ~ 23:59'],
];

// 식이관리: 환자식과 보호자식의 끼니별 식사를 발행하고, 종료하고, 이력을 본다
export default function DietWin({ data, setData, userName }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string }) {
  const i = data.info;
  const now = vnow();
  const today = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`;
  const [who, setWho] = useState<'환자' | '보호자'>('환자');
  const [meals, setMeals] = useState<string[]>([MEALS[now.getHours() < 10 ? 0 : now.getHours() < 15 ? 1 : 2]]);
  const [cls, setCls] = useState('성인식');
  const [kind, setKind] = useState('일반식');
  const [form, setForm] = useState('연식(죽)');
  const [sp, setSp] = useState<string[]>([]);
  const [req, setReq] = useState('');
  const [alg, setAlg] = useState('');
  const [opt, setOpt] = useState<string[]>([]);
  const [endMeal, setEndMeal] = useState('조식');
  const [msg, setMsg] = useState('');
  const orders = data.dietord.filter(r => r.kind !== '보호자');
  const iss = data.memos.filter(m => m.type === '식사발행');
  const guardOld = data.dietord.filter(r => r.kind === '보호자');
  const hist = (w: string) => iss.filter(m => m.who === w).reverse();
  const name = (cls === '금식' ? '금식' : `${who === '보호자' ? '보호자 ' : ''}${kind} ${form.replace(/\(.*\)/, '')}`.trim());
  const tg = (a: string[], set: (v: string[]) => void, x: string) => set(a.includes(x) ? a.filter(y => y !== x) : [...a, x]);
  const issue = () => {
    if (!meals.length) { setMsg('끼니를 선택하세요'); return; }
    const t = `${p2(now.getHours())}:${p2(now.getMinutes())}`;
    const rows: Row[] = meals.map(m => ({ type: '식사발행', who, date: today, meal: m, name, cls, note: [...sp, ...opt, alg && `알러지 ${alg}`, req].filter(Boolean).join(', '), end: '', author: userName, time: `${today} ${t}` }));
    setData(d => ({ ...d, memos: [...d.memos, ...rows] }));
    setMsg(`${who}식 ${meals.join(', ')} 발행`);
  };
  const endIt = () => {
    const k = [...iss].reverse().find(m => m.who === who && m.meal === endMeal && !m.end);
    if (!k) { setMsg('종료할 식사가 없습니다'); return; }
    setData(d => ({ ...d, memos: d.memos.map(m => (m === k ? { ...m, end: today } : m)) }));
    setMsg(`${who}식 ${endMeal} 종료`);
  };
  const radio = (cur: string, set: (v: string) => void, list: string[]) => list.map(x => <label key={x} className="dw-r"><input type="radio" checked={cur === x} onChange={() => set(x)} />{x}</label>);
  const histTbl = (w: string, old: Row[]) => (
    <table>
      <thead><tr><th>발행일</th><th>종료일</th><th>끼니</th><th>식사명</th><th>비고</th></tr></thead>
      <tbody>
        {hist(w).map((m, k) => <tr key={k}><td>{m.date}</td><td>{m.end}</td><td>{m.meal}</td><td>{m.name}</td><td className="l">{m.note}</td></tr>)}
        {old.map((r, k) => <tr key={`o${k}`}><td>{r.start}</td><td>{r.end}</td><td>{r.note}</td><td>{r.type}</td><td /></tr>)}
        {hist(w).length + old.length === 0 && <tr><td colSpan={5} className="dw-n">No data to display</td></tr>}
      </tbody>
    </table>
  );
  return (
    <div className="dw">
      <div className="dw-top">
        <label><b>환자번호</b><input value={i.ptNo || ''} readOnly style={{ width: 100 }} /><input value={i.name || ''} readOnly style={{ width: 80 }} /></label>
        <label><b>실시일자</b><input value={today} readOnly style={{ width: 110 }} /></label>
        {msg && <span className="dw-msg">{msg}</span>}
      </div>
      <div className="dw-g">
        <div className="dw-c">
          <section><h4>식사구분</h4><div className="dw-b">{radio(who, v => setWho(v as '환자' | '보호자'), ['환자', '보호자'])}</div></section>
          <section><h4>끼니</h4><div className="dw-b">{MEALS.map(m => <label key={m} className="dw-r"><input type="checkbox" checked={meals.includes(m)} onChange={() => tg(meals, setMeals, m)} />{m}</label>)}<span className="dw-s">배식시간 정상</span></div></section>
          <section><h4>식사분류</h4><div className="dw-b dw-3">{radio(cls, setCls, CLS)}</div></section>
          <section><h4>식사종류</h4><div className="dw-b dw-2">{radio(kind, setKind, KINDS)}</div></section>
          <section><h4>식사형태</h4><div className="dw-b dw-3">{radio(form, setForm, FORMS)}</div></section>
          <section><h4>식사상세</h4><table><thead><tr><th>항목</th><th>식사명</th></tr></thead><tbody><tr><td className="dw-n">{cls}</td><td className="sel l">{name}</td></tr></tbody></table></section>
          <section><h4>특이사항</h4>
            <table><thead><tr><th>그룹</th><th>항목</th><th>선택</th></tr></thead>
              <tbody>{SPECIAL.flatMap(g => g.items.map((x, k) => <tr key={g.g + x}>{k === 0 && <td rowSpan={g.items.length}>{g.g}</td>}<td className="l">{x}</td><td><input type="checkbox" checked={sp.includes(x)} onChange={() => tg(sp, setSp, x)} /></td></tr>))}</tbody>
            </table>
          </section>
          <section><h4>병동 요청사항(영양팀에서 확인후 적용여부 결정됩니다.)</h4><textarea value={req} onChange={e => setReq(e.target.value)} rows={3} aria-label="병동 요청사항" /></section>
        </div>
        <div className="dw-c">
          <section><h4>특식여부선택</h4><div className="dw-b"><label className="dw-r"><input type="radio" checked readOnly />일반</label></div></section>
          <section><h4>알러지 식품</h4><textarea value={alg} onChange={e => setAlg(e.target.value)} rows={3} aria-label="알러지 식품" /></section>
          <section><h4>추가옵션</h4><div className="dw-b">{['식기소독', '1회용식기'].map(x => <label key={x} className="dw-r"><input type="checkbox" checked={opt.includes(x)} onChange={() => tg(opt, setOpt, x)} />{x}</label>)}</div></section>
        </div>
        <div className="dw-c">
          <section><h4>의사식사처방</h4>
            <table><thead><tr><th>처방일자</th><th>식사명</th><th>처방의</th><th>Kcal</th></tr></thead>
              <tbody>
                {orders.map((r, k) => <tr key={k}><td>{r.start}</td><td className="l">{r.type}</td><td>{r.by}</td><td>{r.kcal || ''}</td></tr>)}
                {orders.length === 0 && <tr><td colSpan={4} className="dw-n">No data to display</td></tr>}
              </tbody>
            </table>
          </section>
          <section><h4>환자식 식사력</h4>{histTbl('환자', [])}</section>
          <section><h4>보호자식 식사력</h4>{histTbl('보호자', guardOld)}</section>
          <section><h4>식사신청시간안내</h4>
            <table><thead><tr><th /><th>일반식(영양팀 접수시작)</th><th>일반식(마감시간)</th><th>추가식(신청가능시간)</th></tr></thead>
              <tbody>{TIMES.map(t => <tr key={t[0]}><td><b>{t[0]}</b></td><td>{t[2]}</td><td>{t[3]}</td><td>{t[4]}</td></tr>)}</tbody>
            </table>
          </section>
        </div>
      </div>
      <div className="dw-f">
        <span>{who}식</span>
        <label>종료일자<input value={today} readOnly style={{ width: 110 }} /></label>
        <select value={endMeal} onChange={e => setEndMeal(e.target.value)} aria-label="종료 끼니">{MEALS.map(m => <option key={m}>{m}</option>)}</select>
        <button type="button" onClick={endIt}>식사종료</button>
        <span style={{ flex: 1 }} />
        <button type="button" className="p" onClick={issue}>식사발행</button>
      </div>
      <style>{`
        .dw { padding: 10px 12px; font-size: 12.5px; box-sizing: border-box; }
        .dw-top { display: flex; gap: 14px; align-items: center; margin-bottom: 8px; flex-wrap: wrap; }
        .dw-top label { display: inline-flex; gap: 6px; align-items: center; }
        .dw-top input, .dw-f input { padding: 3px 6px; border: 1px solid var(--border); border-radius: 3px; font: inherit; background: #f6f8fb; }
        .dw-msg { margin-left: auto; color: var(--primary); font-weight: 700; }
        .dw-g { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 10px; align-items: start; }
        .dw-c { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
        .dw section { border: 1px solid var(--border); background: #fff; min-width: 0; }
        .dw h4 { margin: 0; padding: 5px 8px; background: #eaf0f7; border-bottom: 1px solid var(--border); font-size: 12.5px; }
        .dw-b { display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 7px 10px; align-items: center; }
        .dw-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); } .dw-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .dw-r { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
        .dw-s { margin-left: auto; color: var(--sub-text); }
        .dw table { width: 100%; border-collapse: collapse; min-width: 0 !important; }
        .dw th { background: #f3f6fa; padding: 4px 6px; border: 1px solid var(--border); font-weight: 600; }
        .dw td { padding: 4px 6px; border: 1px solid var(--border); text-align: center; }
        .dw td.l { text-align: left; } .dw td.sel { background: #dbe7f5; } .dw td.dw-n { color: var(--sub-text); }
        .dw textarea { width: 100%; box-sizing: border-box; border: 0; padding: 6px 8px; font: inherit; resize: vertical; }
        .dw-f { position: sticky; bottom: 0; z-index: 3; background: #fff; display: flex; align-items: center; gap: 10px; margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--border); flex-wrap: wrap; }
        .dw-f button { border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 4px 14px; font: inherit; cursor: pointer; }
        .dw-f button.p { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
        .dw-f select { padding: 3px 6px; }
      `}</style>
    </div>
  );
}
