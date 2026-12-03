'use client';

import { useMemo, useState, type ReactNode } from 'react';
import type { ChartData, Row } from '../types';

// 병동뷰: 입력 화면이 아니라 차트를 문서처럼 읽는 화면. 위 탭으로 기록 종류를 바꾸고, 왼쪽에 환자 요약과 타임라인을 둔다.
const TABS = ['경과전체', '의사처방', '입원기록', '임상관찰', '수술기록', '마취기록', '영양기록', '퇴원요약', '협진기록', '동의서', '간호기록'] as const;
type Tab = (typeof TABS)[number];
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
const Tbl = ({ cols, rows }: { cols: [string, (r: Row) => string][]; rows: Row[] }) => rows.length === 0 ? <p className="cd-none">No data to display</p> : (
  <table className="cd-t"><thead><tr>{cols.map(([h]) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, n) => <tr key={n}>{cols.map(([h, f]) => <td key={h}>{f(r)}</td>)}</tr>)}</tbody></table>
);
const Generic = ({ rows }: { rows: Row[] }) => rows.length === 0 ? <p className="cd-none">No data to display</p> : <>{rows.map((r, n) => (
  <div key={n} className="cd-pg">{Object.entries(r).filter(([, v]) => v).map(([k, v]) => <p key={k}><b>{k}</b> {v}</p>)}</div>
))}</>;

