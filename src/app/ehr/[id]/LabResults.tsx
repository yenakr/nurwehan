'use client';

import { vnow } from '../vclock';
import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import type { ChartData, Row } from '../types';

// 검사결과조회: 검사진행 / 검사결과(수치) / 시계열 조회
type Props = { data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string; onJump: (q: string) => void; jumpMsg: string };

const md = (t?: string) => /(\d{2}-\d{2})\s\d{2}:\d{2}/.exec(t || '')?.[1] || '';
const hmOf = (t?: string) => /(\d{2}:\d{2})\s*$/.exec(t || '')?.[1] || '';
const addMin = (hm: string, n: number) => { const [h, m] = hm.split(':').map(Number); const x = (((h * 60 + m + n) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
const flagOf = (r: Row) => {
  const v = parseFloat(r.value || ''), lo = parseFloat(r.min || ''), hi = parseFloat(r.max || '');
  if (Number.isNaN(v)) return '';
  if (!Number.isNaN(hi) && v > hi) return 'H';
  if (!Number.isNaN(lo) && v < lo) return 'L';
  return '';
};
const code = (name: string) => `L${String([...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000, 7) + 1000)}`;
const READERS = ['박정원', '김서윤', '이도현'];
const reader = (name: string) => READERS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % READERS.length];
const mark = (f: string) => (f === 'H' ? '▲' : f === 'L' ? '▼' : '');

export default function LabResults({ data, setData, userName, onJump, jumpMsg }: Props) {
  const [tab, setTab] = useState<'prog' | 'num' | 'txt' | 'ts'>('num');
  const [abn, setAbn] = useState(false);
  const [sel, setSel] = useState('');
  const [tAbn, setTAbn] = useState(false);
  const [tCode, setTCode] = useState(false);
  const [tRef, setTRef] = useState(false);
  const [no, setNo] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [stat, setStat] = useState<'all' | 'wait' | 'ok'>('all');
  const [slipF, setSlipF] = useState('');
  const [txtSel, setTxtSel] = useState('');
  const hist = data.memos.filter(m => m.type === 'labhist');
  const done = data.labs.filter(r => r.value);
  const pending = data.labs.filter(r => !r.value);
  const dates = useMemo(() => {
    const s = new Set<string>();
    [...done, ...hist, ...data.imaging].forEach(r => { const d = md(r.time); if (d) s.add(d); });
    return [...s].sort();
  }, [done, hist, data.imaging]);
  const slipOf = (n: string) => /X-?ray|Chest|KUB|촬영|\bAP\b|\bPA\b/i.test(n) ? '일반촬영' : /\bCT\b|C\.T/i.test(n) ? 'C.T촬영' : /MRI|M\.R\.I/i.test(n) ? 'M.R.I촬영' : /Echo|Doppler|Sono|초음파/i.test(n) ? '심장검사' : /CBC|ESR|WBC|Hb|Hct|Platelet|RBC|Retic/i.test(n) ? '일반 혈액' : /PT|aPTT|INR|D-dimer|Fibrinogen/i.test(n) ? '응고검사' : /Troponin|CK|BNP|ECG/i.test(n) ? '심장검사' : /Urin|소변|UA/i.test(n) ? '일반 소변' : /Culture|Stool|Gram/i.test(n) ? '미생물' : '일반 화학';
  const today = md(`${vnow().toISOString().slice(5, 10)} 00:00`) || '';
  const items = useMemo(() => {
    const m = new Map<string, { d: string; n: string; ok: boolean }>();
    [...pending, ...done, ...hist].forEach(r => { const d = md(r.time) || today; const k = `${d}|${r.name}`; const o = m.get(k); m.set(k, { d, n: r.name || '', ok: !!r.value || !!o?.ok }); });
    data.imaging.forEach(r => { const d = md(r.time) || today; m.set(`${d}|${r.name}`, { d, n: r.name || '', ok: !!r.result }); });
    return [...m.values()].filter(x => (stat === 'all' || (stat === 'ok') === x.ok) && (!slipF || slipOf(x.n) === slipF) && (!from || x.d >= from.slice(5)) && (!to || x.d <= to.slice(5))).sort((a, b) => b.d.localeCompare(a.d));
  }, [pending, done, hist, data.imaging, from, to, today, stat, slipF]);
  const grp = useMemo(() => {
    const g: { d: string; slips: { s: string; rows: typeof items }[] }[] = [];
    items.forEach(x => {
      let a = g.find(y => y.d === x.d); if (!a) { a = { d: x.d, slips: [] }; g.push(a); }
      const sl = slipOf(x.n); let b = a.slips.find(y => y.s === sl); if (!b) { b = { s: sl, rows: [] }; a.slips.push(b); }
      b.rows.push(x);
    });
    return g;
  }, [items]);
  const pk = new Set(picked);
  const togglePick = (n: string, d?: string) => { if (d) setSel(d); togglePick0(n); };
  const togglePick0 = (n: string) => setPicked(p => (p.includes(n) ? p.filter(x => x !== n) : [...p, n]));
  const toggleGroup = (names: string[], d?: string) => { if (d) setSel(d); toggleGroup0(names); };
  const toggleGroup0 = (names: string[]) => setPicked(p => (names.every(n => p.includes(n)) ? p.filter(n => !names.includes(n)) : [...new Set([...p, ...names])]));
  const inSel = (n: string, d?: string) => !picked.length || (d ? (!picked.some(k => k.startsWith(`${d}|`)) || pk.has(`${d}|${n}`)) : picked.some(k => k.endsWith(`|${n}`)));
  const cur = sel && dates.includes(sel) ? sel : dates[dates.length - 1] || '';
  const rows = done.filter(r => md(r.time) === cur && inSel(r.name || '', cur) && (!abn || flagOf(r)));
  const unack = done.filter(r => flagOf(r) && !r.ack).length;
  const ack = (r: Row) => setData(d => ({ ...d, labs: d.labs.map(x => (x === r ? { ...x, ack: `${vnow().toTimeString().slice(0, 5)} ${userName}` } : x)) }));
  const names = [...new Set([...done, ...hist].map(r => r.name || ''))].filter(n => n && inSel(n));
  const tsAt = (name: string, d: string): Row | undefined => [...done, ...hist].filter(r => r.name === name && md(r.time) === d).slice(-1)[0];

  return (
    <div className="lr">
      <style>{`
        .lr { display: grid; grid-template-columns: 300px minmax(0,1fr); grid-template-rows: auto minmax(0,1fr); gap: 8px 10px; }
        .lr .lr-top { background: #f3f6fa; padding: 8px 10px; border: 1px solid var(--border); border-radius: 6px; grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .lr .lr-top input { border: 1px solid var(--border); border-radius: 4px; padding: 4px 6px; font: inherit; }
        .lr .lr-top form { display: flex; gap: 4px; align-items: center; }
        .lr .lr-top form input { width: 110px; border-color: #dc2626; }
        .lr .lr-top button { border: 1px solid var(--border); background: #f6f8fb; border-radius: 4px; padding: 4px 12px; font: inherit; font-weight: 600; cursor: pointer; }
        .lr .lr-top em { color: #dc2626; font-style: normal; }
        .lr .lr-lp { border: 1px solid var(--border); overflow: auto; max-height: 68vh; }
        .lr .lr-lp table { min-width: 0 !important; }
        .lr .lr-lp td.dt { vertical-align: top; font-weight: 700; background: #f3f6fa !important; width: 64px; }
        .lr .lr-lp td.sl { vertical-align: top; width: 76px; background: #f9fafc !important; }
        .lr .lr-lp td.sl.on { background: #cfe0f5 !important; }
        .lr .lr-lp tr.pk td:not(.dt):not(.sl) { background: #cfe0f5 !important; }
        .lr .lr-lp tr.it { cursor: pointer; }
        .lr .lr-lp .pg { display: inline-block; width: 12px; height: 12px; border-radius: 50%; border: 1px solid #666; }
        .lr .lr-lp .pg.ok { background: radial-gradient(#555 40%, #ddd 45%); } .lr .lr-lp .pg.wt { background: linear-gradient(90deg, #555 50%, #fff 50%); }
        .lr .lr-rp { min-width: 0; }
        .lr .lr-lp .lr-fl { display: flex; gap: 4px; padding: 6px 8px; align-items: center; background: #f6f8fb; border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 3; }
        .lr .lr-lp .lr-fl select { flex: 1; min-width: 0; font: inherit; font-size: 12.5px; }
        .lr .lr-lp .lr-fl button { border: 1px solid var(--border); background: #fff; border-radius: 4px; font: inherit; font-size: 12px; padding: 2px 8px; cursor: pointer; }
        .lr .lr-lp .lr-fl button.on { background: var(--primary); color: #fff; border-color: var(--primary); }
        .lr .lr-lp .lr-hd { display: flex; justify-content: space-between; padding: 4px 8px; background: #eaf0f7; font-size: 12.5px; position: sticky; top: 38px; z-index: 2; }
        .lr .lr-lp .lr-hd button { border: 0; background: none; color: var(--primary); cursor: pointer; font: inherit; }
      `}</style>
      <div className="lr-top">
        <form onSubmit={e => { e.preventDefault(); onJump(no); }}>
          <b>환자번호</b><input value={no} onChange={e => setNo(e.target.value)} placeholder={data.info.ptNo || ''} aria-label="환자번호" />
          <button type="submit" disabled={!no.trim()}>이동</button>
        </form>
        <b>{data.info.name}</b><span>{data.info.ageSex}</span>
        <span style={{ marginLeft: 12 }}>처방일</span>
        <input type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="시작일" />~<input type="date" value={to} onChange={e => setTo(e.target.value)} aria-label="종료일" />
        {jumpMsg && <em>{jumpMsg}</em>}
        <span style={{ marginLeft: 'auto', color: 'var(--sub-text)' }}>{items.length}건 조회</span>
      </div>
      <div className="lr-lp">
        <div className="lr-fl">
          <select value={slipF} onChange={e => setSlipF(e.target.value)} aria-label="SLIP"><option value="">SLIP 전체</option>{['일반 혈액', '일반 화학', '응고검사', '심장검사', '일반 소변', '미생물', '일반촬영', 'C.T촬영', 'M.R.I촬영'].map(x => <option key={x}>{x}</option>)}</select>
          {([['all', '전체'], ['wait', '미진행'], ['ok', '완료']] as const).map(([k, l]) => <button key={k} type="button" className={stat === k ? 'on' : ''} onClick={() => setStat(k)}>{l}</button>)}
        </div>
        <div className="lr-hd"><span>{picked.length ? `${picked.length}개 선택` : '전체'}</span><button type="button" onClick={() => setPicked([])} disabled={!picked.length}>선택 해제</button></div>
        <table>
          <thead><tr><th>처방일</th><th>SLIP</th><th>처방명</th><th>진행</th></tr></thead>
          <tbody>
            {grp.map(g => g.slips.map((sl, si) => sl.rows.map((x, ri) => (
              <tr key={`${g.d}${sl.s}${x.n}`} className={`it ${pk.has(`${g.d}|${x.n}`) ? 'pk' : ''}`} onClick={() => togglePick(`${g.d}|${x.n}`, g.d)}>
                {si === 0 && ri === 0 && <td className="dt" rowSpan={g.slips.reduce((a, b) => a + b.rows.length, 0)} onClick={e => { e.stopPropagation(); toggleGroup(g.slips.flatMap(z => z.rows.map(y => `${g.d}|${y.n}`)), g.d); }} style={{ cursor: 'pointer' }}>{g.d}</td>}
                {ri === 0 && <td className={`sl ${sl.rows.every(y => pk.has(`${g.d}|${y.n}`)) ? 'on' : ''}`} rowSpan={sl.rows.length} onClick={e => { e.stopPropagation(); toggleGroup(sl.rows.map(y => `${g.d}|${y.n}`), g.d); }} style={{ cursor: 'pointer' }}>{sl.s}</td>}
                <td>{x.n}</td><td style={{ textAlign: 'center' }}><span className={`pg ${x.ok ? 'ok' : 'wt'}`} /></td>
              </tr>
            ))))}
            {items.length === 0 && <tr><td colSpan={4} className="lr-none">No data to display</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="lr-rp">
      <style>{`
        .lr { padding: 8px 10px; font-size: 13px; }
        .lr .lr-tb { display: flex; gap: 2px; border-bottom: 1px solid var(--border); margin-bottom: 8px; }
        .lr .lr-tb button { border: 1px solid var(--border); border-bottom: 0; background: #f6f8fb; padding: 6px 14px; font: inherit; font-weight: 600; cursor: pointer; border-radius: 6px 6px 0 0; }
        .lr .lr-tb button.on { background: #fff; color: var(--primary); }
        .lr .lr-op { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; flex-wrap: wrap; }
        .lr .lr-op label { display: inline-flex; align-items: center; gap: 4px; }
        .lr .lr-op button { border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 2px 10px; font: inherit; cursor: pointer; } .lr .lr-op button:disabled { background: #eceff3; color: #94a3b8; cursor: default; }
        .lr .lr-sc { overflow: auto; max-height: 62vh; border: 1px solid var(--border); }
        .lr table { min-width: 0 !important; width: 100%; border-collapse: collapse; }
        .lr th { position: sticky; top: 0; background: #eaf0f7; z-index: 1; text-align: left; padding: 4px 8px; border-bottom: 1px solid var(--border); white-space: nowrap; font-size: 12.5px; }
        .lr td { padding: 3px 8px; border-bottom: 1px solid #eef1f5; white-space: nowrap; font-size: 12.5px; }
        .lr td.n { font-variant-numeric: tabular-nums; }
        .lr .H { color: #dc2626; font-weight: 700; }
        .lr .L { color: #2563eb; font-weight: 700; }
        .lr tr.un td { background: #fff5f5; }
        .lr .lr-ab { border: 1px solid #dc2626; background: #fff; color: #dc2626; border-radius: 4px; font: inherit; font-size: 12px; padding: 1px 8px; cursor: pointer; }
        .lr .st { display: inline-block; padding: 0 8px; border-radius: 999px; font-size: 11.5px; font-weight: 700; }
        .lr .st.done { background: rgba(16,185,129,.15); color: #047857; }
        .lr .st.wait { background: rgba(245,158,11,.18); color: #b9770e; }
        .lr tr.sel td { background: #dbe8f7 !important; }
        .lr .lr-tx { border: 0; background: none; color: #15803d; text-decoration: underline; cursor: pointer; font: inherit; font-size: 12px; padding: 0; }
        .lr .lr-rd { border: 1px solid var(--border); margin-top: 8px; padding: 8px 12px; overflow: auto; max-height: 38vh; font-size: 12.5px; line-height: 1.55; }
        .lr .lr-rd article { margin-bottom: 14px; } .lr .lr-rd p { margin: 0; } .lr .lr-rd .h { color: #94a3b8; overflow: hidden; white-space: nowrap; } .lr .lr-rd .f { margin-top: 4px; font-weight: 700; } .lr .lr-rd .t { margin-top: 4px; white-space: pre-wrap; }
        .lr .lr-none { text-align: center; color: var(--sub-text); padding: 18px; }
        .lr th.ts, .lr td.ts { text-align: right; }
        .lr td.nm { position: sticky; left: 0; background: #fff; }
        .lr tbody tr:nth-child(even) td { background: #f7f9fc; } .lr tbody tr:nth-child(even) td.nm { background: #f7f9fc; }
      `}</style>
      <div className="lr-tb">
        {([['prog', '검사진행'], ['num', '검사결과(수치)'], ['txt', '검사결과(TEXT)'], ['ts', '시계열 조회']] as const).map(([k, l]) => <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'prog' && (
        <div className="lr-sc">
          <table>
            <thead><tr><th>처방일</th><th>검사명</th><th>검체</th><th>진행</th><th>접수·채혈</th><th>결과</th></tr></thead>
            <tbody>
              {[...pending, ...done].filter(r => inSel(r.name || '', md(r.time) || today)).map((r, k) => (
                <tr key={k}>
                  <td>{md(r.time) || '-'}</td><td>{r.name}</td><td>{r.sample}</td>
                  <td><span className={`st ${r.value ? 'done' : 'wait'}`}>{r.value ? '완료' : '검사 대기'}</span></td>
                  <td>{r.time ? `${md(r.time)} ${addMin(hmOf(r.time), -30)}` : ''}</td><td>{r.value ? '조회 가능' : ''}</td>
                </tr>
              ))}
              {data.labs.length === 0 && <tr><td colSpan={6} className="lr-none">No data to display</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'num' && (
        <>
          <div className="lr-op">
            <label>검사일
              <select value={cur} onChange={e => setSel(e.target.value)}>{dates.slice().reverse().map(d => <option key={d} value={d}>{d}</option>)}</select>
            </label>
            <label><input type="checkbox" checked={abn} onChange={e => setAbn(e.target.checked)} />Abnormal Only</label>
            <span>미확인 이상치 <b style={{ color: unack ? '#dc2626' : 'inherit' }}>{unack}건</b></span>
            <span style={{ marginLeft: 'auto', color: 'var(--sub-text)' }}>{rows.length}건 조회</span>
          </div>
          <div className="lr-sc">
            <table>
              <thead><tr><th>검사코드</th><th>검사명</th><th>결과</th><th>단위</th><th>Min</th><th>Max</th><th>검체</th><th>접수일시</th><th>검사일시</th><th>보고일시</th><th>구분</th><th>판독의</th><th>확인</th></tr></thead>
              <tbody>
                {rows.map((r, k) => {
                  const f = flagOf(r);
                  const hm = hmOf(r.time) || '00:00';
                  return (
                    <tr key={k} className={f && !r.ack ? 'un' : ''}>
                      <td>{code(r.name || '')}</td><td>{r.name}</td>
                      <td className={`n ${f}`}>{mark(f)}{r.value}</td><td>{r.unit}</td><td className="n">{r.min}</td><td className="n">{r.max}</td><td>{r.sample}</td>
                      <td>{md(r.time)} {addMin(hm, -30)}</td><td>{md(r.time)} {addMin(hm, 0)}</td><td>{md(r.time)} {addMin(hm, 70)}</td>
                      <td>{/CRP|Troponin|Lactate|ABGA/i.test(r.name || '') ? '응급' : '정규'}</td><td>{reader(r.name || '')}</td>
                      <td>{r.ack ? <span title={r.ack}>확인</span> : f ? <button type="button" className="lr-ab" onClick={() => ack(r)}>확인</button> : ''}</td>
                    </tr>
                  );
                })}
                {rows.length === 0 && <tr><td colSpan={13} className="lr-none">No data to display</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'txt' && (() => {
        const imgs = data.imaging.filter(r => r.name && inSel(r.name, md(r.time) || today)).map(r => ({ r, d: md(r.time) || today })).sort((a, b) => b.r.time.localeCompare(a.r.time));
        const shown = txtSel ? imgs.filter(x => `${x.d}|${x.r.name}` === txtSel) : imgs;
        const line = '='.repeat(58);
        return (
          <>
            <div className="lr-op"><span style={{ color: 'var(--sub-text)' }}>검사를 선택하면 아래에 판독문이 표시됩니다</span><button type="button" onClick={() => setTxtSel('')} disabled={!txtSel}>전체 보기</button><span style={{ marginLeft: 'auto', color: 'var(--sub-text)' }}>{imgs.length}건 조회</span></div>
            <div className="lr-sc" style={{ maxHeight: '22vh' }}>
              <table>
                <thead><tr><th>검사명</th><th>결과</th><th>판독의</th><th>접수일시</th><th>검사일시</th><th>보고일시</th><th>Img</th><th>구분</th></tr></thead>
                <tbody>
                  {imgs.map(({ r, d }, k) => { const hm = hmOf(r.time) || '00:00'; return (
                    <tr key={k} className={txtSel === `${d}|${r.name}` ? 'sel' : ''} style={{ cursor: 'pointer' }} onClick={() => setTxtSel(txtSel === `${d}|${r.name}` ? '' : `${d}|${r.name}`)}>
                      <td>{r.name}</td><td>{r.result ? '최종보고' : '미판독'}</td><td>{reader(r.name || '')}</td>
                      <td>{d} {addMin(hm, -20)}</td><td>{d} {hm}</td><td>{r.result ? `${d} ${addMin(hm, 50)}` : ''}</td><td>{r.result ? 'PACS' : ''}</td><td>입원</td>
                    </tr>
                  ); })}
                  {imgs.length === 0 && <tr><td colSpan={8} className="lr-none">No data to display</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="lr-rd">
              {shown.map(({ r, d }, k) => { const hm = hmOf(r.time) || '00:00'; return (
                <article key={k}>
                  <p className="h">{line}</p>
                  <p><b>검사명</b> {r.name} <b>구분</b> 입원</p>
                  <p><b>처방일</b> {d} <b>접수일</b> {d} {addMin(hm, -20)} <b>검사일</b> {d} {hm}{r.result ? <> <b>보고일</b> {d} {addMin(hm, 50)}</> : null}</p>
                  <p className="h">{line}</p>
                  {r.result ? <><p className="f">【최종보고】 판독의 {reader(r.name || '')}</p><p className="t">{r.result}</p></> : <p className="t" style={{ color: 'var(--sub-text)' }}>판독 대기 중</p>}
                </article>
              ); })}
              {shown.length === 0 && <div className="lr-none">No data to display</div>}
            </div>
          </>
        );
      })()}

      {tab === 'ts' && (() => {
        const info = (n: string) => done.find(r => r.name === n) || hist.find(r => r.name === n);
        const cell = (n: string, d: string) => { const r = tsAt(n, d); return r ? { r, f: flagOf({ ...info(n), ...r } as Row) } : null; };
        const shown = names.filter(n => !tAbn || dates.some(d => cell(n, d)?.f));
        const timeOf = (d: string) => hmOf([...done, ...hist].find(r => md(r.time) === d)?.time) || '';
        return (
          <>
            <div className="lr-op">
              <label><input type="checkbox" checked={tCode} onChange={e => setTCode(e.target.checked)} />검사코드</label>
              <label><input type="checkbox" checked={tAbn} onChange={e => setTAbn(e.target.checked)} />Abnormal Only</label>
              <label><input type="checkbox" checked={tRef} onChange={e => setTRef(e.target.checked)} />정상치</label>
              <span style={{ marginLeft: 'auto', color: 'var(--sub-text)' }}>{shown.length}건 조회</span>
            </div>
            <div className="lr-op">
              {['N/A', '1W', '1M', '3M', '6M', '1Y', '2Y', '3Y', '4Y', '5Y'].map(x => <button key={x} type="button" disabled>{x}</button>)}
              <i style={{ flex: 1 }} />
              {['PACS', 'C Report', 'BST조회'].map(x => <button key={x} type="button" disabled>{x} &rsaquo;</button>)}
              <button type="button" disabled>Graph I</button><button type="button" disabled>Graph II</button>
              <button type="button" onClick={() => {
                const head = [...(tCode ? ['코드'] : []), '검사명', '단위', ...(tRef ? ['정상치'] : []), ...dates];
                const body = shown.map(n => { const i0 = info(n); return [...(tCode ? [code(n)] : []), n, i0?.unit || '', ...(tRef ? [`${i0?.min || ''} ~ ${i0?.max || ''}`] : []), ...dates.map(d => cell(n, d)?.r.value || '')]; });
                const csv = [head, ...body].map(l => l.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
                const el = document.createElement('a');
                el.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
                el.download = '검사결과_시계열.csv'; el.click(); URL.revokeObjectURL(el.href);
              }}>엑셀</button>
            </div>
            <div className="lr-sc">
              <table>
                <thead><tr>{tCode && <th>코드</th>}<th>검사명</th><th>단위</th>{tRef && <th>정상치</th>}{dates.map(d => <th key={d} className="ts">{d}<br />{timeOf(d)}</th>)}</tr></thead>
                <tbody>
                  {shown.map(n => {
                    const i0 = info(n);
                    return (
                      <tr key={n}>
                        {tCode && <td>{code(n)}</td>}
                        <td className="nm">{n}</td><td>{i0?.unit || ''}</td>
                        {tRef && <td className="n">{i0?.min || i0?.max ? `${i0?.min || ''} ~ ${i0?.max || ''}` : ''}</td>}
                        {dates.map(d => { const c = cell(n, d); return <td key={d} className={`n ts ${c?.f || ''}`}>{c ? `${mark(c.f)}${c.r.value}` : ''}</td>; })}
                      </tr>
                    );
                  })}
                  {[...new Set(data.imaging.filter(r => r.name && inSel(r.name)).map(r => r.name))].map(n => (
                    <tr key={`i${n}`}><td className="nm">{n}</td><td />{tRef && <td />}{dates.map(d => { const hit = data.imaging.find(r => r.name === n && md(r.time) === d); return <td key={d} className="ts">{hit ? <button type="button" className="lr-tx" onClick={() => { setTxtSel(`${d}|${n}`); setTab('txt'); }}>Text결과</button> : ''}</td>; })}</tr>
                  ))}
                  {shown.length === 0 && <tr><td colSpan={3 + dates.length} className="lr-none">No data to display</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        );
      })()}
      </div>
    </div>
  );
}
