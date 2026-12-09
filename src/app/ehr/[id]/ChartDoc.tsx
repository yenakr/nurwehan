'use client';

import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ChartData, Row } from '../types';
import LabResults from './LabResults';
import { group, viewOrders } from '../ordday';
import { usageOf } from '../usage';
import { narcOf } from '../narc';
import { vnow } from '../vclock';

// 병동뷰: 입력 화면이 아니라 차트를 문서처럼 읽는 화면. 위 탭으로 기록 종류를 바꾸고, 왼쪽에 환자 요약과 타임라인을 둔다.
const TABS = ['경과전체', '의사처방', '입원기록', '임상관찰', '수술기록', '마취기록', '영양기록', '퇴원요약', '협진기록', '동의서', '간호기록'] as const;
type Tab = (typeof TABS)[number] | '검사결과';
const dayOf = (t?: string) => (/\d{4}-\d{2}-\d{2}/.exec(t || '') || [''])[0];
const dot = (d: string) => d.replace(/-/g, '.');
const diff = (a: string, b: string) => Math.round((Date.parse(`${a}T00:00:00`) - Date.parse(`${b}T00:00:00`)) / 86400000);
const SOAP: Record<string, string> = { S: '주관적 소견 (S)', O: '객관적 소견 (O)', A: '진단명 (A)', P: '진료계획' };

function Band({ left, right }: { left: string; right?: string }) {
  return <div className="cd-band"><b>{left}</b>{right && <span>{right}</span>}</div>;
}
function Sec({ t, children }: { t: string; children: ReactNode }) {
  return <section className="cd-sec"><h5>{t}</h5><div className="cd-tx">{children}</div></section>;
}
const parseSoap = (text: string): { k: string; v: string }[] => {
  const out: { k: string; v: string }[] = [];
  const re = /(^|\n)\s*([SOAP])\)\s*/g;
  const idx: { k: string; at: number; end: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) idx.push({ k: m[2], at: m.index, end: m.index + m[0].length });
  if (!idx.length) return [{ k: '', v: text }];
  idx.forEach((x, n) => out.push({ k: x.k, v: text.slice(x.end, idx[n + 1]?.at ?? text.length).trim() }));
  return out;
};
const CW: Record<string, string> = { 일시: '17%', 작성자: '13%', '간호진단/문제': '19%', 혈압: '15%', 맥박: '11%', 호흡: '11%', 체온: '11%', SpO2: '11%', 용량: '12%', 횟수: '10%', 경로: '10%', 시작: '14%', 종료: '14%', 일자: '18%', 상태: '14%', 정상: '20%', 검체: '14%', 결과: '18%' };
const Tbl = ({ cols, rows }: { cols: [string, (r: Row) => string][]; rows: Row[] }) => rows.length === 0 ? <p className="cd-none">No data to display</p> : (
  <table className="cd-t"><colgroup>{cols.map(([h]) => <col key={h} style={CW[h] ? { width: CW[h] } : undefined} />)}</colgroup><thead><tr>{cols.map(([h]) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, n) => <tr key={n}>{cols.map(([h, f]) => <td key={h}>{f(r)}</td>)}</tr>)}</tbody></table>
);
const Generic = ({ rows }: { rows: Row[] }) => rows.length === 0 ? <p className="cd-none">No data to display</p> : <>{rows.map((r, n) => (
  <div key={n} className="cd-pg">{Object.entries(r).filter(([, v]) => v).map(([k, v]) => <p key={k}><b>{k}</b> {v}</p>)}</div>
))}</>;