export default function ChartDoc({ data, title, onBack, onEdit }: { data: ChartData; title: string; onBack: () => void; onEdit?: () => void }) {
  const i = data.info;
  const [tab, setTab] = useState<Tab>('경과전체');
  const [yr, setYr] = useState('');
  const base = (i.vbase || '').slice(0, 10) || dayOf(data.progress[0]?.time) || i.admit || '';
  const hd = i.admit && base ? diff(base, i.admit) + 1 : 0;
  const sg = [...data.surgery].filter(s => s.date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const pod = sg && base ? diff(base, sg.date) : null;
  const evs = useMemo(() => {
    const out: { d: string; kind: string; who: string; note: string; sub?: string }[] = [];
    if (i.admit) out.push({ d: i.admit, kind: i.ward === '응급실' ? '응급' : i.ward === '외래' ? '외래' : '입원', who: [i.dept, i.doctor].filter(Boolean).join(' '), note: i.disDate ? `~ ${i.disDate}` : '', sub: sg ? `수술 ${sg.date}` : '' });
    data.history.forEach(h => out.push({ d: h.date || '', kind: h.kind || '외래', who: h.dept || '', note: h.dx || '' }));
    data.appts.filter(a => a.st !== '취소').forEach(a => out.push({ d: a.date || '', kind: '외래 예약', who: [a.dept, a.doc].filter(Boolean).join(' '), note: `${a.time || ''} 예정` }));
    return out.filter(e => e.d).sort((a, b) => b.d.localeCompare(a.d));
  }, [data, i, sg]);
  const years = [...new Set(evs.map(e => e.d.slice(0, 4)))];
  const cur = yr || years[0] || '';
  const prog = [...data.progress].filter(r => r.text).sort((a, b) => (b.time || '').localeCompare(a.time || ''));
  const body = (() => {
    switch (tab) {
      case '경과전체': return prog.length === 0 ? <p className="cd-none">No data to display</p> : prog.map((r, n) => (
        <div key={n} className="cd-pg">
          <Band left={dot(dayOf(r.time))} right={[r.dept, r.author].filter(Boolean).join(' ')} />
          {parseSoap(r.text).map((x, k) => x.k ? <Sec key={k} t={SOAP[x.k]}>{x.v}</Sec> : <div key={k} className="cd-tx">{x.v}</div>)}
        </div>
      ));
      case '의사처방': return <Tbl rows={data.orders.filter(o => !o.kind || o.kind === 'memo')} cols={[['처방명', r => r.name || ''], ['용량', r => `${r.dose || ''}${r.unit || ''}`], ['횟수', r => r.cnt || ''], ['경로', r => r.route || ''], ['시작', r => r.sd || ''], ['종료', r => r.ed || '']]} />;
      case '입원기록': return (
        <div className="cd-pg">
          <Band left={dot(i.admit || '')} right={[i.dept, i.doctor].filter(Boolean).join(' ')} />
          {([['주호소', `${i.cc || ''}${i.onset ? ` (발병 ${i.onset})` : ''}`], ['현병력', i.hpi], ['과거력', i.pmh], ['가족력', i.fh], ['사회력', [i.social, i.drink && `음주 ${i.drink}`, i.smoke && `흡연 ${i.smoke}`].filter(Boolean).join(', ')], ['신체검진', i.pe], ['진단', i.dx], ['계획', i.plan]] as [string, string | undefined][]).filter(([, v]) => v).map(([k, v]) => <Sec key={k} t={k}>{v}</Sec>)}
        </div>
      );
      case '임상관찰': return <Tbl rows={[...data.vitals].filter(r => r.time).sort((a, b) => (b.time || '').localeCompare(a.time || ''))} cols={[['일시', r => r.time || ''], ['혈압', r => (r.sbp && r.dbp ? `${r.sbp}/${r.dbp}` : r.bp || '')], ['맥박', r => r.hr || ''], ['호흡', r => r.rr || ''], ['체온', r => r.bt || ''], ['SpO2', r => r.spo2 || '']]} />;
      case '수술기록': return data.surgery.length === 0 ? <p className="cd-none">No data to display</p> : data.surgery.map((s, n) => (
        <div key={n} className="cd-pg"><Band left={dot(s.date || '')} right={s.dept} /><Sec t="수술명">{s.name}</Sec>{s.anes && <Sec t="마취">{s.anes}</Sec>}{s.note && <Sec t="소견">{s.note}</Sec>}</div>
      ));
      case '마취기록': return <Generic rows={data.anes} />;
      case '영양기록': return <Generic rows={[...data.nutrition, ...data.diet]} />;
      case '퇴원요약': return (
        <div className="cd-pg">
          <Band left={dot(i.disDate || '')} right={i.dept} />
          {([['최종진단명', i.dx], ['수술/시술 및 처치', data.surgery.map(s => `${dot(s.date || '')} ${s.name}`).join('\n')], ['입원사유', i.cc], ['현병력', i.hpi], ['과거력', i.pmh], ['치료 및 경과요약', prog.slice().reverse().map(r => `${dot(dayOf(r.time))} ${r.text.replace(/\s+/g, ' ').replace(/^S\)/, '').slice(0, 160)}`).join('\n')], ['퇴원 방법', i.disMethod], ['퇴원 후 진료계획', i.disFu], ['퇴원 교육', i.disEdu]] as [string, string | undefined][]).filter(([, v]) => v).map(([k, v]) => <Sec key={k} t={k}>{v}</Sec>)}
        </div>
      );
      case '협진기록': return data.consult.length === 0 ? <p className="cd-none">No data to display</p> : data.consult.map((c, n) => (
        <div key={n} className="cd-pg"><Band left={dot(c.date || '')} right={`${c.dept || ''} → ${c.rdept || ''}`} /><Sec t="의뢰">{c.req}</Sec>{c.reply && <Sec t="회신">{c.reply}</Sec>}</div>
      ));
      case '동의서': return <Tbl rows={data.consent} cols={[['동의서', r => r.name || r.title || ''], ['일자', r => r.date || r.time || ''], ['상태', r => r.st || '']]} />;
      case '간호기록': return <Tbl rows={[...data.notes].sort((a, b) => (b.time || '').localeCompare(a.time || ''))} cols={[['일시', r => r.time || ''], ['간호진단/문제', r => r.focus || ''], ['내용', r => r.text || ''], ['작성자', r => r.author || '']]} />;
    }
  })();
  return (
    <div className="cd">
      <style>{`
        .cd { display: grid; grid-template-columns: 250px minmax(0, 1fr); height: calc(100dvh - 70px); min-height: 480px; border: 1px solid #94a3b8; border-radius: 6px; overflow: hidden; background: #e9edf2; font-size: 13px; }
        .cd-l { background: #1c3550; color: #e6edf6; display: flex; flex-direction: column; min-height: 0; }
        .cd-l h2 { margin: 0; padding: 12px 14px; font-size: 15px; border-bottom: 1px solid rgba(255,255,255,.15); }
        .cd-pt { padding: 12px 14px; border-bottom: 1px solid rgba(255,255,255,.15); }
        .cd-pt b { font-size: 18px; } .cd-pt span { margin-left: 6px; opacity: .85; } .cd-pt p { margin: 4px 0 0; opacity: .85; }
        .cd-kv { display: grid; grid-template-columns: auto 1fr auto 1fr; gap: 4px 8px; padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,.15); font-size: 12.5px; }
        .cd-kv i { font-style: normal; opacity: .7; }
        .cd-tl { flex: 1; min-height: 0; overflow: auto; padding: 6px 10px 12px; scrollbar-width: none; } .cd-tl::-webkit-scrollbar { display: none; }
        .cd-ys { display: flex; gap: 4px; flex-wrap: wrap; padding: 4px 4px 8px; } .cd-ys button { font: inherit; font-size: 12px; padding: 1px 8px; border: 1px solid rgba(255,255,255,.35); background: transparent; color: inherit; border-radius: 3px; cursor: pointer; } .cd-ys button.on { background: #fff; color: #1c3550; }
        .cd-ev { border-left: 2px solid rgba(255,255,255,.35); margin-left: 6px; padding: 4px 0 8px 10px; position: relative; } .cd-ev::before { content: ''; position: absolute; left: -6px; top: 8px; width: 10px; height: 10px; border-radius: 50%; background: #5aa0e6; }
        .cd-ev.in::before { background: #3ccf91; } .cd-ev.er::before { background: #ef6b5b; }
        .cd-ev b { display: block; } .cd-ev span { display: block; opacity: .8; font-size: 12px; }
        .cd-r { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
        .cd-tb { display: flex; align-items: center; background: #1c3550; padding: 0 8px; overflow-x: auto; scrollbar-width: none; flex: none; }
        .cd-tb button { font: inherit; font-weight: 700; color: #cdd9e8; background: none; border: 0; border-bottom: 3px solid transparent; padding: 11px 12px; cursor: pointer; white-space: nowrap; }
        .cd-tb button.on { color: #fff; border-bottom-color: #4aa3ff; }
        .cd-tb .sp { flex: 1; } .cd-tb .act { border: 1px solid rgba(255,255,255,.4); border-radius: 4px; padding: 3px 10px; margin: 0 2px; font-weight: 600; color: #fff; border-bottom: 1px solid rgba(255,255,255,.4); }
        .cd-bd { flex: 1; min-height: 0; overflow: auto; padding: 14px 18px; display: flex; flex-direction: column; align-items: center; gap: 14px; }
        .cd-pg { background: #fff; border: 1px solid #cfd6df; box-shadow: 0 1px 4px rgba(15,23,42,.12); width: min(860px, 100%); box-sizing: border-box; padding: 18px 28px 22px; font-family: 'Noto Sans KR', sans-serif; line-height: 1.6; }
        .cd-band { background: #c9a977; color: #fff; padding: 2px 8px; display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 12.5px; }
        .cd-sec { margin-top: 10px; } .cd-sec h5 { margin: 0 0 2px; display: inline-block; background: #e4e9f7; padding: 0 8px; font-size: 12.5px; } .cd-sec h5::before { content: '\\25A0\\00a0'; }
        .cd-tx { white-space: pre-wrap; overflow-wrap: anywhere; }
        .cd-t { width: min(1000px, 100%); border-collapse: collapse; background: #fff; } .cd-t th { background: #eaf0f7; border: 1px solid #cfd6df; padding: 5px 8px; text-align: left; white-space: nowrap; } .cd-t td { border: 1px solid #e0e5ec; padding: 4px 8px; vertical-align: top; white-space: pre-wrap; }
        .cd-none { color: #64748b; margin: 30px 0; } .cd-pg p { margin: 2px 0; }
        @media (max-width: 900px) { .cd { grid-template-columns: 1fr; height: auto; } .cd-l { max-height: 280px; } }
      `}</style>
      <aside className="cd-l">
        <h2>병동뷰</h2>
        <div className="cd-pt"><b>{i.name}</b><span>{i.ageSex}</span><p>{i.ptNo} {i.ward && `· ${[i.ward, i.bed].filter(Boolean).join(' ')}`}</p></div>
        <div className="cd-kv"><i>HD</i><b>{hd || ''}</b><i>POD</i><b>{pod !== null && pod >= 0 ? pod : ''}</b><i>지정의</i><b>{i.doctor}</b><i>주치의</i><b>{i.attending}</b><i style={{ gridColumn: 'span 1' }}>재원</i><b style={{ gridColumn: 'span 3' }}>{i.admit ? `${dot(i.admit)}${i.disDate ? ` ~ ${dot(i.disDate)}` : ''}` : ''}</b></div>
        <div className="cd-tl">
          <div className="cd-ys">{years.map(y => <button key={y} type="button" className={y === cur ? 'on' : ''} onClick={() => setYr(y)}>{y}</button>)}</div>
          {evs.filter(e => e.d.slice(0, 4) === cur).map((e, n) => (
            <div key={n} className={`cd-ev ${e.kind === '입원' ? 'in' : e.kind === '응급' ? 'er' : ''}`}><b>{e.d.slice(5)} {e.kind}</b><span>{e.who}</span>{e.note && <span>{e.note}</span>}{e.sub && <span>{e.sub}</span>}</div>
          ))}
        </div>
      </aside>
      <div className="cd-r">
        <nav className="cd-tb" role="tablist" aria-label={title}>
          {TABS.map(t => <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}
          <span className="sp" />
          {onEdit && <button type="button" className="act" onClick={onEdit}>편집</button>}
          <button type="button" className="act" onClick={onBack}>닫기</button>
        </nav>
        <div className="cd-bd">{body}</div>
      </div>
    </div>
  );
}
