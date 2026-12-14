'use client';

import { useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData, Row } from '../types';

const p2 = (n: number) => String(n).padStart(2, '0');
const MEALS = ['조식', '중식', '석식'];
const CLS = ['성인식', '소아식', '고급식', '조유식', '산모식', '경관유동식', '금식'];
const KINDS = ['일반식', '치료식', '검사식', '서양식'];
const FORMS = ['상식(밥)', '연식(죽)', '유동식(미음)'];
const SPECIAL = ['진밥', '쌀밥', '잡곡밥', '밥 많이', '밥 적게', '반찬 다진 것', '반찬 잘게 썬 것', '생채소 제외', '국물 제외', '식기 따로', '수저 제공', '젓가락 제외'];
const OPTS = ['식기소독', '1회용식기'];

// 식사발행: 환자식과 보호자식의 끼니별 식사를 발행하고, 종료하고, 이력을 본다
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
  const chips = (cur: string, set: (v: string) => void, list: string[]) => list.map(x => <button key={x} type="button" className={`dw-c${cur === x ? ' on' : ''}`} onClick={() => set(x)}>{x}</button>);
  const multi = (cur: string[], set: (v: string[]) => void, list: string[]) => list.map(x => <button key={x} type="button" className={`dw-c${cur.includes(x) ? ' on' : ''}`} onClick={() => tg(cur, set, x)}>{x}</button>);
  const histList = (w: string, old: Row[]) => {
    const rows = [...hist(w).map(m => ({ d: m.date, e: m.end, m: m.meal, n: m.name, o: m.note })), ...old.map(r => ({ d: r.start, e: r.end, m: r.note, n: r.type, o: '' }))];
    if (!rows.length) return <p className="dw-n">내용 없음</p>;
    return <ul>{rows.map((r, k) => <li key={k}><b>{r.m}</b> {r.n}<span>{r.d}{r.e ? `, ${r.e} 종료` : ''}</span>{r.o && <em>{r.o}</em>}</li>)}</ul>;
  };
  return (
    <div className="dw">
      <div className="dw-hd"><b>{i.name || ''}</b><span>{i.ptNo || ''}</span><span>{today}</span>{msg && <i>{msg}</i>}</div>
      <div className="dw-g">
        <div className="dw-l">
          <div className="dw-s"><h4>대상</h4><div>{chips(who, v => setWho(v as '환자' | '보호자'), ['환자', '보호자'])}</div></div>
          <div className="dw-s"><h4>끼니</h4><div>{multi(meals, setMeals, MEALS)}</div></div>
          <div className="dw-s"><h4>식사분류</h4><div>{chips(cls, setCls, CLS)}</div></div>
          {cls !== '금식' && <>
            <div className="dw-s"><h4>식사종류</h4><div>{chips(kind, setKind, KINDS)}</div></div>
            <div className="dw-s"><h4>식사형태</h4><div>{chips(form, setForm, FORMS)}</div></div>
            <div className="dw-s"><h4>특이사항</h4><div>{multi(sp, setSp, SPECIAL)}</div></div>
          </>}
          <div className="dw-s"><h4>추가옵션</h4><div>{multi(opt, setOpt, OPTS)}</div></div>
          <div className="dw-s"><h4>알러지 식품</h4><textarea value={alg} onChange={e => setAlg(e.target.value)} rows={2} aria-label="알러지 식품" /></div>
          <div className="dw-s"><h4>병동 요청사항</h4><textarea value={req} onChange={e => setReq(e.target.value)} rows={2} aria-label="병동 요청사항" /></div>
          <div className="dw-f"><span>{name}</span><button type="button" className="p" onClick={issue}>식사 발행</button></div>
        </div>
        <div className="dw-r">
          <div className="dw-s"><h4>의사 식사처방</h4>
            {orders.length ? <ul>{orders.map((r, k) => <li key={k}><b>{r.type}</b><span>{r.start}{r.by ? `, ${r.by}` : ''}{r.kcal ? `, ${r.kcal}kcal` : ''}</span></li>)}</ul> : <p className="dw-n">내용 없음</p>}
          </div>
          <div className="dw-s"><h4>환자식 식사력</h4>{histList('환자', [])}</div>
          <div className="dw-s"><h4>보호자식 식사력</h4>{histList('보호자', guardOld)}</div>
          <div className="dw-s"><h4>식사 종료</h4>
            <div className="dw-e">
              {MEALS.map(m => <button key={m} type="button" className={`dw-c${endMeal === m ? ' on' : ''}`} onClick={() => setEndMeal(m)}>{m}</button>)}
              <button type="button" className="dw-end" onClick={endIt}>{who}식 종료</button>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .dw { padding: 16px 20px 20px; font-size: 13px; box-sizing: border-box; color: #333d4b; }
        .dw-hd { display: flex; gap: 12px; align-items: baseline; margin-bottom: 14px; } .dw-hd b { font-size: 18px; font-weight: 800; color: #191f28; } .dw-hd span { color: #8b95a1; } .dw-hd i { margin-left: auto; font-style: normal; color: var(--primary); font-weight: 700; }
        .dw-g { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 16px; align-items: start; }
        @media (max-width: 820px) { .dw-g { grid-template-columns: 1fr; } }
        .dw-l, .dw-r { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
        .dw-s { background: #fff; border: 1px solid var(--border); border-radius: 14px; padding: 12px 14px; }
        .dw-s h4 { margin: 0 0 8px; font-size: 12.5px; font-weight: 700; color: #6b7684; }
        .dw-s > div { display: flex; flex-wrap: wrap; gap: 6px; }
        .dw-c { border: 1px solid var(--border); background: #fff; color: #4e5968; border-radius: 999px; padding: 6px 13px; font: inherit; font-size: 13px; cursor: pointer; }
        .dw-c.on { border-color: var(--primary); color: var(--primary); font-weight: 700; box-shadow: inset 0 0 0 1px var(--primary); }
        .dw textarea { width: 100%; box-sizing: border-box; border: 1px solid var(--border); border-radius: 10px; padding: 8px 10px; font: inherit; resize: vertical; }
        .dw ul { list-style: none; margin: 0; padding: 0; display: block; } .dw li { padding: 8px 0; border-top: 1px solid #f2f4f6; line-height: 1.5; } .dw li:first-child { border-top: 0; padding-top: 0; }
        .dw li span { display: block; color: #8b95a1; font-size: 12px; } .dw li em { display: block; font-style: normal; color: #6b7684; font-size: 12px; }
        .dw-n { margin: 0; color: #8b95a1; }
        .dw-f { position: sticky; bottom: 0; display: flex !important; align-items: center; justify-content: space-between; gap: 10px; background: #fff; border: 1px solid var(--border); border-radius: 14px; padding: 10px 14px; }
        .dw-f span { color: #4e5968; font-weight: 600; } .dw-f button { border: 0; border-radius: 12px; padding: 10px 22px; font: inherit; font-weight: 700; background: var(--primary); color: #fff; cursor: pointer; }
        .dw-e { align-items: center; } .dw-end { margin-left: auto; border: 1px solid var(--border); background: #fff; border-radius: 10px; padding: 6px 14px; font: inherit; font-weight: 600; cursor: pointer; }
      `}</style>
    </div>
  );
}
