'use client';

import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData } from '../types';
import { MAT_INFO } from '../codes';
import { EDU_ITEMS, EDU_BIG } from '../eduData';

const p2 = (n: number) => String(n).padStart(2, '0');
const ymd = (t: Date) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;

// 처치/재료 반납: 처방내림한 재료 중 쓰지 않은 것을 반납 시간과 횟수로 입력한다
export function MatReturn({ data, setData, userName, onClose }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string; onClose: () => void }) {
  const i = data.info;
  const yr = vnow().getFullYear();
  const [from, setFrom] = useState(() => ymd(vnow()));
  const [to, setTo] = useState(() => ymd(vnow()));
  const [code, setCode] = useState('');
  const [place, setPlace] = useState('all');
  const [shown, setShown] = useState(true);
  const [sel, setSel] = useState<Record<number, boolean>>({});
  const [msg, setMsg] = useState('');
  const list = useMemo(() => data.mat.map((m, k) => ({ m, k, date: `${yr}-${(m.time || '').slice(0, 5)}` })).filter(r => r.date >= from && r.date <= to && (!code.trim() || (MAT_INFO.get(r.m.item || '')?.code || '').toLowerCase().includes(code.trim().toLowerCase()))), [data.mat, from, to, code, yr]);
  const edit = (k: number, f: Record<string, string>) => setData(d => ({ ...d, mat: d.mat.map((m, j) => (j === k ? { ...m, ...f } : m)) }));
  const doReturn = () => {
    const rows = list.filter(r => sel[r.k]);
    if (!rows.length) { setMsg('반납할 항목을 선택하세요'); return; }
    if (rows.some(r => r.date === ymd(vnow()))) { setMsg('당일 처방은 반납이 아니라 처치/재료입력의 저장내역에서 삭제합니다'); return; }
    if (rows.some(r => !r.m.rtime || !(Number(r.m.rqty) > 0) || Number(r.m.rqty) > Number(r.m.qty))) { setMsg('반납(시간)과 반납(횟수)을 확인하세요'); return; }
    const at = `${ymd(vnow())} ${p2(vnow().getHours())}:${p2(vnow().getMinutes())}`;
    rows.forEach(r => edit(r.k, { rby: userName, rat: at }));
    setSel({}); setMsg(`${rows.length}건 반납했습니다. 엑셀로 출력해 재료와 함께 전달하세요`);
  };
  const xls = () => {
    const head = ['처방장소', '진료과', '처방일자', '코드', '처치/재료명', '횟수', '입력자', '반납(시간)', '반납(횟수)', '반납자', '반납일시'];
    const csv = [head, ...list.map(r => [i.ward || '', i.dept || '', r.date, MAT_INFO.get(r.m.item || '')?.code || '', r.m.item || '', r.m.qty || '', r.m.by || '', r.m.rtime || '', r.m.rqty || '', r.m.rby || '', r.m.rat || ''])].map(l => l.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `처치재료반납_${from}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className="mr">
      <style>{`
        .mr { display: flex; flex-direction: column; height: 100%; min-height: 0; font-size: 12.5px; }
        .mr-q { padding: 10px 12px; display: grid; gap: 8px; border-bottom: 1px solid var(--border); }
        .mr-q > div { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; }
        .mr-q label { display: inline-flex; gap: 5px; align-items: center; font-weight: 700; }
        .mr-q input, .mr-q select { padding: 3px 6px; font-size: 12.5px; border: 1px solid var(--border); border-radius: 3px; }
        .mr-q .red { border-color: #e07a5f; }
        .mr-red { color: #c62828; font-weight: 700; line-height: 1.5; margin-left: auto; }
        .mr-btn { border: 1px solid var(--border); background: #fff; border-radius: 3px; padding: 4px 14px; font: inherit; font-weight: 700; cursor: pointer; }
        .mr-btn.p { background: var(--primary); border-color: var(--primary); color: #fff; } .mr-btn:disabled { opacity: .45; cursor: default; }
        .mr-t { flex: 1; min-height: 0; overflow: auto; }
        .mr-t table { min-width: 1200px !important; width: 100%; border-collapse: collapse; }
        .mr-t th { position: sticky; top: 0; background: #eaf0f7; border: 1px solid var(--border); padding: 4px 6px; white-space: nowrap; }
        .mr-t td { border: 1px solid #e3e8ef; padding: 3px 6px; white-space: nowrap; }
        .mr-t td.y { background: #fffbd6; padding: 0; } .mr-t td.y input { width: 100%; border: 0; background: transparent; padding: 3px 6px; font: inherit; }
        .mr-b { display: flex; justify-content: flex-end; align-items: center; gap: 8px; padding: 8px 12px; border-top: 1px solid var(--border); }
        .mr-msg { margin-right: auto; color: #b45309; font-weight: 700; }
      `}</style>
      <div className="mr-q">
        <div>
          <label><span style={{ color: '#c62828' }}>*</span>처방일자 <input className="red" type="date" value={from} onChange={e => setFrom(e.target.value)} />~<input className="red" type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
          <label><span style={{ color: '#c62828' }}>*</span>환자 <input value={i.ptNo || ''} readOnly style={{ width: 90 }} /><input value={i.name || ''} readOnly style={{ width: 70 }} /></label>
          <label>처방코드 <input value={code} onChange={e => setCode(e.target.value)} style={{ width: 120 }} /></label>
          <span className="mr-red">* 반납 방법 :<br />반납(시간) 부분 클릭 후 상세내역 입력.<br />최종적으로 하단의 반납버튼클릭.</span>
        </div>
        <div>
          <label>처방장소</label>
          {([['all', '전체'], ['ward', '병동'], ['opd', '외래'], ['er', '응급실'], ['etc', '기타']] as const).map(([k, l]) => <label key={k} style={{ fontWeight: 400 }}><input type="radio" name="mr-pl" checked={place === k} onChange={() => setPlace(k)} />{l}</label>)}
          <button type="button" className="mr-btn p" onClick={() => { setShown(true); setMsg(''); }}>조회 (F2)</button>
        </div>
      </div>
      <div className="mr-t">
        <table>
          <thead><tr><th><input type="checkbox" aria-label="전체 선택" checked={list.length > 0 && list.every(r => sel[r.k])} onChange={e => setSel(Object.fromEntries(list.map(r => [r.k, e.target.checked])))} /></th><th>처방장소</th><th>진료과</th><th>처방일자</th><th>희망일시</th><th>코드</th><th>순번</th><th>처치/재료명</th><th>시간</th><th>횟수</th><th>보험</th><th>입력자</th><th>반납(시간)</th><th>반납(횟수)</th><th>반납자</th><th>반납일시</th></tr></thead>
          <tbody>
            {shown && list.map(r => (
              <tr key={r.k}>
                <td><input type="checkbox" aria-label="선택" checked={!!sel[r.k]} onChange={e => setSel(s => ({ ...s, [r.k]: e.target.checked }))} /></td>
                <td>{i.ward}</td><td>{i.dept}</td><td>{r.date}</td><td>{r.date}</td><td>{MAT_INFO.get(r.m.item || '')?.code}</td><td>{110480 + r.k + 1}</td><td>{r.m.item}</td><td>0</td><td>{r.m.qty}</td><td /><td>{r.m.by}</td>
                <td className="y"><input type="time" value={r.m.rtime || ''} onChange={e => edit(r.k, { rtime: e.target.value })} aria-label="반납 시간" /></td>
                <td className="y"><input type="number" min={0} max={Number(r.m.qty) || undefined} value={r.m.rqty || ''} onChange={e => edit(r.k, { rqty: e.target.value })} aria-label="반납 횟수" /></td>
                <td>{r.m.rby}</td><td>{r.m.rat}</td>
              </tr>
            ))}
            {(!shown || list.length === 0) && <tr><td colSpan={16} style={{ padding: 16, color: 'var(--sub-text)' }}>No data to display</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="mr-b">
        {msg && <span className="mr-msg">{msg}</span>}
        <button type="button" className="mr-btn" onClick={doReturn}>반납</button>
        <button type="button" className="mr-btn" onClick={xls} disabled={list.length === 0}>엑셀</button>
        <button type="button" className="mr-btn" onClick={onClose}>종료 (Esc)</button>
      </div>
    </div>
  );
}

// 통합 교육자료 관리: 교육자료를 찾아 환자용 안내문과 간호사용 설명을 본다
export function EduMgr({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState(0);
  const [big, setBig] = useState(EDU_BIG[0]);
  const [mid, setMid] = useState('');
  const [name, setName] = useState('');
  const [rows, setRows] = useState(() => EDU_ITEMS.filter(x => x.big === EDU_BIG[0]));
  const [cur, setCur] = useState(0);
  const [nt, setNt] = useState(0);
  const [lang, setLang] = useState<'ko' | 'en'>('ko');
  const mids = Array.from(new Set(EDU_ITEMS.filter(x => x.big === big).map(x => x.mid)));
  const search = () => { setRows(EDU_ITEMS.filter(x => x.big === big && (!mid || x.mid === mid) && (!name.trim() || x.name.toLowerCase().includes(name.trim().toLowerCase())))); setCur(0); };
  const it = rows[cur];
  const NT = ['검사전 간호', '검사절차', '검사 후 간호', '시간 및 장소'];
  const print = () => {
    if (!it) return;
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0';
    document.body.appendChild(f);
    const d = f.contentDocument;
    if (!d) return;
    d.open(); d.write(`<title>${it.name}</title><body style="font:14px sans-serif;line-height:1.7"><h2>${it.name}</h2>${it.pt.map(x => `<p>${x.replace(/</g, '&lt;')}</p>`).join('')}</body>`); d.close();
    f.contentWindow?.focus(); f.contentWindow?.print();
    setTimeout(() => f.remove(), 2000);
  };
  return (
    <div className="ed">
      <style>{`
        .ed { display: flex; flex-direction: column; height: 100%; min-height: 0; font-size: 12.5px; }
        .ed-tb { display: flex; gap: 2px; padding: 6px 8px 0; border-bottom: 1px solid var(--border); }
        .ed-tb button { border: 1px solid var(--border); border-bottom: 0; border-radius: 4px 4px 0 0; background: #eef2f7; padding: 5px 16px; font: inherit; cursor: pointer; }
        .ed-tb button.on { background: #fff; color: var(--primary); font-weight: 700; }
        .ed-q { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; padding: 8px 12px; }
        .ed-q label { font-weight: 700; } .ed-q input, .ed-q select { padding: 3px 6px; font-size: 12.5px; border: 1px solid var(--border); border-radius: 3px; }
        .ed-btn { border: 1px solid var(--border); background: #fff; border-radius: 3px; padding: 3px 12px; font: inherit; cursor: pointer; } .ed-btn.p { background: var(--primary); border-color: var(--primary); color: #fff; }
        .ed-l { height: 150px; overflow: auto; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
        .ed-l table { min-width: 0 !important; width: 100%; border-collapse: collapse; }
        .ed-l th { position: sticky; top: 0; background: #eaf0f7; border: 1px solid var(--border); padding: 3px 6px; white-space: nowrap; }
        .ed-l td { border: 1px solid #e3e8ef; padding: 2px 6px; cursor: pointer; } .ed-l tr.on td { background: #d9e6f5; }
        .ed-m { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; }
        .ed-m > div { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--border); }
        .ed-h { display: flex; align-items: center; gap: 10px; padding: 8px 12px; font-weight: 700; color: var(--primary); }
        .ed-c { flex: 1; min-height: 0; overflow: auto; padding: 10px 14px; line-height: 1.7; border: 1px solid var(--border); margin: 0 8px 8px; }
        .ed-c p { margin: 0 0 8px; }
        .ed-nt { display: flex; border-bottom: 1px solid var(--border); margin: 0 8px; } .ed-nt button { border: 0; background: none; padding: 6px 12px; cursor: pointer; border-bottom: 2px solid transparent; font: inherit; }
        .ed-nt button.on { color: var(--primary); border-bottom-color: var(--primary); font-weight: 700; }
        .ed-no { padding: 14px; color: var(--sub-text); text-align: center; }
        .ed-f { display: flex; justify-content: flex-end; padding: 8px 12px; border-top: 1px solid var(--border); }
      `}</style>
      <div className="ed-tb">{['환자교육자료와 검사 전/후 간호', 'FAQ', 'Safe Medication Guide'].map((t, k) => <button key={t} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>)}</div>
      {tab !== 0 ? <p className="ed-no">No data to display</p> : (
        <>
          <div className="ed-q">
            <label>대분류</label><select value={big} onChange={e => { setBig(e.target.value); setMid(''); }}>{EDU_BIG.map(b => <option key={b}>{b}</option>)}</select>
            <label>중분류</label><select value={mid} onChange={e => setMid(e.target.value)}><option value="" />{mids.map(m => <option key={m}>{m}</option>)}</select>
            <label>자료명</label><input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') search(); }} style={{ width: 220 }} />
            <button type="button" className="ed-btn" disabled>교육자료 부가정보조회</button>
            <button type="button" className="ed-btn p" onClick={search}>조회(F2)</button>
            <button type="button" className="ed-btn" style={{ marginLeft: 'auto' }} onClick={onClose}>종료</button>
          </div>
          <div className="ed-l">
            <table>
              <thead><tr><th rowSpan={2}>순번</th><th rowSpan={2}>대분류</th><th rowSpan={2}>중분류</th><th rowSpan={2}>자료명</th><th colSpan={2}>환자용</th><th rowSpan={2}>간호사용</th><th rowSpan={2}>작성부서</th><th rowSpan={2}>등록일</th><th rowSpan={2}>수정일</th></tr><tr><th>한글</th><th>영어</th></tr></thead>
              <tbody>
                {rows.map((r, k) => (
                  <tr key={r.name} className={k === cur ? 'on' : ''} onClick={() => { setCur(k); setNt(0); }}>
                    <td style={{ textAlign: 'center' }}>{k + 1}</td><td>{r.big}</td><td>{r.mid}</td><td>{r.name}</td><td style={{ textAlign: 'center' }}>●</td><td style={{ textAlign: 'center' }}>{r.en ? '●' : ''}</td><td style={{ textAlign: 'center' }}>{r.nurse ? '●' : ''}</td><td>{r.dept}</td><td>{r.reg}</td><td>{r.reg.slice(0, 10)}</td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={10} className="ed-no">No data to display</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="ed-m">
            <div>
              <div className="ed-h">교육자료(환자용)
                <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 10, fontWeight: 400, color: 'inherit' }}>
                  <label style={{ fontWeight: 400 }}><input type="radio" name="ed-lg" checked={lang === 'ko'} onChange={() => setLang('ko')} /> 한글</label>
                  <label style={{ fontWeight: 400 }}><input type="radio" name="ed-lg" checked={lang === 'en'} onChange={() => setLang('en')} /> 영어</label>
                  <button type="button" className="ed-btn" onClick={print} disabled={!it}>출력</button>
                </span>
              </div>
              <div className="ed-c">{it ? (lang === 'en' && !it.en ? <p className="ed-no">영문 자료 없음</p> : (lang === 'en' && it.en ? it.en : it.pt).map((x, k) => <p key={k}>{x}</p>)) : null}</div>
            </div>
            <div style={{ borderRight: 0 }}>
              <div className="ed-h">교육자료(간호사용)</div>
              {it && <p style={{ margin: '0 12px 6px', fontWeight: 700 }}>&#9670; {it.name}</p>}
              <div className="ed-nt">{NT.map((t, k) => <button key={t} type="button" className={nt === k ? 'on' : ''} onClick={() => setNt(k)}>{t}</button>)}</div>
              <div className="ed-c">{it?.nurse ? it.nurse[nt].map((x, k) => <p key={k}>{x}</p>) : <p className="ed-no">간호사용 자료 없음</p>}</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