// 의사처방: 간호 화면의 처방조회와 같은 행 모양이되, 수정과 1~N회 칸 없이 읽기만 한다
const SUBS = ['먹는약', '주사약', '기타'];
const subOf = (r: Row) => (/주사|IV|IM|SC|inj/i.test(r.route || '') ? 1 : /PO|경구/i.test(r.route || '') ? 0 : 2);
function OrdersView({ data }: { data: ChartData }) {
  const today = (() => { const t = vnow(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; })();
  const g = useMemo(() => group(viewOrders(data, today, today)), [data, today]);
  const isMeal = (r: Row) => /^\d{4}-\d{2}-\d{2} (조식|중식|석식)/.test(r.name || '');
  const parts: { label: string; items: { r: Row }[]; med?: boolean }[] = [
    { label: '기본처방', items: g.base.filter(it => !isMeal(it.r)) }, { label: '식사 처방', items: g.base.filter(it => isMeal(it.r)) }, { label: '투 약', items: g.med, med: true },
    { label: '약주사 PRN', items: g.prn }, { label: '진단검사', items: g.lab },
  ];
  let seq = 0;
  return (
    <table className="cd-o">
      <thead><tr><th style={{ width: 40 }}>순번</th><th>처방명</th><th>용량</th><th>단위</th><th>횟수</th><th>경로</th><th>구분</th><th>진행상태</th></tr></thead>
      <tbody>
        {parts.map(({ label, items, med }) => {
          const list = med ? [...items].sort((a, b) => subOf(a.r) - subOf(b.r)) : items;
          return (
            <Fragment key={label}>
              <tr className="b"><td colSpan={8}>{label.replace(/ /g, '')}<em>{items.length}</em></td></tr>
              {list.length === 0 && <tr><td colSpan={8} className="none">No data to display</td></tr>}
              {list.map((it, k) => {
                const o = it.r; const stop = o.pri === 'D/C' || o.st === '취소'; seq += 1;
                const wide = !med && !o.dose && !o.unit && !o.cnt && !o.route;
                const head = med && (k === 0 || subOf(list[k - 1].r) !== subOf(o)) ? <tr className="sh"><td colSpan={8}>[{SUBS[subOf(o)]}]</td></tr> : null;
                const nm = (o.name || '').replace(/^\d{4}-\d{2}-\d{2}(?= (조식|중식|석식))/, today);
                return (
                  <Fragment key={k}>
                    {head}
                    <tr className={stop ? 'x' : ''}>
                      <td className="q">{seq}</td>
                      <td className="nm" colSpan={wide ? 5 : 1}><b>{o.pri === 'D/C' && '[D/C] '}{o.urg === '1' && '[응급] '}{nm}</b></td>
                      {!wide && <><td>{o.dose}</td><td>{o.unit}</td><td>{o.cnt}</td><td>{usageOf(o)}</td></>}
                      <td>{o.pri && o.pri !== 'D/C' ? <i>{o.pri}</i> : null}{narcOf(o.name) && <i className="n">[{narcOf(o.name)}]</i>}{(o.opt || '').split(' ').filter(Boolean).map(x => <i key={x} className="n">[{x}]</i>)}</td>
                      <td className="st">{stop ? (o.pri === 'D/C' ? 'D/C' : '취소') : (o.st === '완료' || o.st === '집계완료') ? o.st : o.rcv ? '접수' : ''}</td>
                    </tr>
                  </Fragment>
                );
              })}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

type Blk = { w: number; n: ReactNode };
// 표는 행마다 글자 수로 줄 수를 어림해서, 종이 한 장(약 36줄)에 들어가도록 나눈다
const rowLines = (cols: [string, (r: Row) => string][], r: Row) => Math.max(1, ...cols.map(([, f]) => { const t = f(r); const cpl = t.length > 14 || /\n/.test(t) ? 21 : 7; return t.split('\n').reduce((a, ln) => a + Math.max(1, Math.ceil(ln.length / cpl)), 0); })) * 1.05 + 0.5;
const tblBlocks = (cols: [string, (r: Row) => string][], rows: Row[]): Blk[] => {
  if (rows.length === 0) return [{ w: 4, n: <p className="cd-none">No data to display</p> }];
  const out: Blk[] = []; let cur: Row[] = [], used = 0;
  const flush = () => { if (cur.length) { out.push({ w: 36, n: <Tbl key={out.length} cols={cols} rows={cur} /> }); cur = []; used = 0; } };
  rows.forEach(r => { const h = rowLines(cols, r); if (used + h > 31 && cur.length) flush(); cur.push(r); used += h; });
  flush();
  return out;
};
const secW = (v?: string) => 2 + Math.ceil((v || '').length / 70) + ((v || '').match(/\n/g) || []).length;

const SIDE: { label: string; tab?: Tab; sep?: boolean }[] = [
  { label: 'OCS', tab: '의사처방' }, { label: '환자정보', tab: '입원기록' }, { label: '검사결과', tab: '검사결과' }, { label: 'PACS' }, { label: 'CIS' },
  { label: '상병이력', tab: '입원기록' }, { label: '수술이력', tab: '수술기록' }, { label: '타병원(외부)' }, { label: '응급수술' }, { label: '통합치료계획' },
  { label: '퇴원요약(전체)', tab: '퇴원요약' }, { label: '타병원' }, { label: 'PROMS' },
];

export default function ChartDoc({ data, title, onBack, onEdit }: { data: ChartData; title: string; onBack: () => void; onEdit?: () => void }) {
  const i = data.info;
  const [tab, setTab] = useState<Tab>('경과전체');
  const [yr, setYr] = useState('');
  const [pg, setPg] = useState(0);
  const [qno, setQno] = useState('');
  useEffect(() => setPg(0), [tab]);
  const base = (i.vbase || '').slice(0, 10) || dayOf(data.progress[0]?.time) || i.admit || '';
  const hd = i.admit && base ? diff(base, i.admit) + 1 : 0;
  const sg = [...data.surgery].filter(s => s.date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const pod = sg && base ? diff(base, sg.date) : null;
  const evs = useMemo(() => {
    const out: { d: string; kind: string; sub: string; who: string; note: string; ch?: string }[] = [];
    if (i.admit) out.push({ d: i.admit, kind: i.ward === '응급실' ? '응급' : i.ward === '외래' ? '외래' : '입원', sub: '', who: [i.dept, i.doctor].filter(Boolean).join(' '), note: i.disDate ? `( ~ ${i.disDate} )` : '', ch: sg ? `수술  ${sg.date}` : '' });
    data.history.forEach(h => out.push({ d: h.date || '', kind: h.kind || '외래', sub: '', who: h.dept || '', note: h.dx || '' }));
    data.appts.filter(a => a.st !== '취소').forEach(a => out.push({ d: a.date || '', kind: '외래 예약', sub: '재진', who: [a.dept, a.doc].filter(Boolean).join(' '), note: `(${a.time || ''} 예정)` }));
    return out.filter(e => e.d).sort((a, b) => b.d.localeCompare(a.d));
  }, [data, i, sg]);
  const years = [...new Set(evs.map(e => e.d.slice(0, 4)))];
  const cur = yr || years[0] || '';
  const prog = [...data.progress].filter(r => r.text).sort((a, b) => (b.time || '').localeCompare(a.time || ''));
  const secs = (rows: [string, string | undefined][]): Blk[] => rows.filter(([, v]) => v).map(([k, v]) => ({ w: secW(v), n: <Sec key={k} t={k}>{v}</Sec> }));
  const blocks: Blk[] = (() => {
    switch (tab) {
      case '경과전체': return prog.length === 0 ? [{ w: 4, n: <p className="cd-none">No data to display</p> }] : prog.flatMap((r, n) => {
        const parts = parseSoap(r.text);
        return [{ w: 3, n: <Band key={`b${n}`} left={dot(dayOf(r.time))} right={[r.dept, r.author].filter(Boolean).join(' ')} /> }, ...parts.map((x, k) => ({ w: secW(x.v), n: x.k ? <Sec key={`${n}${k}`} t={SOAP[x.k]}>{x.v}</Sec> : <div key={`${n}${k}`} className="cd-tx">{x.v}</div> }))];
      });
      case '의사처방': return [];
      case '입원기록': return [{ w: 3, n: <Band key="b" left={dot(i.admit || '')} right={[i.dept, i.doctor].filter(Boolean).join(' ')} /> }, ...secs([['주호소', `${i.cc || ''}${i.onset ? ` (발병 ${i.onset})` : ''}`], ['현병력', i.hpi], ['과거력', i.pmh], ['가족력', i.fh], ['사회력', [i.social, i.drink && `음주 ${i.drink}`, i.smoke && `흡연 ${i.smoke}`].filter(Boolean).join(', ')], ['신체검진', i.pe], ['진단', i.dx], ['계획', i.plan]])];
      case '임상관찰': return tblBlocks([['일시', r => r.time || ''], ['혈압', r => (r.sbp && r.dbp ? `${r.sbp}/${r.dbp}` : r.bp || '')], ['맥박', r => r.hr || ''], ['호흡', r => r.rr || ''], ['체온', r => r.bt || ''], ['SpO2', r => r.spo2 || '']], [...data.vitals].filter(r => r.time).sort((a, b) => (b.time || '').localeCompare(a.time || '')));
      case '수술기록': return data.surgery.length === 0 ? [{ w: 4, n: <p className="cd-none">No data to display</p> }] : data.surgery.flatMap((x, n) => [{ w: 3, n: <Band key={`b${n}`} left={dot(x.date || '')} right={x.dept} /> }, ...secs([['수술명', x.name], ['마취', x.anes], ['소견', x.note]])]);
      case '마취기록': return data.anes.length === 0 ? [{ w: 4, n: <p className="cd-none">No data to display</p> }] : data.anes.map((r, n) => ({ w: 8, n: <div key={n}>{Object.entries(r).filter(([, v]) => v).map(([k, v]) => <p key={k}><b>{k}</b> {v}</p>)}</div> }));
      case '영양기록': { const rows = [...data.nutrition, ...data.diet]; return rows.length === 0 ? [{ w: 4, n: <p className="cd-none">No data to display</p> }] : rows.map((r, n) => ({ w: 8, n: <div key={n}>{Object.entries(r).filter(([, v]) => v).map(([k, v]) => <p key={k}><b>{k}</b> {v}</p>)}</div> })); }
      case '퇴원요약': return [{ w: 3, n: <Band key="b" left={dot(i.disDate || '')} right={i.dept} /> }, ...secs([['최종진단명', i.dx], ['수술/시술 및 처치', data.surgery.map(x => `${dot(x.date || '')} ${x.name}`).join('\n')], ['입원사유', i.cc], ['현병력', i.hpi], ['과거력', i.pmh], ['치료 및 경과요약', prog.slice().reverse().map(r => `${dot(dayOf(r.time))} ${r.text.replace(/\s+/g, ' ').replace(/^S\)/, '').slice(0, 160)}`).join('\n')], ['퇴원 방법', i.disMethod], ['퇴원 후 진료계획', i.disFu], ['퇴원 교육', i.disEdu]])];
      case '협진기록': return data.consult.length === 0 ? [{ w: 4, n: <p className="cd-none">No data to display</p> }] : data.consult.flatMap((c, n) => [{ w: 3, n: <Band key={`b${n}`} left={dot(c.date || '')} right={`${c.dept || ''} \u2192 ${c.rdept || ''}`} /> }, ...secs([['의뢰', c.req], ['회신', c.reply]])]);
      case '동의서': return tblBlocks([['동의서', r => r.name || r.title || ''], ['일자', r => r.date || r.time || ''], ['상태', r => r.st || '']], data.consent);
      case '간호기록': return tblBlocks([['일시', r => r.time || ''], ['간호진단/문제', r => r.focus || ''], ['내용', r => r.text || ''], ['작성자', r => r.author || '']], [...data.notes].sort((a, b) => (b.time || '').localeCompare(a.time || '')));
      case '검사결과': return [];
    }
  })();
  const pages: Blk[][] = [];
  { let cur2: Blk[] = [], used = 0; blocks.forEach(b => { if (used + b.w > 36 && cur2.length) { pages.push(cur2); cur2 = []; used = 0; } cur2.push(b); used += b.w; }); if (cur2.length) pages.push(cur2); }
  if (pages.length === 0) pages.push([{ w: 1, n: <p className="cd-none">No data to display</p> }]);
  const total = pages.length;
  const shown = [pages[pg], pages[pg + 1]].filter(Boolean) as Blk[][];
  const dates = tab === '경과전체' ? [...new Set(prog.map(r => dayOf(r.time)))] : [];
  return (
    <div className="cd">
      <style>{`
        .cd { display: grid; grid-template-columns: 265px 92px minmax(0, 1fr); height: calc(100dvh - 70px); min-height: 520px; border: 1px solid #0b1b2c; overflow: hidden; background: #cfd5dc; font-size: 13px; color: #1f2937; }
        .cd-l { background: linear-gradient(#162f4a, #1a3a58); color: #e6edf6; display: flex; flex-direction: column; min-height: 0; }
        .cd-brand { text-align: center; font-size: 19px; font-weight: 800; color: #ff9f43; padding: 14px 0 10px; letter-spacing: .02em; }
        .cd-srch { display: flex; align-items: center; gap: 6px; padding: 8px 14px 12px; border-bottom: 1px dotted rgba(255,255,255,.25); } .cd-srch b { font-size: 12.5px; font-weight: 600; }
        .cd-srch input { flex: 1; min-width: 0; padding: 3px 6px; border: 1px solid #9fb3c8; background: #fff; font: inherit; } .cd-srch button { border: 0; background: #e6edf6; width: 24px; height: 24px; border-radius: 3px; cursor: pointer; }
        .cd-pt { padding: 12px 16px 6px; } .cd-pt small { display: block; font-size: 12px; opacity: .9; } .cd-pt .n { display: flex; justify-content: space-between; align-items: baseline; margin-top: 2px; } .cd-pt .n b { font-size: 22px; } .cd-pt .n span { font-size: 13px; font-weight: 700; }
        .cd-pt .a { text-align: right; font-size: 13px; font-weight: 700; margin-top: 2px; }
        .cd-kv { display: grid; grid-template-columns: auto 1fr auto 1fr; gap: 6px 10px; padding: 10px 16px; border-top: 1px dotted rgba(255,255,255,.25); border-bottom: 1px dotted rgba(255,255,255,.25); font-size: 12.5px; margin-top: 8px; }
        .cd-kv i { font-style: normal; opacity: .75; } .cd-kv b { font-weight: 700; }
        .cd-rj { padding: 8px 16px; font-size: 12.5px; border-bottom: 1px dotted rgba(255,255,255,.25); } .cd-rj i { font-style: normal; opacity: .75; margin-right: 10px; }
        .cd-tl { flex: 1; min-height: 0; overflow: auto; margin: 10px 8px 10px; background: #1d3f60; border: 1px solid #2f5478; padding: 6px 8px 12px; scrollbar-width: none; } .cd-tl::-webkit-scrollbar { display: none; }
        .cd-ys { display: flex; gap: 4px; flex-wrap: wrap; padding: 2px 2px 8px; } .cd-ys button { font: inherit; font-size: 12px; padding: 0 10px; border: 0; background: #e9eef5; color: #1c3550; border-radius: 10px; cursor: pointer; opacity: .6; } .cd-ys button.on { opacity: 1; font-weight: 700; }
        .cd-ev { display: grid; grid-template-columns: 38px 14px minmax(0, 1fr); gap: 0 6px; padding: 8px 0 10px; border-bottom: 1px solid rgba(255,255,255,.1); }
        .cd-ev .d { font-weight: 700; font-size: 12.5px; line-height: 1.25; } .cd-ev .d small { display: block; font-size: 12.5px; }
        .cd-ev .m { position: relative; } .cd-ev .m::before { content: ''; position: absolute; left: 3px; top: 3px; width: 9px; height: 9px; border-radius: 50%; border: 2px solid #5aa0e6; background: #1d3f60; } .cd-ev .m::after { content: ''; position: absolute; left: 7px; top: 15px; bottom: -14px; width: 1px; background: rgba(255,255,255,.3); }
        .cd-ev.in .m::before { border-color: #3ccf91; } .cd-ev.er .m::before { border-color: #ef6b5b; }
        .cd-ev .k { font-weight: 700; color: #7db8ff; } .cd-ev.in .k { color: #46d89c; } .cd-ev.er .k { color: #ff7a6b; } .cd-ev .k em { font-style: normal; font-weight: 400; color: #9fb3c8; margin-left: 6px; }
        .cd-ev .w { margin-top: 2px; } .cd-ev .w s { text-decoration: none; display: inline-block; background: #3a5878; border-radius: 10px; padding: 0 9px; margin-right: 6px; font-size: 12px; } .cd-ev .x { color: #a9bbcf; font-size: 12px; margin-top: 2px; }
        .cd-m { background: #1b3b57; display: flex; flex-direction: column; min-height: 0; overflow: auto; border-left: 1px solid #0f2438; border-right: 1px solid #0f2438; scrollbar-width: none; } .cd-m::-webkit-scrollbar { display: none; }
        .cd-m .top { padding: 8px 8px 6px; display: flex; flex-direction: column; gap: 4px; }
        .cd-m .top button { font: inherit; font-weight: 700; padding: 6px 0; border: 1px solid #9fb3c8; background: #e9eef5; color: #1c3550; border-radius: 3px; cursor: pointer; } .cd-m .top button.on { background: #fff; border-color: #6dd5c4; color: #0e6e63; } .cd-m .top button:disabled { opacity: .55; cursor: default; }
        .cd-m .sd { margin-top: 8px; border-top: 1px solid rgba(255,255,255,.18); } .cd-m .sd button { display: block; width: 100%; font: inherit; font-size: 12.5px; font-weight: 700; color: #e6edf6; background: none; border: 0; border-bottom: 1px solid rgba(255,255,255,.1); padding: 10px 2px; cursor: pointer; text-align: center; line-height: 1.2; }
        .cd-m .sd button.on { background: #0f2c46; color: #7dd3fc; } .cd-m .sd button:disabled { color: #9fb3c8; cursor: default; opacity: .75; }
        .cd-r { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: #cfd5dc; }
        .cd-tb { display: flex; align-items: center; background: #0f2c46; padding: 0 10px; flex: none; overflow-x: auto; scrollbar-width: none; } .cd-tb::-webkit-scrollbar { display: none; }
        .cd-tb .ward { color: #fff; font-weight: 700; padding: 0 22px 0 8px; margin-right: 10px; white-space: nowrap; } .cd-tb .cnt { background: #284c6b; color: #fff; font-size: 12px; border-radius: 12px; padding: 3px 12px; margin-right: 8px; white-space: nowrap; }
        .cd-tb button.t { font: inherit; font-weight: 700; font-size: 14px; color: #fff; background: none; border: 0; border-bottom: 3px solid transparent; padding: 13px 14px; cursor: pointer; white-space: nowrap; }
        .cd-tb button.t.on { color: #4ec3ff; border-bottom-color: #4ec3ff; } .cd-tb .sp { flex: 1; }
        .cd-tb .act { font: inherit; font-weight: 600; font-size: 12.5px; color: #fff; background: none; border: 1px solid rgba(255,255,255,.4); border-radius: 4px; padding: 3px 10px; margin-left: 6px; cursor: pointer; }
        .cd-bd { flex: 1; min-height: 0; display: grid; grid-template-columns: 82px minmax(0, 1fr); }
        .cd-yr { background: #e7ebf0; border-right: 1px solid #b9c2cc; overflow: auto; scrollbar-width: none; padding: 8px 6px; } .cd-yr::-webkit-scrollbar { display: none; }
        .cd-yr h6 { margin: 0 0 6px; font-size: 14px; } .cd-yr div { background: #c5d3df; border-radius: 2px; padding: 3px 6px; margin-bottom: 4px; font-size: 12.5px; font-weight: 700; color: #1c3550; }
        .cd-doc { position: relative; overflow: auto; min-height: 0; padding: 0 12px 12px; }
        .cd-pn { position: sticky; top: 8px; z-index: 5; display: inline-flex; align-items: center; gap: 10px; background: #162f4a; color: #fff; border-radius: 3px; padding: 5px 14px; font-size: 12.5px; margin: 8px 0; } .cd-pn button { font: inherit; background: none; border: 0; color: #fff; cursor: pointer; padding: 0 2px; } .cd-pn button:disabled { opacity: .4; cursor: default; }
        .cd-spread { display: grid; grid-template-columns: repeat(2, 600px); gap: 10px; align-items: start; justify-content: center; }
        .cd-paper { background: #fff; border: 1px solid #aeb6c0; padding: 56px 36px 16px; width: 600px; height: 849px; overflow: hidden; box-sizing: border-box; display: flex; flex-direction: column; line-height: 1.55; }
        .cd-paper .bd { flex: 1; } .cd-paper footer { text-align: center; padding-top: 14px; font-size: 13px; }
        .cd-band { background: #c9a977; color: #fff; padding: 1px 6px; display: flex; justify-content: space-between; margin: 12px 0 6px; font-size: 12px; } .cd-band b { font-weight: 600; }
        .cd-sec { margin-top: 10px; } .cd-sec h5 { margin: 0 0 3px; display: inline-block; background: #e4e9f7; padding: 0 8px 0 0; font-size: 12.5px; } .cd-sec h5::before { content: '\\25A0\\00a0'; }
        .cd-tx { white-space: pre-wrap; overflow-wrap: anywhere; margin-left: 6px; font-size: 12.5px; }
        .cd-t { width: 100%; table-layout: fixed; border-collapse: collapse; margin-bottom: 10px; font-size: 12.5px; } .cd-t th { background: #eef2f7; border: 1px solid #cfd6df; padding: 4px 6px; text-align: left; white-space: normal; } .cd-t td { border: 1px solid #e0e5ec; padding: 3px 6px; vertical-align: top; white-space: pre-wrap; overflow-wrap: anywhere; }
        .cd-none { color: #64748b; margin: 30px 0; text-align: center; } .cd-paper p { margin: 2px 0; font-size: 12.5px; }
        @media (max-width: 1750px) { .cd-spread { grid-template-columns: 600px; } }
        .cd-full { background: #fff; border: 1px solid #aeb6c0; margin-top: 8px; overflow: auto; }
        .cd-lab { margin-top: 8px; background: #fff; border: 1px solid #aeb6c0; overflow: hidden; }
        .cd-o { width: 100%; border-collapse: collapse; font-size: 13px; } .cd-o th { background: #f1f4f7; border: 1px solid var(--border, #e2e8f0); padding: 5px 8px; font-size: 12px; white-space: nowrap; position: sticky; top: 0; z-index: 2; } .cd-o td { border: 1px solid var(--border, #e2e8f0); padding: 6px 8px; vertical-align: top; white-space: nowrap; }
        .cd-o td.nm { white-space: normal; min-width: 220px; } .cd-o td.q, .cd-o td.st { text-align: center; } .cd-o td.none { color: #64748b; white-space: normal; } .cd-o i { font-style: normal; font-size: 11px; font-weight: 700; color: var(--primary); margin-right: 4px; } .cd-o i.n { color: #b9770e; }
        .cd-o tr.b td { background: #eef1f6; color: #222; font-weight: 700; padding: 5px 8px; border-left: 4px solid var(--primary); white-space: normal; } .cd-o tr.b em { font-style: normal; font-weight: 400; color: #666; margin-left: 8px; font-size: 11px; } .cd-o tr.sh td { background: #f2f6f8; font-weight: 700; color: var(--primary); } .cd-o tr.x b { text-decoration: line-through; opacity: .6; }
        @media (max-width: 900px) { .cd { grid-template-columns: 1fr; height: auto; } .cd-l, .cd-m { max-height: 320px; } .cd-bd { grid-template-columns: 1fr; } .cd-yr { display: none; } }
      `}</style>
      <aside className="cd-l">
        <div className="cd-brand">병동뷰</div>
        <form className="cd-srch" onSubmit={e => e.preventDefault()}><b>환자번호</b><input value={qno} onChange={e => setQno(e.target.value)} placeholder={i.ptNo || ''} aria-label="환자번호" /><button type="submit" aria-label="검색">&#128269;</button></form>
        <div className="cd-pt">
          <small>{i.blood || ''}</small>
          <div className="n"><b>{i.name}</b><span>{i.ptNo} &rsaquo;</span></div>
          <div className="a">{i.ageSex}</div>
        </div>
        <div className="cd-kv"><i>HD</i><b>{hd || ''}</b><i>POD</i><b>{pod !== null && pod >= 0 ? pod : ''}</b><i>지정의</i><b>{i.doctor}</b><i>주치의</i><b>{i.attending}</b></div>
        <div className="cd-rj"><i>재원기간</i><b>{i.admit ? `${dot(i.admit)}${i.disDate ? `~${dot(i.disDate)}` : ''}` : ''}</b></div>
        <div className="cd-tl">
          <div className="cd-ys">{years.map(y => <button key={y} type="button" className={y === cur ? 'on' : ''} onClick={() => setYr(y)}>{y}</button>)}</div>
          {evs.filter(e => e.d.slice(0, 4) === cur).map((e, n) => (
            <div key={n} className={`cd-ev ${e.kind === '입원' ? 'in' : e.kind === '응급' ? 'er' : ''}`}>
              <div className="d">{e.d.slice(0, 4)}<small>{e.d.slice(5)}</small></div><div className="m" />
              <div><div className="k">{e.kind}{e.sub && <em>{e.sub}</em>}{e.note && e.kind === '입원' && <em>{e.note}</em>}</div>
                <div className="w">{e.who && <s>{e.who.split(' ')[0]}</s>}{e.who.split(' ').slice(1).join(' ')}</div>
                {e.note && e.kind !== '입원' && <div className="x">{e.note}</div>}{e.ch && <div className="x">{e.ch}</div>}</div>
            </div>
          ))}
        </div>
      </aside>
      <nav className="cd-m" aria-label="메뉴">
        <div className="top">{['외래', '병동', '응급', '통합', '다학제'].map(k => <button key={k} type="button" className={k === (i.ward === '외래' ? '외래' : i.ward === '응급실' ? '응급' : '병동') ? 'on' : ''} disabled={k === '통합' || k === '다학제'} onClick={onBack}>{k}</button>)}</div>
        <div className="sd">{SIDE.map(x => <button key={x.label} type="button" className={x.tab && x.tab === tab ? 'on' : ''} disabled={!x.tab} onClick={() => x.tab && setTab(x.tab)}>{x.label}</button>)}</div>
      </nav>
      <div className="cd-r">
        <nav className="cd-tb" role="tablist" aria-label={title}>
          <span className="ward">{i.ward || '병동'} &#9662;</span><span className="cnt">&#9776; ({TABS.length + 2})</span>
          {TABS.map(t => <button key={t} type="button" role="tab" aria-selected={tab === t} className={`t ${tab === t ? 'on' : ''}`} onClick={() => setTab(t)}>{t}</button>)}
          <span className="sp" />
          {onEdit && <button type="button" className="act" onClick={onEdit}>편집</button>}
          <button type="button" className="act" onClick={onBack}>닫기</button>
        </nav>
        <div className="cd-bd">
          <div className="cd-yr"><h6>{(dates[0] || base).slice(0, 4)}</h6>{dates.map(d => <div key={d}>{d.slice(5).replace('-', '.')}</div>)}</div>
          <div className="cd-doc">
            {tab === '의사처방' ? <div className="cd-full"><OrdersView data={data} /></div> : tab === '검사결과' ? <div className="cd-lab"><LabResults data={data} setData={() => {}} userName="" onJump={() => {}} jumpMsg="" /></div> : <>
            <div className="cd-pn"><span>{pg + 1} / {total}</span><button type="button" disabled={pg <= 0} onClick={() => setPg(Math.max(0, pg - 2))}>PREV</button><span>&middot;</span><button type="button" disabled={pg + 2 >= total} onClick={() => setPg(pg + 2)}>NEXT</button></div>
            <div className="cd-spread">
              {shown.map((p, k) => <div key={pg + k} className="cd-paper"><div className="bd">{p.map((b, j) => <div key={j}>{b.n}</div>)}</div><footer>Page({pg + k + 1}/{total})</footer></div>)}
            </div></>}
          </div>
        </div>
      </div>
    </div>
  );
}
