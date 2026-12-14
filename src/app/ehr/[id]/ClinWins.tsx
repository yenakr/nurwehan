'use client';

import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData, Row } from '../types';
import { narcOf } from '../narc';
import { freqCode, usageOf, USAGE_MAP } from '../usage';
import { WARDS } from '../samples';
import { DEPTS } from '../directory';
import { RW_CSS } from './RefWins';
import { NANDA } from '../nanda';
import { CARE_DX } from '../phrases';

type SD = Dispatch<SetStateAction<ChartData>>;
type P = { data: ChartData; setData: SD; userName: string; onClose: () => void };

const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = () => { const t = vnow(); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };
const today = () => stamp().slice(0, 10);
const rowsOf = (d: ChartData, k: string): Row[] => d.forms?.[k] || [];
const putRows = (setData: SD, k: string, f: (r: Row[]) => Row[]) => setData(d => ({ ...d, forms: { ...d.forms, [k]: f(d.forms?.[k] || []) } }));
const NONE = '내용 없음';

// ─── Caution 관리 (감염병 caution, 격리 현황) ───
const CAUTIONS = ['CRE', 'CPE', 'MRSA', 'VRE', 'C. difficile', '결핵(TB)', 'Influenza', 'COVID-19', '옴', '수두', '기타'];
export function CautionWin({ data, setData, userName, onClose }: P) {
  const cau = rowsOf(data, 'caution');
  const iso = rowsOf(data, 'isolation');
  const [cat, setCat] = useState(CAUTIONS[0]);
  const [cm, setCm] = useState('');
  const [needIso, setNeedIso] = useState(false);
  const [sel, setSel] = useState(-1);
  const [all, setAll] = useState(false);
  const [msg, setMsg] = useState('');
  const cur = cau.map((r, i) => ({ r, i })).filter(({ r }) => r.st !== '해제');
  const old = cau.map((r, i) => ({ r, i })).filter(({ r }) => r.st === '해제');
  const add = () => {
    if (cur.some(({ r }) => r.cat === cat)) { setMsg('이미 등록된 caution입니다'); return; }
    putRows(setData, 'caution', rs => [...rs, { cat, time: stamp(), cmt: cm.trim(), iso: needIso ? 'Y' : '', st: '', by: userName }]);
    setCm(''); setNeedIso(false); setMsg('등록되었습니다');
  };
  const release = () => {
    if (sel < 0 || cau[sel]?.st === '해제') { setMsg('해제할 caution을 선택해 주세요'); return; }
    putRows(setData, 'caution', rs => rs.map((r, i) => (i === sel ? { ...r, st: '해제', out: stamp() } : r)));
    setSel(-1); setMsg('해제되었습니다');
  };
  const reqIso = () => {
    if (iso.some(r => !r.out)) { setMsg('격리 중입니다'); return; }
    putRows(setData, 'isolation', rs => [...rs, { req: stamp(), in: '', out: '', by: userName }]);
    setMsg('격리가 의뢰되었습니다');
  };
  const enter = (i: number) => putRows(setData, 'isolation', rs => rs.map((r, j) => (j === i ? { ...r, in: stamp() } : r)));
  const relIso = () => {
    const k = iso.findIndex(r => !r.out);
    if (k < 0) { setMsg('격리 중인 내역이 없습니다'); return; }
    putRows(setData, 'isolation', rs => rs.map((r, j) => (j === k ? { ...r, out: stamp() } : r)));
    setMsg('격리가 해제되었습니다');
  };
  return (
    <div className="rw">
      <div className="rw-q"><b>Caution 현황</b><span className="msg" style={{ marginLeft: 'auto' }}>{msg}</span><button type="button" onClick={release}>Caution 해제</button></div>
      <div className="sc" style={{ flex: 'none', maxHeight: 180 }}>
        <table>
          <thead><tr><th>순번</th><th>분류</th><th>등록일시</th><th>관리자 comment</th><th>격리필요</th></tr></thead>
          <tbody>
            {cur.map(({ r, i }, n) => <tr key={i} onClick={() => setSel(i)} style={{ cursor: 'pointer', background: sel === i ? '#e8f0f9' : undefined }}><td className="c">{n + 1}</td><td className="c"><b>{r.cat}</b></td><td className="c">{r.time}</td><td>{r.cmt}</td><td className="c">{r.iso === 'Y' ? '필요' : ''}</td></tr>)}
            {cur.length === 0 && <tr><td colSpan={5} className="none">{NONE}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="box">
        <h5>감염병 검색/등록</h5>
        <label>분류<select value={cat} onChange={e => setCat(e.target.value)}>{CAUTIONS.map(c => <option key={c}>{c}</option>)}</select></label>
        <label>comment<input type="text" style={{ width: 220 }} value={cm} onChange={e => setCm(e.target.value)} /></label>
        <label><input type="checkbox" checked={needIso} onChange={e => setNeedIso(e.target.checked)} />격리필요</label>
        <button type="button" className="p" onClick={add}>등록</button>
        <button type="button" style={{ marginLeft: 'auto' }} onClick={() => setAll(v => !v)} aria-pressed={all}>전체 감염병 조회</button>
        {all && <div style={{ flex: '0 0 100%' }}>{CAUTIONS.map(c => <span key={c} style={{ display: 'inline-block', margin: '2px 10px 2px 0' }}>{c}</span>)}</div>}
      </div>
      <b>Caution 이력</b>
      <div className="sc" style={{ flex: 'none', maxHeight: 130 }}>
        <table>
          <thead><tr><th>분류</th><th>등록일시</th><th>해제일시</th><th>관리자 comment</th><th>등록자</th></tr></thead>
          <tbody>
            {old.map(({ r, i }) => <tr key={i}><td className="c">{r.cat}</td><td className="c">{r.time}</td><td className="c">{r.out}</td><td>{r.cmt}</td><td className="c">{r.by}</td></tr>)}
            {old.length === 0 && <tr><td colSpan={5} className="none">{NONE}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="rw-q"><b>격리현황</b><span style={{ marginLeft: 'auto' }} /><button type="button" onClick={reqIso}>격리의뢰</button><button type="button" onClick={relIso}>격리해제</button></div>
      <div className="sc" style={{ flex: 'none', maxHeight: 130 }}>
        <table>
          <thead><tr><th>의뢰일시</th><th>입실</th><th>퇴실</th><th>의뢰자</th></tr></thead>
          <tbody>
            {iso.map((r, i) => <tr key={i}><td className="c">{r.req}</td><td className="c">{r.in || (!r.out && <button type="button" onClick={() => enter(i)}>입실</button>)}</td><td className="c">{r.out}</td><td className="c">{r.by}</td></tr>)}
            {iso.length === 0 && <tr><td colSpan={4} className="none">{NONE}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="bar"><button type="button" onClick={onClose}>종료</button></div>
      <style>{RW_CSS}</style>
    </div>
  );
}

// ─── 알레르기 관리 ───
const ALG_TABS = ['감염', '약물이상반응', '일반'] as const;
const GEN_KINDS = ['식품', '혈액', '환경', '기타'];
export function AllergyWin({ data, setData, userName, onClose }: P) {
  const [tab, setTab] = useState<(typeof ALG_TABS)[number]>('약물이상반응');
  const al = rowsOf(data, 'allergy');
  const [f, setF] = useState({ kind: '약물이상반응', drug: '', step: '확인', date: today(), info: '', sev: '중등도' });
  const [ast, setAst] = useState({ drug: '', date: today(), res: 'SKIN(-)', cmt: '' });
  const [g, setG] = useState({ kind: GEN_KINDS[0], text: '' });
  const [msg, setMsg] = useState('');
  const cau = rowsOf(data, 'caution');
  const addDrug = () => {
    if (!f.drug.trim()) { setMsg('약품명을 입력해 주세요'); return; }
    putRows(setData, 'allergy', rs => [...rs, { tab: 'drug', ...f, by: userName }]);
    setF({ ...f, drug: '', info: '' }); setMsg('저장되었습니다');
  };
  const addAst = () => {
    if (!ast.drug.trim()) { setMsg('약물명을 입력해 주세요'); return; }
    putRows(setData, 'allergy', rs => [...rs, { tab: 'ast', ...ast, by: userName }]);
    setAst({ ...ast, drug: '', cmt: '' }); setMsg('저장되었습니다');
  };
  const addGen = () => {
    if (!g.text.trim()) { setMsg('내용을 입력해 주세요'); return; }
    putRows(setData, 'allergy', rs => [...rs, { tab: 'gen', ...g, date: today(), by: userName }]);
    setG({ ...g, text: '' }); setMsg('저장되었습니다');
  };
  const del = (i: number) => putRows(setData, 'allergy', rs => rs.filter((_, j) => j !== i));
  const part = (t: string) => al.map((r, i) => ({ r, i })).filter(({ r }) => r.tab === t);
  return (
    <div className="rw">
      <div className="rw-q" role="tablist">
        {ALG_TABS.map(t => <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'p' : ''} onClick={() => { setTab(t); setMsg(''); }}>{t}</button>)}
        <span className="msg" style={{ marginLeft: 'auto' }}>{msg}</span>
      </div>
      {tab === '감염' && (
        <div className="sc"><table>
          <thead><tr><th>분류</th><th>등록일시</th><th>상태</th><th>관리자 comment</th></tr></thead>
          <tbody>
            {cau.map((r, i) => <tr key={i}><td className="c">{r.cat}</td><td className="c">{r.time}</td><td className="c">{r.st === '해제' ? '해제' : '현재'}</td><td>{r.cmt}</td></tr>)}
            {cau.length === 0 && <tr><td colSpan={4} className="none">{NONE}</td></tr>}
          </tbody>
        </table></div>
      )}
      {tab === '약물이상반응' && (
        <>
          <div className="box">
            <h5>약물이상반응 입력</h5>
            <label>구분<select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option>약물이상반응</option><option>부작용</option></select></label>
            <label>약품명<input type="text" value={f.drug} onChange={e => setF({ ...f, drug: e.target.value })} /></label>
            <label>진행단계<select value={f.step} onChange={e => setF({ ...f, step: e.target.value })}><option>의심</option><option>확인</option></select></label>
            <label>발생일<input type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></label>
            <label>심각도<select value={f.sev} onChange={e => setF({ ...f, sev: e.target.value })}><option>경증</option><option>중등도</option><option>중증</option></select></label>
            <label style={{ flex: '0 0 100%' }}>유해반응정보<input type="text" style={{ flex: 1 }} value={f.info} onChange={e => setF({ ...f, info: e.target.value })} /></label>
            <button type="button" className="p" onClick={addDrug}>입력</button>
          </div>
          <div className="sc"><table>
            <thead><tr><th>구분</th><th>약품명</th><th>진행단계</th><th>발생일</th><th>유해반응정보</th><th>심각도</th><th /></tr></thead>
            <tbody>
              {part('drug').map(({ r, i }) => <tr key={i}><td className="c">{r.kind}</td><td>{r.drug}</td><td className="c">{r.step}</td><td className="c">{r.date}</td><td>{r.info}</td><td className="c">{r.sev}</td><td className="c"><button type="button" onClick={() => del(i)}>삭제</button></td></tr>)}
              {part('drug').length === 0 && <tr><td colSpan={7} className="none">{NONE}</td></tr>}
            </tbody>
          </table></div>
          <div className="box">
            <h5>AST 시행여부</h5>
            <label>약물명<input type="text" value={ast.drug} onChange={e => setAst({ ...ast, drug: e.target.value })} /></label>
            <label>결과<select value={ast.res} onChange={e => setAst({ ...ast, res: e.target.value })}><option>SKIN(+)</option><option>SKIN(-)</option></select></label>
            <label>발생일자<input type="date" value={ast.date} onChange={e => setAst({ ...ast, date: e.target.value })} /></label>
            <label>comment<input type="text" value={ast.cmt} onChange={e => setAst({ ...ast, cmt: e.target.value })} /></label>
            <button type="button" className="p" onClick={addAst}>입력</button>
          </div>
          <div className="sc"><table>
            <thead><tr><th>SKIN(+)</th><th>SKIN(-)</th></tr></thead>
            <tbody><tr>
              {(['SKIN(+)', 'SKIN(-)'] as const).map(k => (
                <td key={k} style={{ verticalAlign: 'top', width: '50%' }}>
                  {part('ast').filter(({ r }) => r.res === k).map(({ r, i }) => <div key={i}>{r.drug} {r.date} {r.cmt} <button type="button" onClick={() => del(i)}>삭제</button></div>)}
                </td>
              ))}
            </tr></tbody>
          </table></div>
        </>
      )}
      {tab === '일반' && (
        <>
          <div className="box">
            <h5>알레르기 입력</h5>
            <label>구분<select value={g.kind} onChange={e => setG({ ...g, kind: e.target.value })}>{GEN_KINDS.map(k => <option key={k}>{k}</option>)}</select></label>
            <label>내용<input type="text" style={{ width: 260 }} value={g.text} onChange={e => setG({ ...g, text: e.target.value })} /></label>
            <button type="button" className="p" onClick={addGen}>입력</button>
          </div>
          <div className="sc"><table>
            <thead><tr><th>구분</th><th>내용</th><th>등록일</th><th>등록자</th><th /></tr></thead>
            <tbody>
              {part('gen').map(({ r, i }) => <tr key={i}><td className="c">{r.kind}</td><td>{r.text}</td><td className="c">{r.date}</td><td className="c">{r.by}</td><td className="c"><button type="button" onClick={() => del(i)}>삭제</button></td></tr>)}
              {part('gen').length === 0 && <tr><td colSpan={5} className="none">{NONE}</td></tr>}
            </tbody>
          </table></div>
        </>
      )}
      <div className="bar"><button type="button" onClick={onClose}>종료</button></div>
      <style>{RW_CSS}</style>
    </div>
  );
}

// ─── Checklist (수술 전, 검사 전 확인 목록) ───
const CK_DEF = ['MN NPO', 'AST'];
const CK_SETS = ['CT(조영제 사용)', 'PET-CT', 'VESS 식이 검사'];
const CK_NOTE: Record<string, string> = { 'VESS 식이 검사': '아침식사 이후 NPO\nVESS 식이 검사실로 2시간 전 대기\n앉을 수 있는 환자만 검사 가능\nL-tube 제거' };
export function ChecklistWin({ data, setData, userName, onClose, initMode }: P & { initMode?: 'set' | 'hist' | '' }) {
  const rows = rowsOf(data, 'checklist');
  const [ward, setWard] = useState(data.info.ward || WARDS[0].name);
  const [nm, setNm] = useState('');
  const [hit, setHit] = useState<string[] | null>(null);
  const [pick, setPick] = useState<string[]>([]);
  const [setOpen, setSetOpen] = useState(initMode === 'set');
  const [hist, setHist] = useState(initMode === 'hist');
  const [msg, setMsg] = useState('');
  const items: Row[] = rows.length ? rows : CK_DEF.map(n => ({ name: n, done: "" }));
  const commit = (rs: Row[]) => putRows(setData, 'checklist', () => rs);
  const toggle = (i: number) => commit(items.map((r, j) => (j === i ? { ...r, done: r.done ? '' : `${stamp()} ${userName}` } : r)));
  const addPicked = () => {
    const add = pick.filter(n => !items.some(r => r.name === n)).map(n => ({ name: n, done: '', note: CK_NOTE[n] || '' }));
    if (!add.length) { setMsg('추가할 체크리스트를 선택해 주세요'); return; }
    commit([...items, ...add]); setPick([]); setSetOpen(false); setMsg('추가되었습니다');
  };
  const list = (hit ?? CK_SETS);
  const find = () => { const k = nm.trim().toLowerCase(); setHit(k ? CK_SETS.filter(n => n.toLowerCase().includes(k)) : null); };
  if (setOpen) {
    return (
      <div className="rw">
        <div className="rw-q"><b>병동환자별 checklist set 등록</b><span className="msg" style={{ marginLeft: 'auto' }}>{msg}</span></div>
        <div className="box">
          <label>병동<select value={ward} onChange={e => setWard(e.target.value)}>{WARDS.map(w => <option key={w.name}>{w.name}</option>)}</select></label>
          <label>체크리스트명<input type="text" value={nm} onChange={e => setNm(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') find(); }} /></label>
          <button type="button" onClick={find}>조회</button>
        </div>
        <div className="sc"><table>
          <thead><tr><th style={{ width: 50 }}>선택</th><th>체크리스트명</th></tr></thead>
          <tbody>
            {list.map(n => <tr key={n}><td className="c"><input type="checkbox" checked={pick.includes(n)} onChange={e => setPick(p => (e.target.checked ? [...p, n] : p.filter(x => x !== n)))} aria-label={n} /></td><td>{n}</td></tr>)}
            {list.length === 0 && <tr><td colSpan={2} className="none">{NONE}</td></tr>}
          </tbody>
        </table></div>
        <div className="bar"><button type="button" className="p" onClick={addPicked}>저장</button><button type="button" onClick={() => { setSetOpen(false); setPick([]); }}>종료</button></div>
        <style>{RW_CSS}</style>
      </div>
    );
  }
  return (
    <div className="rw">
      <div className="rw-q"><b>Checklist</b><span className="msg" style={{ marginLeft: 'auto' }}>{msg}</span>
        <button type="button" onClick={() => { setSetOpen(true); setMsg(''); }}>추가</button>
        <button type="button" aria-pressed={hist} className={hist ? 'p' : ''} onClick={() => setHist(v => !v)}>이력</button>
      </div>
      <div className="sc" style={{ flex: 'none', maxHeight: 260 }}><table>
        <thead><tr><th style={{ width: 50 }}>선택</th><th>항목</th><th>완료</th></tr></thead>
        <tbody>
          {(hist ? items.filter(r => r.done) : items).map(r => { const i = items.indexOf(r); return <tr key={r.name}><td className="c"><input type="checkbox" checked={!!r.done} onChange={() => toggle(i)} aria-label={r.name} /></td><td>{r.name}</td><td className="c">{r.done}</td></tr>; })}
          {hist && !items.some(r => r.done) && <tr><td colSpan={3} className="none">{NONE}</td></tr>}
        </tbody>
      </table></div>
      <div className="bar"><button type="button" onClick={onClose}>종료</button></div>
      <style>{RW_CSS}</style>
    </div>
  );
}

// ─── 투약용량 계산 (주입속도/용량) ───
const DOSE_PRESET: { name: string; vol: string; amt: string; unit: string }[] = [
  { name: 'Insulin', vol: '100', amt: '100', unit: 'unit' },
  { name: 'Heparin 25,000/5ml', vol: '500', amt: '25000', unit: 'unit' },
  { name: 'Heparin 20,000/20ml', vol: '20', amt: '20000', unit: 'unit' },
];
const num = (s: string) => { const n = Number(s.replace(/,/g, '')); return Number.isFinite(n) ? n : NaN; };
export function DoseCalc({ data, onClose }: { data: ChartData; onClose: () => void }) {
  const wt0 = /(\d+(?:\.\d+)?)\s*kg/i.exec(`${data.info.weight || ''}`)?.[1] || (data.info.weight || '');
  const [mode, setMode] = useState<'rate' | 'etc'>('rate');
  const [f, setF] = useState({ vol: '', amt: '', unit: 'unit', wt: wt0, dose: '', perKg: true, rate: '' });
  const [etc, setEtc] = useState('');
  const set = (p: Partial<typeof f>) => setF(v => ({ ...v, ...p }));
  const vol = num(f.vol), amt = num(f.amt), wt = num(f.wt);
  const k = f.perKg ? wt : 1;
  const ok = vol > 0 && amt > 0 && k > 0;
  const calcRate = (dose: string) => { const d = num(dose); return ok && d >= 0 ? String(Math.round((d * k * vol / amt) * 100) / 100) : ''; };
  const calcDose = (rate: string) => { const r = num(rate); return ok && r >= 0 ? String(Math.round((r * amt / (vol * k)) * 1000) / 1000) : ''; };
  return (
    <div className="rw">
      <div className="rw-q"><b>투약용량 계산</b>
        <label><input type="radio" checked={mode === 'rate'} onChange={() => setMode('rate')} />주입속도/용량</label>
        <label><input type="radio" checked={mode === 'etc'} onChange={() => setMode('etc')} />기타</label>
      </div>
      {mode === 'rate' ? (
        <div className="box" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div className="rw-q">{DOSE_PRESET.map(p => <button key={p.name} type="button" onClick={() => set({ vol: p.vol, amt: p.amt, unit: p.unit, dose: '', rate: '' })}>{p.name}</button>)}</div>
          <div className="rw-q">
            <label>수액량<input type="text" inputMode="decimal" style={{ width: 80 }} value={f.vol} onChange={e => set({ vol: e.target.value, rate: calcRate(f.dose) })} />mL</label>
            <label>함량<input type="text" inputMode="decimal" style={{ width: 90 }} value={f.amt} onChange={e => set({ amt: e.target.value })} />
              <select value={f.unit} onChange={e => set({ unit: e.target.value })}><option>unit</option><option>mg</option><option>mcg</option></select></label>
            <label>체중<input type="text" inputMode="decimal" style={{ width: 70 }} value={f.wt} onChange={e => set({ wt: e.target.value })} />kg</label>
          </div>
          <div className="rw-q">
            <label>주입용량<input type="text" inputMode="decimal" style={{ width: 80 }} value={f.dose} onChange={e => set({ dose: e.target.value, rate: calcRate(e.target.value) })} />
              <select value={f.perKg ? 'k' : 'n'} onChange={e => set({ perKg: e.target.value === 'k' })}><option value="k">{f.unit}/kg/hr</option><option value="n">{f.unit}/hr</option></select></label>
            <span>=</span>
            <label>주입속도<input type="text" inputMode="decimal" style={{ width: 80 }} value={f.rate} onChange={e => set({ rate: e.target.value, dose: calcDose(e.target.value) })} />cc/hr</label>
          </div>
          {!ok && (f.dose || f.rate) && <span className="l3">수액량, 함량{f.perKg ? ', 체중' : ''}을 입력해 주세요</span>}
        </div>
      ) : (
        <div className="box"><h5>기타</h5><textarea rows={6} value={etc} onChange={e => setEtc(e.target.value)} /></div>
      )}
      <div className="bar"><button type="button" onClick={() => { setF({ vol: '', amt: '', unit: 'unit', wt: wt0, dose: '', perKg: true, rate: '' }); setEtc(''); }}>초기화</button><button type="button" onClick={onClose}>종료</button></div>
      <style>{RW_CSS}</style>
    </div>
  );
}

// ─── 수가정보조회 ───
const FEE: [string, string, string, string][] = [
  ['AA154', '초진 진찰료', '진찰', '의원'],
  ['L1001', 'CBC (일반혈액검사)', '검사', '검사'],
  ['L2020', 'Chemistry (AST/ALT)', '검사', '검사'],
  ['E6541', 'Chest PA', '영상', '방사선'],
  ['HC321', '기본 정맥주사', '처치', '처치'],
  ['KK010', '도뇨관 삽입', '처치', '처치'],
  ['M0111', '단순 드레싱', '처치', '처치'],
  ['IJ440', '산소요법(비강캐뉼라)', '처치', '처치'],
];
export function FeeWin({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [k, setK] = useState('');
  const hits = FEE.filter(r => !k || r[0].toLowerCase().includes(k) || r[1].toLowerCase().includes(k));
  return (
    <div className="rw">
      <div className="rw-q"><b>수가정보조회</b>
        <label>처방코드/처방명<input type="text" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') setK(q.trim().toLowerCase()); }} /></label>
        <button type="button" className="p" onClick={() => setK(q.trim().toLowerCase())}>조회</button>
      </div>
      <div className="sc"><table>
        <thead><tr><th>처방코드</th><th>처방명</th><th>구분</th><th>모형</th><th>의료급여</th><th>산재</th><th>자보</th><th>일반</th><th>국제</th></tr></thead>
        <tbody>
          {hits.map(r => <tr key={r[0]}><td className="c">{r[0]}</td><td>{r[1]}</td><td className="c">{r[2]}</td><td className="c">{r[3]}</td><td /><td /><td /><td /><td /></tr>)}
          {hits.length === 0 && <tr><td colSpan={9} className="none">{NONE}</td></tr>}
        </tbody>
      </table></div>
      <div className="bar"><button type="button" onClick={onClose}>종료</button></div>
      <style>{RW_CSS}</style>
    </div>
  );
}

// ─── 환자별 마약처방조회 ───
export function NarcQuery({ data, onClose }: { data: ChartData; onClose: () => void }) {
  const rows = data.orders.filter(o => o.name && o.kind !== 'sec' && o.kind !== 'memo' && narcOf(o.name)).map(o => ({ o, k: narcOf(o.name) }));
  return (
    <div className="rw">
      <div className="rw-q"><b>환자별 마약처방조회</b><span style={{ marginLeft: 'auto' }}>{data.info.name} {data.info.ptNo}</span></div>
      <div className="sc"><table>
        <thead><tr><th>구분</th><th>처방명</th><th>용량</th><th>경로</th><th>빈도</th><th>상태</th></tr></thead>
        <tbody>
          {rows.map(({ o, k }, i) => <tr key={i}><td className="c">{k}</td><td>{o.name}</td><td className="c">{o.dose}{o.unit}</td><td className="c">{o.route}</td><td className="c">{freqCode(o)}</td><td className="c">{o.st || ''}</td></tr>)}
          {rows.length === 0 && <tr><td colSpan={6} className="none">{NONE}</td></tr>}
        </tbody>
      </table></div>
      <div className="bar"><button type="button" onClick={onClose}>종료</button></div>
      <style>{RW_CSS}</style>
    </div>
  );
}

// ─── 복약지도서 ───
const CAUTION_TXT: [RegExp, string][] = [
  [/tylenol|acetaminophen|paracetamol/i, '간독성 주의, 하루 4g 초과 금지, 음주 시 복용 주의'],
  [/aspirin|asa/i, '위장장애, 출혈 경향 주의, 식후 복용'],
  [/ibuprofen|naproxen|diclofenac|celecoxib|NSAID/i, '위장장애, 신기능 저하 주의, 식후 복용'],
  [/insulin|lantus|novorapid|fiasp/i, '저혈당 증상(식은땀, 떨림, 어지러움) 시 즉시 알리기, 식사 시간 지키기'],
  [/warfarin|heparin|enoxaparin|clopidogrel/i, '출혈 경향 주의, 멍 또는 잇몸 출혈 시 알리기'],
  [/amlodipine|nifedipine|losartan|valsartan|atenolol|bisoprolol/i, '어지러움, 기립성 저혈압 주의, 천천히 일어나기'],
  [/omeprazole|esomeprazole|pantoprazole|famotidine|lansoprazole/i, '식전 복용, 두통 또는 설사 시 알리기'],
  [/ondansetron|metoclopramide/i, '변비, 어지러움 가능'],
  [/morphine|fentanyl|oxycodone|tramadol|pethidine/i, '졸음, 변비, 호흡 억제 주의, 마약류 관리 대상'],
  [/amoxicillin|ceftriaxone|cefazolin|cefixime|piperacillin|vancomycin|levofloxacin/i, '발진, 설사, 알레르기 반응 시 즉시 알리기, 처방 기간 지키기'],
  [/furosemide|spironolactone/i, '소변량 증가, 어지러움, 전해질 이상 주의'],
  [/prednisolone|dexamethasone|methylprednisolone/i, '혈당 상승, 위장장애 주의, 임의 중단 금지'],
];
const cautionOf = (n: string) => CAUTION_TXT.find(([re]) => re.test(n))?.[1] || '';
// 환자에게 말로 설명하는 복용 방법
const MEAL = (t: string) => (/식사직전|식전\s*(\d+\s*분|1시간)/.test(t) ? (t.match(/식전\s*(\d+\s*분|1시간)/)?.[0].replace(/\s/g, '').replace('식전', '식사 ') + ' 전에' || '식사 직전에') : /식후/.test(t) ? '식사 후에' : /취침/.test(t) ? '자기 전에' : '');
export function howTo(o: Record<string, string | undefined>): string {
  const route = (o.route || '').trim().toUpperCase();
  const dose = o.dose ? `${o.dose}${o.unit || ''}` : '';
  const n = Number((o.cnt || '').replace(/[^0-9]/g, '')) || 0;
  const u = USAGE_MAP.get(usageOf(o))?.text || '';
  if (o.pri === 'PRN') return `필요할 때만 ${route === 'PO' ? `${dose ? dose + '씩 ' : ''}드세요` : '투여합니다'}. 증상이 있을 때 의료진에게 말씀해 주세요.`;
  if (o.pri === 'STAT') return route === 'PO' ? `지금 ${dose ? dose + ' ' : ''}한 번 드세요.` : '지금 즉시 한 번 투여합니다.';
  if (route === 'PO') {
    const when = n === 1 ? '아침' : n === 2 ? '아침, 저녁' : n === 3 ? '아침, 점심, 저녁' : n === 4 ? '아침, 점심, 저녁, 자기 전' : '';
    const meal = MEAL(u) || (n >= 1 && n <= 3 ? '식사 후에' : '');
    return `하루 ${n || ''}${n ? '번' : ''} ${when}${when && meal ? ' ' : ''}${meal} ${dose ? dose + '씩 ' : ''}드세요.`.replace(/\s+/g, ' ').trim();
  }
  const times = n ? `하루 ${n}번 ` : '';
  if (route === 'IV' || route === 'CIV' || route === 'IVF') return `${times}의료진이 혈관(정맥)으로 주사합니다. 주사 부위가 아프거나 붓거나 붉어지면 말씀해 주세요.`;
  if (route === 'IM') return `${times}의료진이 근육에 주사합니다.`;
  if (route === 'SC') return `${times}의료진이 피부 밑에 주사합니다.`;
  if (route === 'SL') return `${times}혀 밑에 넣어 녹여 드세요. 삼키지 마세요.`;
  if (route === 'INH') return `${times}입으로 흡입합니다. 사용 후 입을 헹구세요.`;
  if (route === 'TOP') return `${times}피부에 얇게 바르세요.`;
  return `${times}${dose ? dose + ' ' : ''}처방에 따라 사용합니다.`.trim();
}

const MG_CSS = `
  .mg-paper { background: #fff; color: #1f2937; border: 1px solid #d5dbe3; box-shadow: 0 1px 6px rgba(15,23,42,.08); padding: 28px 34px 24px; max-width: 760px; width: 100%; margin: 0 auto; box-sizing: border-box; font-size: 13px; line-height: 1.55; word-break: keep-all; overflow-wrap: break-word; }
  .mg-paper h1 { margin: 0 0 4px; text-align: center; font-size: 22px; letter-spacing: .3em; font-weight: 700; }
  .mg-paper .sub { text-align: center; color: #6b7280; font-size: 12px; margin-bottom: 16px; }
  .mg-paper .inf { display: grid; grid-template-columns: 1fr 1fr; border-top: 2px solid #1f2937; border-bottom: 1px solid #9ca3af; }
  .mg-paper .inf div { display: flex; padding: 5px 8px; border-bottom: 1px solid #e5e7eb; }
  .mg-paper .inf div:nth-last-child(-n+2) { border-bottom: 0; }
  .mg-paper .inf b { width: 64px; flex: none; color: #4b5563; font-weight: 600; }
  .mg-paper .mg-sec { margin-top: 18px; break-inside: avoid; } .mg-paper .mg-sec h2 { margin: 0; font-size: 15px; font-weight: 800; color: #111827; padding-bottom: 4px; } .mg-paper .mg-sec h2 small { margin-left: 10px; font-size: 12px; font-weight: 400; color: #6b7280; }
  .mg-paper table { width: 100%; border-collapse: collapse; margin-top: 0; min-width: 0 !important; table-layout: fixed; }
  .mg-paper th { text-align: left; padding: 6px 8px; border-top: 2px solid #1f2937; border-bottom: 1px solid #9ca3af; font-weight: 700; background: transparent; position: static; white-space: nowrap; }
  .mg-paper td { padding: 8px; border: 0; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  .mg-paper td.n { width: 26px; color: #6b7280; }
  .mg-paper td.d b { display: block; font-weight: 700; }
  .mg-paper td.d span { color: #6b7280; font-size: 12px; }
  .mg-paper .ft { margin-top: 18px; display: flex; justify-content: space-between; gap: 16px; color: #374151; }
  .mg-paper .ft span { flex: 1; border-bottom: 1px solid #9ca3af; padding-bottom: 14px; }
  .mg-paper .nt { margin-top: 14px; color: #6b7280; font-size: 12px; }
`;

export function MedGuide({ data, onClose }: { data: ChartData; onClose: () => void }) {
  const i = data.info;
  const meds = useMemo(() => data.orders.filter(o => o.name && o.kind !== 'sec' && o.kind !== 'memo' && !/^check/i.test(o.name) && (o.dose || o.route) && o.st !== 'D/C'), [data.orders]);
  const no = String(Number((i.ptNo || '0').replace(/\D/g, '')) % 1000 || 1);
  const dept = DEPTS.find(x => x.code === i.dept)?.name || i.dept || '';
  const ref = useRef<HTMLDivElement>(null);
  // 먹는약, 주사약, 필요시 처방(PRN), 그 밖의 약으로 나누어 번호를 이어서 매긴다
  const secs = useMemo(() => {
    const kindOf = (o: Record<string, string | undefined>) => (o.pri === 'PRN' ? 'prn' : /^PO$/i.test((o.route || '').trim()) ? 'po' : /IV|IM|SC|CIV|IVF|ID/i.test(o.route || '') ? 'inj' : 'etc');
    const def = [
      { k: 'po', t: '먹는 약', s: '정해진 시간에 드세요' },
      { k: 'inj', t: '주사약', s: '간호사가 투여합니다' },
      { k: 'prn', t: '필요할 때 쓰는 약 (필요시 처방)', s: '증상이 있을 때 의료진에게 말씀해 주세요' },
      { k: 'etc', t: '그 밖의 약', s: '' },
    ];
    let n = 0;
    return def.map(d => ({ ...d, rows: meds.filter(o => kindOf(o) === d.k).map(r => ({ r, n: ++n })) })).filter(d => d.rows.length);
  }, [meds]);
  const sheet = (
    <div className="mg-paper" ref={ref}>
      <h1>복 약 지 도 서</h1>
      <div className="sub">{i.name} 님께 드리는 약 복용 안내문입니다.</div>
      <div className="inf">
        <div><b>성명</b>{i.name}</div><div><b>환자번호</b>{i.ptNo}</div>
        <div><b>나이/성별</b>{i.ageSex}</div><div><b>병동</b>{i.ward} ({i.bed})</div>
        <div><b>처방일</b>{today()}</div><div><b>진료과</b>{dept}</div>
      </div>
      {secs.map(sc => (
        <section key={sc.t} className="mg-sec">
          <h2>{sc.t}<small>{sc.s}</small></h2>
          <table>
            <colgroup><col style={{ width: 28 }} /><col style={{ width: '31%' }} /><col /><col style={{ width: '27%' }} /></colgroup>
            <thead><tr><th /><th>약품</th><th>{sc.k === 'inj' ? '이렇게 투여해요' : '이렇게 드세요'}</th><th>알아 두세요</th></tr></thead>
            <tbody>
              {sc.rows.map(o => (
                <tr key={o.n}>
                  <td className="n">{o.n}</td>
                  <td className="d"><b>{o.r.name}</b><span>{[o.r.dose && `${o.r.dose}${o.r.unit || ''}`, o.r.route].filter(Boolean).join(' ')}</span></td>
                  <td>{howTo(o.r)}</td>
                  <td>{cautionOf(o.r.name || '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {meds.length === 0 && <p style={{ textAlign: 'center', color: '#6b7280', margin: '24px 0' }}>{NONE}</p>}
      <div className="nt">투약번호 {no}. 약을 먹고 이상한 증상이 있으면 바로 의료진에게 알려 주세요.</div>
      <div className="ft"><span>교육자</span><span>교육일 {today()}</span><span>환자/보호자 확인</span></div>
    </div>
  );
  const print = () => {
    const w = window.open('', '_blank', 'width=860,height=1000');
    if (!w) return;
    const html = ref.current?.outerHTML || '';
    w.document.write(`<!doctype html><meta charset="utf-8"><title>복약지도서</title><style>body{margin:0;padding:24px;font-family:'Malgun Gothic',sans-serif}${MG_CSS}.mg-paper{box-shadow:none;border:0;max-width:none;padding:0}@media print{body{padding:0}}</style>${html}`);
    w.document.close(); w.focus(); w.print();
  };
  return (
    <div className="rw">
      <div className="rw-q"><b>복약지도서</b><span style={{ marginLeft: 'auto' }} /><button type="button" onClick={print} disabled={meds.length === 0}>출력</button></div>
      <div className="sc" style={{ background: '#eef1f5', padding: 16 }}>{sheet}</div>
      <div className="bar"><button type="button" onClick={onClose}>종료</button></div>
      <style>{RW_CSS}</style>
      <style>{MG_CSS}</style>
    </div>
  );
}

// ─── 간호계획 (간호진단/문제 - 간호결과 - 간호중재). 예시 문구에서 골라 적용 ───
export function CarePlanWin({ data, setData, userName, initHist, initCur }: P & { initHist?: boolean; initCur?: number }) {
  const [foi, setFoi] = useState(false);
  const [cur, setCur] = useState(initCur || 0);
  const [tab, setTab] = useState<'edit' | 'hist'>(initHist ? 'hist' : 'edit');
  const [q, setQ] = useState('');
  const [dx, setDx] = useState('');
  const [rs, setRs] = useState<string[]>([]);
  const [pl, setPl] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const lib = CARE_DX.find(c => c.dx === dx);
  const all = useMemo(() => {
    const m = new Map<string, boolean>();
    CARE_DX.forEach(c => m.set(c.dx, true));
    NANDA.forEach(g => g.items.forEach(([ko]) => { if (!m.has(ko)) m.set(ko, false); }));
    return [...m.entries()].map(([ko, tpl]) => ({ ko, tpl }));
  }, []);
  const k = q.trim().toLowerCase();
  const list = k ? all.filter(r => r.ko.toLowerCase().includes(k)) : all;
  const results = lib ? [...lib.goal, ...lib.evalu] : [];
  const tog = (a: string[], set: (v: string[]) => void, v: string) => set(a.includes(v) ? a.filter(x => x !== v) : [...a, v]);
  const apply = () => {
    if (!dx) { setMsg('간호진단/문제를 선택해 주세요'); return; }
    const r: Row = { dt: stamp(), dx, goal: rs.join('\n'), plan: pl.join('\n'), data: '', eval: '', st: '진행', by: userName };
    setData(d => ({ ...d, care: [r, ...d.care] }));
    setCur(0); setFoi(false); setDx(''); setRs([]); setPl([]); setMsg('적용되었습니다');
  };
  // 진단명을 고치면 그 진단으로 쓴 간호기록의 제목도 같이 바꿔 연결이 끊어지지 않게 한다
  const upd = (k: string, v: string) => setData(d => { const old = d.care[cur]?.dx; return { ...d, care: d.care.map((c, i) => (i === cur ? { ...c, [k]: v } : c)), notes: k === 'dx' && old ? d.notes.map(n => (n.focus === old ? { ...n, focus: v } : n)) : d.notes }; });
  const addBlank = () => { setData(d => ({ ...d, care: [{ dt: stamp(), dx: '', data: '', goal: '', plan: '', eval: '', st: '진행', by: userName }, ...d.care] })); setCur(0); };
  const del = () => {
    if (!data.care[cur]) { setMsg('삭제할 문제를 선택해 주세요'); return; }
    setData(d => ({ ...d, care: d.care.filter((_, i) => i !== cur) }));
    setCur(0); setMsg('삭제되었습니다');
  };
  const vsText = () => {
    const v = data.vitals[data.vitals.length - 1];
    if (!v) { setMsg('가져올 활력징후가 없습니다'); return; }
    const t = [v.bp && `BP ${v.bp}`, v.hr && `PR ${v.hr}`, v.rr && `RR ${v.rr}`, v.bt && `BT ${v.bt}`, v.spo2 && `SpO2 ${v.spo2}%`].filter(Boolean).join(', ');
    const c = data.care[cur];
    upd('data', c?.data ? `${c.data}\n${t}` : t);
  };
  if (foi) {
    return (
      <div className="rw">
        <div className="rw-q"><b>예시 문구</b>
          <label>검색<input type="text" value={q} onChange={e => setQ(e.target.value)} /></label>
          <span className="msg" style={{ marginLeft: 'auto' }}>{msg}</span>
        </div>
        <div className="cp3">
          <div className="sc"><table>
            <thead><tr><th>간호진단/문제</th></tr></thead>
            <tbody>
              {list.map(r => <tr key={r.ko} className={dx === r.ko ? 'on' : ''} onClick={() => { setDx(r.ko); setRs([]); setPl([]); }} style={{ cursor: 'pointer' }}><td>{r.ko}{r.tpl ? ' *' : ''}</td></tr>)}
              {list.length === 0 && <tr><td className="none">{NONE}</td></tr>}
            </tbody>
          </table></div>
          <div className="sc"><table>
            <thead><tr><th style={{ width: 36 }}>선택</th><th>간호결과</th></tr></thead>
            <tbody>
              {results.map(t => <tr key={t}><td className="c"><input type="checkbox" checked={rs.includes(t)} onChange={() => tog(rs, setRs, t)} aria-label={t} /></td><td>{t}</td></tr>)}
              {results.length === 0 && <tr><td colSpan={2} className="none">{dx ? '예시 문구 없음' : NONE}</td></tr>}
            </tbody>
          </table></div>
          <div className="sc"><table>
            <thead><tr><th style={{ width: 36 }}>선택</th><th>간호중재</th></tr></thead>
            <tbody>
              {(lib?.plan || []).map(t => <tr key={t}><td className="c"><input type="checkbox" checked={pl.includes(t)} onChange={() => tog(pl, setPl, t)} aria-label={t} /></td><td>{t}</td></tr>)}
              {!(lib?.plan || []).length && <tr><td colSpan={2} className="none">{dx ? '예시 문구 없음' : NONE}</td></tr>}
            </tbody>
          </table></div>
        </div>
        <div className="bar"><button type="button" className="p" onClick={apply}>적용</button><button type="button" onClick={() => { setFoi(false); setMsg(''); }}>닫기</button></div>
        <style>{RW_CSS}</style>
        <style>{`.cp3{display:grid;grid-template-columns:1fr 1.2fr 1.2fr;gap:8px;flex:1;min-height:0}.cp3 tr.on td{background:#dbe8f7;font-weight:700}`}</style>
      </div>
    );
  }
  const c = data.care[cur];
  if (tab === 'hist') {
    return (
      <div className="rw">
        <div className="rw-q"><b>간호과정</b><button type="button" onClick={() => setTab('edit')}>기록작성/수정</button><button type="button" className="p">간호계획 이력</button>
          <button type="button" disabled>예시에서 선택</button><button type="button" disabled>직접 입력</button><button type="button" disabled>삭제</button></div>
        <div className="sc"><table>
          <thead><tr><th>간호진단</th><th>간호결과</th><th>간호중재</th><th style={{ width: 84 }}>시작일</th><th style={{ width: 84 }}>종료일</th><th style={{ width: 60 }}>개시자</th></tr></thead>
          <tbody>
            {data.care.map((x, i) => <tr key={i}><td>{x.dx}</td><td style={{ whiteSpace: 'pre-line' }}>{x.goal}</td><td style={{ whiteSpace: 'pre-line' }}>{x.plan}</td><td className="c">{(x.dt || '').slice(0, 10)}</td><td className="c">{x.end || ''}</td><td>{x.by}</td></tr>)}
            {data.care.length === 0 && <tr><td colSpan={6} className="none">{NONE}</td></tr>}
          </tbody>
        </table></div>
        <style>{RW_CSS}</style>
      </div>
    );
  }
  return (
    <div className="rw">
      <div className="rw-q"><b>간호과정</b><button type="button" className="p">기록작성/수정</button><button type="button" onClick={() => setTab('hist')}>간호계획 이력</button>
        <button type="button" onClick={() => { setFoi(true); setMsg(''); }}>예시에서 선택</button>
        <button type="button" onClick={addBlank}>직접 입력</button>
        <button type="button" onClick={del}>삭제</button>
        <span className="msg" style={{ marginLeft: 'auto' }}>{msg}</span>
      </div>
      <div className="cpw">
        <div className="sc"><table>
          <thead><tr><th style={{ width: 92 }}>일시</th><th>간호진단/문제</th><th style={{ width: 44 }}>상태</th></tr></thead>
          <tbody>
            {data.care.map((x, i) => (
              <tr key={i} className={i === cur ? 'on' : ''} onClick={() => setCur(i)} style={{ cursor: 'pointer' }}>
                <td>{x.dt || ''}</td><td>{x.dx || '(미입력)'}</td><td className="c">{x.st || '진행'}</td>
              </tr>
            ))}
            {data.care.length === 0 && <tr><td colSpan={3} className="none">{NONE}</td></tr>}
          </tbody>
        </table></div>
        {c ? (
          <div className="cpe">
            <label>간호진단/문제<input type="text" value={c.dx || ''} onChange={e => upd('dx', e.target.value)} /></label>
            <label>사정 (주관적, 객관적 자료)<textarea rows={3} value={c.data || ''} onChange={e => upd('data', e.target.value)} /></label>
            <div className="cpb"><button type="button" onClick={vsText}>최근 활력징후 넣기</button></div>
            <label>목표 (간호결과)<textarea rows={3} value={c.goal || ''} onChange={e => upd('goal', e.target.value)} /></label>
            <label>간호중재<textarea rows={4} value={c.plan || ''} onChange={e => upd('plan', e.target.value)} /></label>
            <label>평가<textarea rows={3} value={c.eval || ''} onChange={e => upd('eval', e.target.value)} /></label>
            <div className="cpr">
              <label>목표 달성<select value={c.ev || ''} onChange={e => upd('ev', e.target.value)}>{['', '달성', '부분 달성', '미달성'].map(o => <option key={o}>{o}</option>)}</select></label>
              <label>상태<select value={c.st || '진행'} onChange={e => { upd('st', e.target.value); upd('end', e.target.value === '진행' ? '' : today()); }}>{['진행', '해결', '중단'].map(o => <option key={o}>{o}</option>)}</select></label>
              <span className="msg">입력 즉시 저장됩니다</span>
            </div>
          </div>
        ) : <div className="cpe none">{NONE}</div>}
      </div>
      <style>{RW_CSS}</style>
      <style>{`.cpw{display:grid;grid-template-columns:minmax(220px,1fr) 1.6fr;gap:8px;flex:1;min-height:0}.cpw tr.on td{background:#dbe8f7}.cpe{overflow:auto;display:flex;flex-direction:column;gap:6px;border:1px solid var(--border);padding:8px}.cpe label{display:flex;flex-direction:column;gap:2px;align-items:stretch}.cpe .cpr{display:flex;gap:12px;align-items:flex-end}.cpe .cpr label{flex-direction:row;align-items:center}.cpe input[type=text]{width:100%;box-sizing:border-box}.cpe .cpb{margin-top:-2px}.cpe.none{align-items:center;justify-content:center;color:var(--sub-text)}@media(max-width:700px){.cpw{grid-template-columns:1fr}}`}</style>
    </div>
  );
}

// ─── 신체계측 (체중, 신장, 복위, 흉위, 두위 + BMI, BSA, IBW, PBW) ───
const pos = (s?: string) => { const n = parseFloat(s || ''); return Number.isFinite(n) && n > 0 ? n : 0; };
export function calcBody(r: Row, male: boolean) {
  const w = pos(r.weight), h = pos(r.height);
  const f = (v: number, d = 1) => (v ? v.toFixed(d) : '');
  const bmi = w && h ? w / ((h / 100) ** 2) : 0;
  const bsa = w && h ? Math.sqrt((w * h) / 3600) : 0; // Mosteller
  const inch = h / 2.54;
  const ibw = h ? (male ? 50 : 45.5) + 2.3 * Math.max(0, inch - 60) : 0; // Devine
  const pbw = h ? (male ? 50 : 45.5) + 0.91 * (h - 152.4) : 0; // ARDSNet
  return { bmi: f(bmi), bsa: f(bsa, 2), ibw: f(ibw), pbw: f(pbw > 0 ? pbw : 0) };
}
export function BodyWin({ data, setData, userName }: P) {
  const rows = rowsOf(data, 'body');
  const male = !/F|여/i.test(data.info.ageSex || '');
  const last = rows[0] || {};
  const [f, setF] = useState<Row>({ date: today(), time: stamp().slice(11), visit: data.info.ward ? '입원' : '외래', weight: '', height: last.height || '', waist: '', chest: '', head: '' });
  const [msg, setMsg] = useState('');
  const set = (k: string, v: string) => setF(x => ({ ...x, [k]: v }));
  const c = calcBody(f, male);
  const save = () => {
    if (!f.weight && !f.height && !f.waist && !f.chest && !f.head) { setMsg('측정값을 입력해 주세요'); return; }
    putRows(setData, 'body', rs => [{ ...f, ...calcBody(f, male), by: userName }, ...rs]);
    setF(x => ({ ...x, weight: '', waist: '', chest: '', head: '', time: stamp().slice(11) })); setMsg('저장되었습니다');
  };
  const IN: { k: string; l: string }[] = [{ k: 'weight', l: '체중 (kg)' }, { k: 'height', l: '신장 (cm)' }, { k: 'waist', l: '복위 (cm)' }, { k: 'chest', l: '흉위 (cm)' }, { k: 'head', l: '두위 (cm)' }];
  return (
    <div className="rw">
      <div className="rw-q"><b>신체계측</b><span className="msg" style={{ marginLeft: 'auto' }}>{msg}</span><button type="button" className="p" onClick={save}>저장</button></div>
      <div className="box" style={{ flexWrap: 'wrap', gap: '6px 14px' }}>
        <label>기록일자<input type="text" value={f.date} onChange={e => set('date', e.target.value)} style={{ width: 96 }} /></label>
        <label>기록시간<input type="text" value={f.time} onChange={e => set('time', e.target.value)} style={{ width: 56 }} /></label>
        <label>내원구분<select value={f.visit} onChange={e => set('visit', e.target.value)}>{['입원', '외래', '응급'].map(o => <option key={o}>{o}</option>)}</select></label>
        {IN.map(x => <label key={x.k}>{x.l}<input type="text" inputMode="decimal" value={f[x.k] || ''} onChange={e => set(x.k, e.target.value)} style={{ width: 64 }} /></label>)}
      </div>
      <div className="box" style={{ gap: 18 }}>
        <span>BMI <b>{c.bmi || '-'}</b></span><span>BSA <b>{c.bsa || '-'}</b></span><span>IBW <b>{c.ibw || '-'}</b></span><span>PBW <b>{c.pbw || '-'}</b></span>
      </div>
      <div className="sc"><table>
        <thead><tr><th>기록일자</th><th>기록시간</th><th>내원구분</th><th>체중</th><th>신장</th><th>복위</th><th>흉위</th><th>두위</th><th>BMI</th><th>BSA</th><th>IBW</th><th>PBW</th><th>작성자</th></tr></thead>
        <tbody>
          {rows.map((r, i) => <tr key={i}><td>{r.date}</td><td>{r.time}</td><td>{r.visit}</td><td className="c">{r.weight}</td><td className="c">{r.height}</td><td className="c">{r.waist}</td><td className="c">{r.chest}</td><td className="c">{r.head}</td><td className="c">{r.bmi}</td><td className="c">{r.bsa}</td><td className="c">{r.ibw}</td><td className="c">{r.pbw}</td><td>{r.by}</td></tr>)}
          {rows.length === 0 && <tr><td colSpan={13} className="none">{NONE}</td></tr>}
        </tbody>
      </table></div>
      <style>{RW_CSS}</style>
    </div>
  );
}

// ─── 간호활동 (Line&Tube 현황, 일일 간호활동 시행정보, Line&Tube 제거이력) ───
const DNA_LINE = ['말초정맥관', '중심정맥관', '동맥관', '배뇨관', '흉부삽입관', '기타삽입관', '위장관삽입관', '장루', '심장보조장치', '인공기도관', '신경계삽입관', '복막투석관'];
const DNA_ETC: [string, string[]][] = [
  ['Wound dressing', ['상처 상태 및 삼출물 관찰', '드레싱 교환']],
  ['배뇨/배설간호', ['소변량 및 양상 관찰', '배변 양상 관찰', '회음부 간호']],
  ['안전간호', ['낙상 예방 교육', '침상난간 올림', '신체보호대 적용 관찰']],
  ['영양간호', ['식이 섭취량 확인', '경관영양 주입']],
  ['위생간호', ['침상 목욕', '구강 간호', '회음부 간호']],
  ['호흡간호', ['심호흡 및 기침 격려', '객담 배출 도움', '산소요법 유지 확인']],
  ['치료 및 수술 교육', ['수술 전 교육', '검사 전 교육', '약물 교육']],
  ['신생아', ['신생아 목욕', '제대 간호', '수유 교육']],
  ['통증관리', ['통증 사정', '통증 중재 후 재사정']],
  ['입원 전출/퇴원', ['입원 오리엔테이션', '전출 준비', '퇴원 교육']],
];
const DNA_DETAIL: Record<string, string[]> = {
  말초정맥관: ['IV set change', '삽입 부위 발적, 부종 관찰'], 중심정맥관: ['드레싱 교환', '삽입 부위 및 카테터 고정 확인'], 동맥관: ['개방성 및 파형 확인', '삽입 부위 관찰'],
  배뇨관: ['소변량 및 색 관찰', '요도 주위 피부 관찰'], 흉부삽입관: ['배액량 및 양상 관찰', 'Water seal 확인'], 기타삽입관: ['배액량 및 양상 관찰', '삽입 부위 관찰'],
  위장관삽입관: ['삽입 길이 및 고정 상태 확인', '흡인물 양상 관찰'], 장루: ['장루 주변 피부 관찰', '장루 주머니 교환'], 심장보조장치: ['작동 상태 확인', '삽입 부위 관찰'],
  인공기도관: ['고정 상태 및 깊이 확인', 'Cuff 압력 확인'], 신경계삽입관: ['배액량 및 양상 관찰', '높이 및 개방성 확인'], 복막투석관: ['출구 부위 관찰', '투석액 배액 양상 관찰'],
};
const sig1 = (by?: string) => Array.from((by || '').replace(/^시스템\s*/, ''))[0] || '';
export function DnaWin({ data, setData, userName }: P) {
  const [pick, setPick] = useState(false);
  const [sel, setSel] = useState('');
  const [det, setDet] = useState('');
  const [site, setSite] = useState('');
  const [ins, setIns] = useState(today());
  const [msg, setMsg] = useState('');
  const logs = rowsOf(data, 'dnalog');
  const extra = rowsOf(data, 'dna');
  const active = data.lines.filter(l => l.st !== '제거');
  const removed = data.lines.filter(l => l.st === '제거');
  const days = (d?: string) => { const t = Date.parse(d || ''); return Number.isNaN(t) ? '' : String(Math.max(1, Math.floor((Date.parse(today()) - t) / 86400000) + 1)); };
  const list = [
    ...active.map(l => ({ k: `L|${l.kind}|${l.site}`, item: l.kind || '', detail: (DNA_DETAIL[l.kind || ''] || DNA_DETAIL['기타삽입관'])[0] })),
    ...extra.map(e => ({ k: `D|${e.item}|${e.detail}`, item: e.item || '', detail: e.detail || '' })),
  ];
  const doneToday = (k: string) => logs.find(x => x.k === k && x.date === today());
  const mark = (k: string) => putRows(setData, 'dnalog', rs => (rs.some(x => x.k === k && x.date === today()) ? rs.filter(x => !(x.k === k && x.date === today())) : [...rs, { k, date: today(), time: stamp().slice(11), by: userName }]));
  const isLine = DNA_LINE.includes(sel);
  const dets = isLine ? DNA_DETAIL[sel] || [] : DNA_ETC.find(([n]) => n === sel)?.[1] || [];
  const save = () => {
    if (!sel) { setMsg('항목을 선택해 주세요'); return; }
    if (isLine) {
      setData(d => ({ ...d, lines: [{ kind: sel, site, ins, chg: '', out: '', st: '유지', note: '' }, ...d.lines] }));
    } else {
      if (!det) { setMsg('세부활동을 선택해 주세요'); return; }
      putRows(setData, 'dna', rs => [...rs, { item: sel, detail: det }]);
    }
    setPick(false); setSel(''); setDet(''); setSite(''); setMsg('추가되었습니다');
  };
  if (pick) {
    return (
      <div className="rw">
        <div className="rw-q"><b>간호활동 신규/추가 활동</b><span className="msg" style={{ marginLeft: 'auto' }}>{msg}</span></div>
        <div className="sc"><table>
          <thead><tr><th style={{ width: 90 }}>그룹</th><th style={{ width: 150 }}>항목</th><th>세부활동</th></tr></thead>
          <tbody>
            {[...DNA_LINE.map(n => ['Line&Tube', n, (DNA_DETAIL[n] || []).join(', ')]), ...DNA_ETC.map(([n, d]) => ['간호활동', n, d.join(', ')])].map(([g, n, d]) => (
              <tr key={n} className={sel === n ? 'on' : ''} onClick={() => { setSel(n); setDet(''); }} style={{ cursor: 'pointer' }}><td>{g}</td><td>{n}</td><td>{d}</td></tr>
            ))}
          </tbody>
        </table></div>
        <div className="box" style={{ flexWrap: 'wrap', gap: '6px 14px' }}>
          <b>{sel || '항목을 선택해 주세요'}</b>
          {isLine && <><label>부위<input type="text" value={site} onChange={e => setSite(e.target.value)} placeholder="예: Rt. arm 22G" /></label><label>삽입일<input type="text" value={ins} onChange={e => setIns(e.target.value)} style={{ width: 96 }} /></label></>}
          {sel && !isLine && <label>세부활동<select value={det} onChange={e => setDet(e.target.value)}>{['', ...dets].map(o => <option key={o}>{o}</option>)}</select></label>}
        </div>
        <div className="bar"><button type="button" className="p" onClick={save}>저장</button><button type="button" onClick={() => { setPick(false); setMsg(''); }}>닫기</button></div>
        <style>{RW_CSS}</style>
        <style>{`.rw tr.on td{background:#dbe8f7}`}</style>
      </div>
    );
  }
  return (
    <div className="rw">
      <div className="rw-q"><b>간호활동</b><span className="msg" style={{ marginLeft: 'auto' }}>{msg}</span></div>
      <div className="dnw">
        <div className="dnc">
          <div className="dnh"><b>Line &amp; Tube 현황</b><button type="button" onClick={() => { setPick(true); setMsg(''); }}>추가</button></div>
          <div className="sc"><table>
            <thead><tr><th>종류</th><th>부위</th><th>삽입일</th><th>경과일</th><th>상태</th></tr></thead>
            <tbody>
              {active.map((l, i) => <tr key={i}><td>{l.kind}</td><td>{l.site}</td><td className="c">{l.ins}</td><td className="c">{days(l.ins)}</td><td className="c">{l.st}</td></tr>)}
              {active.length === 0 && <tr><td colSpan={5} className="none">{NONE}</td></tr>}
            </tbody>
          </table></div>
        </div>
        <div className="dnc">
          <div className="dnh"><b>일일 간호활동 시행정보</b></div>
          <div className="sc"><table>
            <thead><tr><th>항목</th><th>세부활동</th><th style={{ width: 84 }}>시행</th></tr></thead>
            <tbody>
              {list.map(a => { const d = doneToday(a.k); return (
                <tr key={a.k}><td>{a.item}</td><td>{a.detail}</td><td className="c">{d ? <button type="button" title={d.by} onClick={() => mark(a.k)}>{d.time}/{sig1(d.by)}</button> : <button type="button" onClick={() => mark(a.k)}>시행</button>}</td></tr>
              ); })}
              {list.length === 0 && <tr><td colSpan={3} className="none">{NONE}</td></tr>}
            </tbody>
          </table></div>
          <div className="dnh" style={{ marginTop: 8 }}><b>Line &amp; Tube 제거이력</b></div>
          <div className="sc"><table>
            <thead><tr><th>종류</th><th>부위</th><th>삽입일</th><th>제거 내용</th></tr></thead>
            <tbody>
              {removed.map((l, i) => <tr key={i}><td>{l.kind}</td><td>{l.site}</td><td className="c">{l.ins}</td><td>{l.note}</td></tr>)}
              {removed.length === 0 && <tr><td colSpan={4} className="none">{NONE}</td></tr>}
            </tbody>
          </table></div>
        </div>
      </div>
      <style>{RW_CSS}</style>
      <style>{`.dnw{display:grid;grid-template-columns:1fr 1.3fr;gap:10px;flex:1;min-height:0}.dnc{display:flex;flex-direction:column;min-height:0;min-width:0;gap:4px}.dnh{display:flex;align-items:center;justify-content:space-between}.dnc .sc{flex:1;min-height:80px}@media(max-width:760px){.dnw{grid-template-columns:1fr}}`}</style>
    </div>
  );
}
