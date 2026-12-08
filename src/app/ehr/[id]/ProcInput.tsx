'use client';

import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { vnow } from '../vclock';
import type { ChartData, Row } from '../types';
import { MAT_INFO, matsFor } from '../codes';
import { MAT_SETS, type MatSet, type SetItem } from '../matsets';

const p2 = (n: number) => String(n).padStart(2, '0');
const ymd = (t: Date) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;

type L = { sel: boolean; act: string; kind: 'act' | 'mat'; code: string; name: string; spec: string; unit: string; qty: string; ins: string; cmt: string };

// 처치/재료 입력 창: 왼쪽에서 처방 또는 SET을 고르면 오른쪽 표에 처치와 재료가 올라오고, 실시횟수를 확인해 처방내림한다
export default function ProcInput({ data, setData, userName, onClose }: { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string; onClose: () => void }) {
  const i = data.info;
  const [date, setDate] = useState(() => ymd(vnow()));
  const [tab, setTab] = useState<'pre' | 'act'>('pre');
  const [rows, setRows] = useState<L[]>([]);
  const [place, setPlace] = useState(i.ward || '');
  const [msg, setMsg] = useState('');
  const [dk, setDk] = useState<'pre' | 'plan'>('pre');
  const [hist, setHist] = useState(false);
  const [dlg, setDlg] = useState<number | null>(null); // 상황/행위별 창에서 선택된 SET 번호
  const [chk, setChk] = useState<Record<string, boolean>>({});
  const [dept, setDept] = useState(i.ward || '');

  // 전처방: 오늘 유효한 비투약 처방 중 재료가 따르는 것
  const pre = useMemo(() => {
    const out: { name: string; mats: [string, number][] }[] = [];
    data.orders.forEach(o => {
      if (o.kind === 'sec' || o.kind === 'memo' || !o.name || o.pri === 'D/C' || o.dose || o.route) return;
      const m = matsFor(o);
      if (m.length) out.push({ name: o.name, mats: m });
    });
    return out;
  }, [data.orders]);

  const add = (act: string, mats: [string, number][]) => {
    setMsg('');
    setRows(r => [...r, ...mats.map(([name, qty]): L => {
      const mi = MAT_INFO.get(name);
      return { sel: false, act, kind: 'mat', code: mi?.code || '', name, spec: mi?.spec || '', unit: mi?.unit || 'ea', qty: String(qty), ins: '', cmt: '' };
    })]);
  };
  const addSet = (set: MatSet, items: SetItem[]) => {
    setMsg('');
    setRows(r => [...r, ...items.map((x): L => ({ sel: false, act: set.name.replace(/^[★*\s]+/, ''), kind: x.kind, code: x.code, name: x.name, spec: '', unit: x.kind === 'mat' ? 'ea' : '회', qty: '1', ins: x.kind === 'mat' ? '비급여' : '', cmt: x.comment || '' }))]);
  };
  const xls = () => {
    const head = ['코드', '처치/재료명', '실시횟수', '보험', 'CMM'];
    const csv = [head, ...rows.map(r => [r.code, r.name, r.qty, r.ins, r.cmt])].map(l => l.map(v => `"${(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `처치재료_${date}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  const save = () => {
    const use = rows.filter(r => Number(r.qty) > 0);
    if (!use.length) { setMsg('저장할 재료가 없습니다'); return; }
    const time = `${date.slice(5)} ${p2(vnow().getHours())}:${p2(vnow().getMinutes())}`;
    const mats = use.filter(r => r.kind === 'mat');
    const acted = Array.from(new Set<string>([...use.filter(r => r.kind === 'act').map(r => r.name), ...mats.map(r => r.act)]));
    setData(d => ({
      ...d,
      mat: [...d.mat, ...mats.map((r): Row => ({ time, item: r.name, qty: r.qty, unit: r.unit, act: r.act, by: userName }))],
      nact: [...d.nact, ...acted.map((a): Row => ({ time, act: a, mat: '', by: userName, st: '수행', note: '' }))],
    }));
    setRows([]);
    setMsg(`${use.length}건 저장했습니다`);
  };
  const dset = dlg != null ? MAT_SETS[dlg] : null;
  const pick = () => {
    if (!dset) return;
    const items = dset.items.filter(x => chk[`${dlg}:${x.code}:${x.name}`]);
    if (!items.length) return;
    addSet(dset, items);
    setChk({}); setDlg(null);
  };
  const allOn = !!dset && dset.items.length > 0 && dset.items.every(x => chk[`${dlg}:${x.code}:${x.name}`]);

  return (
    <div className="pi">
      <style>{`
        .pi { display: flex; flex-direction: column; height: 100%; min-height: 0; font-size: 12.5px; }
        .pi-q { display: flex; flex-wrap: wrap; gap: 10px 14px; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--border); background: #f6f8fb; }
        .pi-q label { display: inline-flex; gap: 6px; align-items: center; font-weight: 700; }
        .pi-q input { padding: 3px 6px; font-size: 12.5px; border: 1px solid var(--border); border-radius: 4px; }
        .pi-qb { border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 3px 12px; font: inherit; font-weight: 700; cursor: pointer; }
        .pi-h { max-height: 160px; overflow: auto; border-top: 1px solid var(--border); }
        .pi-h table { min-width: 0 !important; width: 100%; border-collapse: collapse; } .pi-h th, .pi-h td { border: 1px solid #e3e8ef; padding: 3px 6px; } .pi-h th { background: #eaf0f7; position: sticky; top: 0; }
        .pi-m { flex: 1; min-height: 0; display: grid; grid-template-columns: 300px minmax(0, 1fr); }
        .pi-l { border-right: 1px solid var(--border); display: flex; flex-direction: column; min-height: 0; }
        .pi-tb { display: flex; gap: 2px; padding: 6px 8px 0; border-bottom: 1px solid var(--border); }
        .pi-tb button { border: 1px solid var(--border); border-bottom: 0; border-radius: 4px 4px 0 0; background: #eef2f7; padding: 4px 12px; font: inherit; font-weight: 700; cursor: pointer; }
        .pi-tb button.on { background: #fff; color: var(--primary); }
        .pi-ls { overflow: auto; flex: 1; }
        .pi-ls button { display: block; width: 100%; text-align: left; padding: 5px 10px; border: 0; border-bottom: 1px solid #edf0f5; background: #fff; font: inherit; cursor: pointer; }
        .pi-ls button:hover { background: #eaf2fb; }
        .pi-ls small { display: block; color: var(--sub-text); font-size: 11px; }
        .pi-ft { display: flex; gap: 6px; padding: 6px 8px; border-bottom: 1px solid var(--border); }
        .pi-ft select, .pi-ft input { flex: 1; min-width: 0; padding: 3px 6px; font-size: 12.5px; border: 1px solid var(--border); border-radius: 4px; }
        .pi-r { overflow: auto; min-height: 0; }
        .pi-r table { min-width: 0 !important; width: 100%; border-collapse: collapse; }
        .pi-r th { position: sticky; top: 0; background: #eaf0f7; border: 1px solid var(--border); padding: 4px 6px; white-space: nowrap; }
        .pi-r td { border: 1px solid #e3e8ef; padding: 3px 6px; }
        .pi-r input[type='number'] { width: 56px; padding: 2px 4px; font-size: 12.5px; text-align: center; }
        .pi-b { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-top: 1px solid var(--border); background: #f6f8fb; }
        .pi-b label { font-weight: 700; display: inline-flex; gap: 6px; align-items: center; margin-left: auto; }
        .pi-b input { padding: 3px 6px; font-size: 12.5px; border: 1px solid var(--border); border-radius: 4px; width: 120px; }
        .pi-b button { border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 4px 12px; font: inherit; font-weight: 700; cursor: pointer; white-space: nowrap; }
        .pi-b button.p { background: var(--primary); border-color: var(--primary); color: #fff; }
        .pi-b button:disabled { opacity: .45; cursor: default; }
        .pi-msg { color: #b45309; font-weight: 700; }
        .pi-none { padding: 16px; color: var(--sub-text); }
        .pi-dl { position: fixed; inset: 0; z-index: 90; background: rgba(0,0,0,.18); display: flex; align-items: center; justify-content: center; }
        .pi-dw { width: min(940px, 96vw); height: min(620px, 92vh); background: #fff; border: 1px solid var(--primary); display: flex; flex-direction: column; box-shadow: 0 4px 18px rgba(0,0,0,.25); }
        .pi-dt { background: var(--primary); color: #fff; padding: 7px 10px; font-weight: 700; display: flex; justify-content: space-between; }
        .pi-dt button { background: none; border: 0; color: #fff; cursor: pointer; font-size: 14px; }
        .pi-dq { display: flex; gap: 18px; align-items: center; padding: 8px 12px; }
        .pi-dq label { display: inline-flex; gap: 6px; align-items: center; }
        .pi-dq select { padding: 3px 6px; border: 1px solid #e07a5f; width: 170px; }
        .pi-dm { flex: 1; min-height: 0; display: grid; grid-template-columns: 230px minmax(0, 1fr); border-top: 1px solid var(--border); }
        .pi-ds { overflow: auto; border-right: 1px solid var(--border); }
        .pi-ds div { padding: 4px 8px; border-bottom: 1px solid #edf0f5; cursor: pointer; }
        .pi-ds div.h { text-align: center; font-weight: 700; background: #eaf0f7; cursor: default; position: sticky; top: 0; }
        .pi-ds div.on { background: #d9e6f5; }
        .pi-dr { overflow: auto; }
        .pi-dr table { min-width: 0 !important; width: 100%; border-collapse: collapse; }
        .pi-dr th { position: sticky; top: 0; background: #eaf0f7; border: 1px solid var(--border); padding: 4px 6px; }
        .pi-dr td { border: 1px solid #e3e8ef; padding: 3px 6px; }
        .pi-dr tr.act td { background: #fdeaec; } .pi-dr tr.mat td { background: #e9f8e9; }
        .pi-df { display: flex; justify-content: flex-end; gap: 6px; padding: 8px 12px; border-top: 1px solid var(--border); }
        .pi-df button { border: 1px solid var(--border); background: #fff; border-radius: 3px; padding: 4px 16px; font: inherit; font-weight: 700; cursor: pointer; }
        .pi-df button.p { background: var(--primary); border-color: var(--primary); color: #fff; }
        .pi-r tr.act td { background: #fdeaec; } .pi-r tr.mat td { background: #fff; }
      `}</style>
      <div className="pi-q">
        <label>환자명 <input value={i.ptNo || ''} readOnly style={{ width: 90 }} /><input value={i.name || ''} readOnly style={{ width: 80 }} /></label>
        <label>입원일자 <input value={(i.admit || '').replace(/-/g, '').slice(0, 8)} readOnly style={{ width: 90 }} /></label>
        <label><input type="radio" name="pi-dk" checked={dk === 'pre'} onChange={() => setDk('pre')} />처방일</label>
        <label><input type="radio" name="pi-dk" checked={dk === 'plan'} onChange={() => setDk('plan')} />예정일</label>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} />
        <span style={{ color: '#c62828', fontWeight: 700 }}>처치 처방일자({date.replace(/-/g, '')})</span>
        <label><input type="checkbox" defaultChecked />타부서조회</label>
        <button type="button" className="pi-qb" onClick={() => { setMsg(''); setHist(false); }}>조회 (F2)</button>
      </div>
      <div className="pi-m">
        <div className="pi-l">
          <div className="pi-tb">
            <button type="button" className={tab === 'pre' ? 'on' : ''} onClick={() => setTab('pre')}>전처방</button>
            <button type="button" className={tab === 'act' ? 'on' : ''} onClick={() => setTab('act')}>행위/상황별</button>
          </div>
          {tab === 'act' && (
            <div className="pi-ft">
              <select value={dept} onChange={e => setDept(e.target.value)} aria-label="진료과/병동"><option>{i.ward || 'M16'}</option></select>
            </div>
          )}
          <div className="pi-ls">
            {tab === 'pre'
              ? (pre.length ? pre.map(p => <button key={p.name} type="button" onClick={() => add(p.name, p.mats)}>{p.name}<small>{p.mats.map(m => m[0]).join(', ')}</small></button>) : <p className="pi-none">No data to display</p>)
              : MAT_SETS.map((st, k) => <button key={st.name} type="button" onClick={() => { setChk({}); setDlg(k); }}>{st.name}</button>)}
          </div>
        </div>
        <div className="pi-r">
          <table>
            <thead><tr><th><input type="checkbox" aria-label="전체 선택" checked={rows.length > 0 && rows.every(r => r.sel)} onChange={e => setRows(r => r.map(x => ({ ...x, sel: e.target.checked })))} /></th><th>상태</th><th>처치/불출장소</th><th>코드</th><th>처치/재료명</th><th>실시횟수</th><th>보험</th><th>D/C</th><th>CMM</th></tr></thead>
            <tbody>
              {rows.map((r, k) => (
                <tr key={k} className={r.kind}>
                  <td><input type="checkbox" aria-label="선택" checked={r.sel} onChange={e => setRows(rs => rs.map((x, j) => (j === k ? { ...x, sel: e.target.checked } : x)))} /></td>
                  <td>U</td><td>{place}</td><td>{r.code}</td><td>{r.name}</td>
                  <td><input type="number" min={0} value={r.qty} onChange={e => setRows(rs => rs.map((x, j) => (j === k ? { ...x, qty: e.target.value } : x)))} aria-label="실시횟수" /></td>
                  <td>{r.ins}</td><td /><td>{r.cmt}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={9} className="pi-none">No data to display</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {hist && (
        <div className="pi-h">
          <table>
            <thead><tr><th>일시</th><th>행위</th><th>재료명</th><th>수량</th><th>단위</th><th>등록자</th><th /></tr></thead>
            <tbody>
              {data.mat.length ? data.mat.map((m, k) => ({ m, k })).reverse().map(({ m, k }) => <tr key={k}><td>{m.time}</td><td>{m.act}</td><td>{m.item}</td><td>{m.qty}</td><td>{m.unit}</td><td>{m.by}</td><td>{(m.time || '').slice(0, 5) === ymd(vnow()).slice(5) && !m.rat ? <button type="button" onClick={() => setData(d => ({ ...d, mat: d.mat.filter((_, j) => j !== k) }))}>삭제</button> : ''}</td></tr>) : <tr><td colSpan={7} className="pi-none">No data to display</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <div className="pi-b">
        <button type="button" onClick={() => { setTab('act'); setChk({}); setDlg(0); }}>행위/상황 &gt;</button>
        <button type="button" disabled>처치재료반납 &gt;</button>
        {msg && <span className="pi-msg">{msg}</span>}
        <label>처치/불출장소 <input value={place} onChange={e => setPlace(e.target.value)} /></label>
        <button type="button" className="p" onClick={save} disabled={rows.length === 0}>처방내림</button>
        <button type="button" onClick={() => setHist(v => !v)} className={hist ? 'p' : ''}>저장내역</button>
        <button type="button" onClick={() => setRows(r => r.filter(x => !x.sel))} disabled={!rows.some(r => r.sel)}>삭제</button>
        <button type="button" onClick={xls} disabled={rows.length === 0}>엑셀</button>
        <button type="button" onClick={onClose}>종료 (Esc)</button>
      </div>
      {dset && (
        <div className="pi-dl" onClick={() => setDlg(null)}>
          <div className="pi-dw" onClick={e => e.stopPropagation()} role="dialog" aria-label="상황/행위별 처치/재료">
            <div className="pi-dt"><span>상황/행위별 처치/재료</span><button type="button" aria-label="닫기" onClick={() => setDlg(null)}>&times;</button></div>
            <div className="pi-dq">
              <label>진료과/병동 <select value={dept} onChange={e => setDept(e.target.value)}><option>{i.ward || 'M16'}</option></select></label>
              <label><input type="radio" name="pi-dm" defaultChecked />행위별</label>
              <label><input type="radio" name="pi-dm" disabled />상황별</label>
              <label><input type="checkbox" disabled />무산정</label>
            </div>
            <div className="pi-dm">
              <div className="pi-ds">
                <div className="h">SET명</div>
                {MAT_SETS.map((st, k) => <div key={st.name} className={k === dlg ? 'on' : ''} onClick={() => { setChk({}); setDlg(k); }}>{st.name}</div>)}
              </div>
              <div className="pi-dr">
                <table>
                  <colgroup><col style={{ width: 48 }} /><col style={{ width: 110 }} /><col /><col style={{ width: 150 }} /></colgroup>
                  <thead><tr><th><input type="checkbox" aria-label="전체 선택" checked={allOn} onChange={e => setChk(Object.fromEntries(dset.items.map(x => [`${dlg}:${x.code}:${x.name}`, e.target.checked])))} /></th><th>처방코드</th><th>처방명</th><th>Comment</th></tr></thead>
                  <tbody>
                    {dset.items.map((x, k) => {
                      const key = `${dlg}:${x.code}:${x.name}`;
                      return (
                        <tr key={k} className={x.kind}>
                          <td style={{ textAlign: 'center' }}><input type="checkbox" aria-label="선택" checked={!!chk[key]} onChange={e => setChk(c => ({ ...c, [key]: e.target.checked }))} /></td>
                          <td>{x.code}</td><td>{x.name}</td><td>{x.comment}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="pi-df"><button type="button" className="p" onClick={pick}>선택</button><button type="button" onClick={() => setDlg(null)}>종료</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
