'use client';

import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import type { ChartData, Row } from '../types';
import { vnow } from '../vclock';

type R = { id: string; ward: string | null; bed: string | null; name: string | null; ageSex: string | null };
export type Pt = { r: R; d: ChartData };

const p2 = (n: number) => String(n).padStart(2, '0');
const ymd = (t: Date) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
const hhmm = (t: Date) => `${p2(t.getHours())}:${p2(t.getMinutes())}`;
export const bedOf = (p: Pt) => p.r.bed || p.d.info.bed || '';
// 병실/병상 나누기: 703-1 -> 703, 1
export const split = (b: string) => { const m = b.match(/^(\d+)[-\s]?(\d+)?/); return m ? [m[1], m[2] || ''] : [b, '']; };
const sexAge = (d: ChartData, r: R) => (d.info.ageSex || r.ageSex || '').replace(/\s/g, '');
// 'MM-DD HH:mm' 또는 'YYYY-MM-DD HH:mm' 에서 월일, 시각 꺼내기
const stampOf = (s?: string) => { const m = (s || '').match(/(?:\d{4}-)?(\d{2})-(\d{2})\s+(\d{2}:\d{2})/); return m ? { md: `${m[1]}-${m[2]}`, hm: m[3] } : null; };
const bstSorted = (d: ChartData) => [...(d.bst || [])].filter(r => r.glu && stampOf(r.time)).sort((a, b) => (a.time || '').localeCompare(b.time || ''));

// 병동 환자들의 차트를 읽어 온다(현재 환자는 화면의 데이터를 그대로 쓴다)
export function useWardPts(roster: R[], ward: string, caseId: string, data: ChartData) {
  const [pts, setPts] = useState<Pt[] | null>(null);
  useEffect(() => {
    let off = false;
    (async () => {
      const got: Pt[] = [];
      for (const r of roster.filter(x => x.ward && x.ward === ward).slice(0, 30)) {
        if (r.id === caseId) { got.push({ r, d: data }); continue; }
        try {
          const res = await fetch(`/api/ehr/${r.id}/pda`, { cache: 'no-store' });
          if (res.ok) { const j = (await res.json()) as { data: ChartData }; got.push({ r, d: j.data }); }
        } catch { /* 건너뜀 */ }
      }
      if (!off) setPts(got.sort((a, b) => bedOf(a).localeCompare(bedOf(b), 'ko', { numeric: true })));
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ward, caseId]);
  return pts;
}

export type WwKind = 'bstw' | 'bst' | 'miss' | 'tfn';
type Props = { kind: WwKind; roster: R[]; ward: string; caseId: string; data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; userName: string; duty: string; onClose?: () => void };

export default function WardWins(p: Props) {
  return p.kind === 'tfn' ? <Transfusion {...p} /> : p.kind === 'miss' ? <Missing {...p} /> : p.kind === 'bstw' ? <BstWard {...p} /> : <BstOne {...p} />;
}

/* ---------- BST 입력창(개별 입력) ---------- */
function BstInput({ day, onSave, onClose }: { day: string; onSave: (date: string, time: string, glu: string, note: string) => void; onClose: () => void }) {
  const [date, setDate] = useState(day);
  const [time, setTime] = useState('11:00');
  const [glu, setGlu] = useState('');
  const [note, setNote] = useState('');
  const [rx, setRx] = useState(true);
  const [msg, setMsg] = useState('');
  const g = Number(glu);
  const save = () => {
    if (!/^\d{2}:\d{2}$/.test(time)) { setMsg('시간을 확인하세요'); return; }
    if (!glu.trim() || Number.isNaN(g) || g < 10 || g > 900) { setMsg('측정값을 확인하세요'); return; }
    onSave(date, time, String(g), note.trim());
  };
  return (
    <div className="ww-ov" role="dialog" aria-label="BST개별입력">
      <div className="ww-dg">
        <div className="ww-dh">BST개별입력</div>
        <div className="ww-db">
          <div className="ww-r"><label>측정일시</label><input type="date" value={date} max={day} onChange={e => setDate(e.target.value)} /><input type="time" value={time} onChange={e => setTime(e.target.value)} />
            {['06:00', '11:00', '17:00', '22:00'].map(t => <button key={t} type="button" className="ww-q" onClick={() => setTime(t)}>{t}</button>)}</div>
          <div className="ww-r"><label>측정값</label><input className="ww-w" inputMode="numeric" placeholder="BST 측정값" value={glu} onChange={e => setGlu(e.target.value.replace(/\D/g, ''))} /></div>
          <div className="ww-r"><label>비교내용</label><input className="ww-w" placeholder="BST 비교 내용" value={note} onChange={e => setNote(e.target.value)} /></div>
          <div className="ww-r"><label /><label className="ww-ck"><input type="checkbox" checked={rx} onChange={e => setRx(e.target.checked)} />처치/재료처방 발행</label></div>
          {msg && <div className="ww-msg">{msg}</div>}
        </div>
        <div className="ww-df"><button type="button" onClick={save}>저장</button><button type="button" onClick={onClose}>종료</button></div>
      </div>
    </div>
  );
}

/* ---------- BST기록(개별) ---------- */
function BstOne({ data, setData, userName, onClose }: Props) {
  const today = ymd(vnow());
  const [day, setDay] = useState(today);
  const [three, setThree] = useState(false);
  const [inp, setInp] = useState(false);
  const shift = (n: number) => { const t = new Date(`${day}T00:00:00`); t.setDate(t.getDate() + n); setDay(ymd(t)); };
  const colOf = (dstr: string) => bstSorted(data).filter(r => stampOf(r.time)?.md === dstr.slice(5));
  const days = three ? [-2, -1, 0].map(n => { const t = new Date(`${day}T00:00:00`); t.setDate(t.getDate() + n); return ymd(t); }) : [-1, 0].map(n => { const t = new Date(`${day}T00:00:00`); t.setDate(t.getDate() + n); return ymd(t); });
  const i = data.info;
  const save = (date: string, time: string, glu: string, note: string) => {
    const row: Row = { time: `${date.slice(5)} ${time}`, meal: '', glu, ins: '', dose: '', site: '', note, by: userName };
    setData(d => ({ ...d, bst: [...d.bst, row] }));
    setDay(date);
    setInp(false);
  };
  return (
    <div className="ww">
      <div className="ww-top">
        <label>환자번호</label><span className="ww-v">{i.ptNo}</span><span className="ww-v">{i.name}</span>
        <label>입원일</label><span className="ww-v">{(i.admit || '').slice(0, 10)}</span>
        <label>조회일자</label>
        <button type="button" className="ww-n" onClick={() => shift(-1)} aria-label="전일">&lt;</button>
        <input type="date" value={day} max={today} onChange={e => e.target.value && setDay(e.target.value)} />
        <button type="button" className="ww-n" onClick={() => shift(1)} disabled={day >= today} aria-label="다음일">&gt;</button>
      </div>
      <div className="ww-pn">
        {days.map(dd => (
          <div key={dd} className="ww-half">
            <table className="ww-t">
              <thead><tr><th colSpan={6}>{dd}</th></tr><tr><th>시간</th><th>혈당(mg/dl)</th><th>약품명</th><th>용량</th><th>용법</th><th>Acting</th></tr></thead>
              <tbody>
                {colOf(dd).map((r, k) => <tr key={k}><td>{stampOf(r.time)?.hm}</td><td>{r.glu}</td><td className="l">{r.ins}</td><td>{r.dose ? `${r.dose}U` : ''}</td><td>{r.ins ? 'SC' : ''}</td><td>{r.acting || ''}</td></tr>)}
                {colOf(dd).length === 0 && <tr><td colSpan={6} className="ww-no">No data to display</td></tr>}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <div className="ww-ft">
        <button type="button" onClick={() => setThree(v => !v)}>{three ? '2일치 보기' : '3일치 보기'}</button>
        <span className="ww-nt">배너 정보와 환자가 일치해야 개별입력 가능합니다.</span>
        <button type="button" onClick={() => setInp(true)}>개별입력</button>
        <button type="button" onClick={onClose}>종료</button>
      </div>
      {inp && <BstInput day={today} onSave={save} onClose={() => setInp(false)} />}
      <style>{CSS}</style>
    </div>
  );
}

/* ---------- BST기록(병동일괄) ---------- */
function BstWard({ roster, ward, caseId, data, setData, userName, duty, onClose }: Props) {
  const pts = useWardPts(roster, ward, caseId, data);
  const today = ymd(vnow());
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('11:00');
  const [vals, setVals] = useState<Record<string, [string, string]>>({});
  const [sel, setSel] = useState('');
  const [rx, setRx] = useState(true);
  const [msg, setMsg] = useState('');
  const [one, setOne] = useState(false);
  const diet = (d: ChartData) => [...(d.diet || [])].filter(x => x.date && x.date <= today).sort((a, b) => (a.date || '').localeCompare(b.date || '')).slice(-1)[0];
  const set = (id: string, k: 0 | 1, v: string) => setVals(s => ({ ...s, [id]: k === 0 ? [v.replace(/\D/g, ''), s[id]?.[1] || ''] : [s[id]?.[0] || '', v] }));
  const save = () => {
    const mine = Object.entries(vals).filter(([id, [g]]) => id === caseId && g);
    if (!mine.length) { setMsg('입력한 BST가 없습니다'); return; }
    if (!/^\d{2}:\d{2}$/.test(time)) { setMsg('측정시각을 확인하세요'); return; }
    if (`${date} ${time}` > `${today} ${hhmm(vnow())}`) { setMsg('미래 시각은 입력할 수 없습니다'); return; }
    const [, [g, note]] = mine[0];
    const n = Number(g);
    if (n < 10 || n > 900) { setMsg('측정값을 확인하세요'); return; }
    const row: Row = { time: `${date.slice(5)} ${time}`, meal: '', glu: String(n), ins: '', dose: '', site: '', note, by: userName };
    setData(d => ({ ...d, bst: [...d.bst, row] }));
    setVals({});
    setMsg('저장했어요.');
  };
  return (
    <div className="ww">
      <div className="ww-top"><label>병동</label><span className="ww-v">{ward}</span><label>Duty</label><span className="ww-v">{duty}</span><span className="ww-sp" /><button type="button" className="ww-b" onClick={() => setMsg('')}>조회 (F2)</button></div>
      <div className="ww-sc">
        <table className="ww-t">
          <thead><tr><th>병실</th><th>병상</th><th>환자번호</th><th>환자명</th><th>성별/나이</th><th>신규 BST</th><th>신규 BST 비교내용</th><th>최근 BST</th><th>최근 BST 비교내용</th><th>측정일시</th><th>현재식이정보</th></tr></thead>
          <tbody>
            {!pts && <tr><td colSpan={11} className="ww-no">불러오는 중</td></tr>}
            {pts?.map(({ r, d }) => {
              const [rm, bd] = split(bedOf({ r, d })); const last = bstSorted(d).slice(-1)[0]; const st = stampOf(last?.time); const me = r.id === caseId; const df = diet(d);
              return (
                <tr key={r.id} className={sel === r.id ? 'on' : ''} onClick={() => setSel(r.id)}>
                  <td>{rm}</td><td>{bd}</td><td>{d.info.ptNo}</td><td>{r.name || d.info.name}</td><td>{sexAge(d, r)}</td>
                  <td className="ww-in"><input inputMode="numeric" disabled={!me} title={me ? '' : '연습 환경에서는 현재 열린 환자만 입력할 수 있습니다'} value={vals[r.id]?.[0] || ''} onChange={e => set(r.id, 0, e.target.value)} /></td>
                  <td className="ww-in"><input disabled={!me} value={vals[r.id]?.[1] || ''} onChange={e => set(r.id, 1, e.target.value)} /></td>
                  <td className="ww-pk">{last?.glu || ''}</td><td className="ww-pk l">{last?.note || ''}</td><td className="ww-pk r">{st ? `${st.md.replace('-', '/')} ${st.hm}` : ''}</td>
                  <td className="l ww-bl">{df ? [df.type, df.amt && df.amt !== '-' ? df.amt : ''].filter(Boolean).join(' ') : ''}</td>
                </tr>
              );
            })}
            {pts?.length === 0 && <tr><td colSpan={11} className="ww-no">No data to display</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="ww-ft">
        <button type="button" onClick={() => sel ? setOne(true) : setMsg('환자를 선택하세요')}>개별 상세내역 조회 &rsaquo;</button>
        <span className="ww-sp" />
        {msg && <span className="ww-nt">{msg}</span>}
        <label>측정일시</label><input type="date" value={date} max={today} onChange={e => e.target.value && setDate(e.target.value)} /><input type="time" value={time} onChange={e => setTime(e.target.value)} />
        {['06:00', '11:00', '17:00', '22:00'].map(t => <button key={t} type="button" className="ww-q" onClick={() => setTime(t)}>{t}</button>)}
        <label className="ww-ck"><input type="checkbox" checked={rx} onChange={e => setRx(e.target.checked)} />처치/재료처방 발행</label>
        <button type="button" onClick={save}>저장</button><button type="button" onClick={() => window.print()}>출력</button><button type="button" onClick={onClose}>종료</button>
      </div>
      {one && (
        <div className="ww-ov"><div className="ww-dg ww-big"><BstDetail pt={pts?.find(x => x.r.id === sel)} onClose={() => setOne(false)} /></div></div>
      )}
      <style>{CSS}</style>
    </div>
  );
}

// 병동일괄에서 고른 환자의 BST 기록 조회(읽기)
function BstDetail({ pt, onClose }: { pt?: Pt; onClose: () => void }) {
  const today = ymd(vnow());
  const [day, setDay] = useState(today);
  const rows = (dstr: string) => (pt ? bstSorted(pt.d).filter(r => stampOf(r.time)?.md === dstr.slice(5)) : []);
  const prev = (() => { const t = new Date(`${day}T00:00:00`); t.setDate(t.getDate() - 1); return ymd(t); })();
  return (
    <>
      <div className="ww-dh">BST기록 (개별)</div>
      <div className="ww-top"><label>환자번호</label><span className="ww-v">{pt?.d.info.ptNo}</span><span className="ww-v">{pt?.r.name}</span><label>조회일자</label><input type="date" value={day} max={today} onChange={e => e.target.value && setDay(e.target.value)} /></div>
      <div className="ww-pn">
        {[prev, day].map(dd => (
          <div key={dd} className="ww-half"><table className="ww-t"><thead><tr><th colSpan={3}>{dd}</th></tr><tr><th>시간</th><th>혈당(mg/dl)</th><th>Comment</th></tr></thead>
            <tbody>{rows(dd).map((r, k) => <tr key={k}><td>{stampOf(r.time)?.hm}</td><td>{r.glu}</td><td className="l">{r.note}</td></tr>)}{rows(dd).length === 0 && <tr><td colSpan={3} className="ww-no">No data to display</td></tr>}</tbody></table></div>
        ))}
      </div>
      <div className="ww-df"><button type="button" onClick={onClose}>종료</button></div>
    </>
  );
}

/* ---------- 간호기록미비현황 ---------- */
function Missing({ roster, ward, caseId, data, duty, onClose }: Props) {
  const pts = useWardPts(roster, ward, caseId, data);
  const today = ymd(vnow());
  const [d1, setD1] = useState(today);
  const [dt, setDt] = useState(duty || 'D');
  const [tr, setTr] = useState(false);
  const [dc, setDc] = useState(false);
  const [run, setRun] = useState(0);
  const rows = useMemo(() => (pts || []).map(({ r, d }) => {
    // 투약: 약 처방 중 시행 기록(t1...)이 한 번도 없는 건수
    const med = (d.orders || []).filter(o => !o.kind && o.route && !/^(완료|중지|취소)$/.test(o.st || '') && !Object.keys(o).some(k => /^t\d+$/.test(k)));
    // 간호활동: 오늘 예정 일정 중 시행되지 않은 건수
    const act = (d.sched || []).filter(s => s.st === '예정').length;
    // 간호기록: 오늘 선택한 근무조의 기록이 없으면 미비
    const md = d1.slice(5);
    const note = (d.notes || []).some(n => stampOf(n.time)?.md === md && (!dt || n.shift === dt));
    // 수혈기록: 시작 후 종료 기록이 없는 혈액
    const tf = (d.transfusion || []);
    const open = tf.filter(x => x.step === '시작' && !tf.some(y => y.step === '종료' && y.bno && x.bno && y.bno.includes(x.bno.split(',')[0].trim()))).length;
    return { r, d, med: med.length, act, note, open };
  }), [pts, d1, dt]);
  void run;
  return (
    <div className="ww">
      <div className="ww-top">
        <label>병동</label><span className="ww-v">{ward}</span><label>Duty</label>
        <select value={dt} onChange={e => setDt(e.target.value)}>{['D', 'E', 'N'].map(x => <option key={x}>{x}</option>)}</select>
        <label>조회일시</label><input type="date" value={d1} max={today} onChange={e => e.target.value && setD1(e.target.value)} />
        <label className="ww-ck"><input type="checkbox" checked={tr} onChange={e => setTr(e.target.checked)} />전출</label>
        <label className="ww-ck"><input type="checkbox" checked={false} readOnly disabled />전실</label>
        <label className="ww-ck"><input type="checkbox" checked={dc} onChange={e => setDc(e.target.checked)} />퇴원</label>
        <span className="ww-sp" /><button type="button" className="ww-b" onClick={() => setRun(x => x + 1)}>조회(F2)</button>
      </div>
      <div className="ww-sc">
        <table className="ww-t ww-ms">
          <thead><tr><th>병실</th><th>병상</th><th>환자번호</th><th>환자명</th><th>투약</th><th>간호활동</th><th>간호기록</th><th>수혈기록</th><th>퇴원후건강관리계획지</th></tr></thead>
          <tbody>
            {!pts && <tr><td colSpan={9} className="ww-no">불러오는 중</td></tr>}
            {rows.map(({ r, d, med, act, note, open }) => { const [rm, bd] = split(bedOf({ r, d })); return (
              <tr key={r.id}><td>{rm}</td><td>{bd}</td><td>{d.info.ptNo}</td><td>{r.name || d.info.name}</td>
                <td className={med ? 'ww-red' : ''}>{med ? `${med}건` : ''}</td><td className={act ? 'ww-red' : ''}>{act ? `${act}건` : ''}</td><td className={note ? '' : 'ww-red'}>{note ? '' : '미 비'}</td><td className={open ? 'ww-red' : ''}>{open ? `${open}건` : ''}</td><td /></tr>
            ); })}
            {pts?.length === 0 && <tr><td colSpan={9} className="ww-no">No data to display</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="ww-ft"><span className="ww-sp" /><button type="button" onClick={onClose}>종료</button></div>
      <style>{CSS}</style>
    </div>
  );
}


/* ---------- 수혈기록 ---------- */
const STAGES = ['혈액확인', '시작', '수혈중', '종료'] as const;
const STEP_OF: Record<(typeof STAGES)[number], string> = { 혈액확인: '확인', 시작: '시작', 수혈중: '수혈중', 종료: '종료' };
const REACT = ['없음', '발열', '오한', '심계항진', '소양감', '두드러기', '호흡곤란', '피부발적', '통증(IV부위 포함)', '혈압변화', '오심', '구토', '피부창백', '두통', '혈뇨', '무감각(얼굴,입주위)', '출혈', '흉통'];
type SF = { date: string; time: string; by: string; bp: string; pr: string; rr: string; bt: string; re: string[]; note: string };
const emptyF = (date: string): SF => ({ date, time: '', by: '', bp: '', pr: '', rr: '', bt: '', re: [], note: '' });

function Transfusion({ data, setData, userName, onClose }: Props) {
  const today = ymd(vnow());
  const tf = data.transfusion || [];
  const units = useMemo(() => {
    const m = new Map<string, { key: string; blood: string; bno: string; steps: Row[] }>();
    tf.forEach(r => { const key = r.bno || r.blood || ''; if (!key) return; const u = m.get(key) || { key, blood: r.blood || '', bno: r.bno || '', steps: [] }; u.steps.push(r); m.set(key, u); });
    return [...m.values()];
  }, [tf]);
  const [sel, setSel] = useState('');
  const [stage, setStage] = useState<(typeof STAGES)[number]>('혈액확인');
  const [f, setF] = useState<SF>(emptyF(today));
  const [msg, setMsg] = useState('');
  const u = units.find(x => x.key === sel);
  const status = (x: { steps: Row[] }) => (x.steps.some(r => r.step === '종료') ? '종료' : x.steps.some(r => r.step === '수혈중') ? '수혈중' : x.steps.some(r => r.step === '시작') ? '시작' : '확인');
  const nowHm = () => hhmm(vnow());
  const set = <K extends keyof SF>(k: K, v: SF[K]) => setF(s => ({ ...s, [k]: v }));
  const pick = (k: string) => { setSel(k); setMsg(''); setF(emptyF(today)); };
  const save = () => {
    if (!u) { setMsg('수혈할 혈액을 선택하세요'); return; }
    if (!/^\d{2}:\d{2}$/.test(f.time)) { setMsg('일시를 확인하세요'); return; }
    if (`${f.date} ${f.time}` > `${today} ${nowHm()}`) { setMsg('미래 시각은 입력할 수 없습니다'); return; }
    if (stage !== '혈액확인' && (!f.bp || !f.pr)) { setMsg('활력징후(BP, PR)를 입력하세요'); return; }
    const step = STEP_OF[stage];
    if (step === '시작' && !u.steps.some(r => r.step === '확인')) { setMsg('혈액확인을 먼저 기록하세요'); return; }
    const note = [stage === '혈액확인' && f.by ? `2인 확인 완료: ${userName}, ${f.by}` : '', f.re.length ? `이상반응: ${f.re.join(', ')}` : '', f.note].filter(Boolean).join(' / ');
    const row: Row = { time: `${f.date.slice(5)} ${f.time}`, step, blood: u.blood, bno: u.bno, bp: f.bp, pr: f.pr, rr: f.rr, bt: f.bt, note };
    setData(d => ({ ...d, transfusion: [...d.transfusion, row] }));
    setF(emptyF(today)); setMsg('저장했어요.');
  };
  const del = () => {
    if (!u) return;
    const last = [...u.steps].sort((a, b) => (a.time || '').localeCompare(b.time || '')).pop();
    if (!last) return;
    setData(d => ({ ...d, transfusion: d.transfusion.filter(r => r !== last) }));
    setMsg('마지막 기록을 삭제했어요.');
  };
  const i = data.info;
  return (
    <div className="ww tf">
      <div className="ww-top">
        <label>환자정보</label><span className="ww-v">{i.ptNo}</span><span className="ww-v">{i.name}</span><span className="ww-v" style={{ minWidth: 40 }}>{(i.ageSex || '').split('/')[0]}</span><span className="ww-v" style={{ minWidth: 40 }}>{(i.ageSex || '').split('/')[1] || ''}</span>
        <label>혈액형</label><span className="ww-v" style={{ minWidth: 40 }}>{i.blood || ''}</span>
        <span className="ww-sp" />
      </div>
      <div className="ww-pn tf-up">
        <div className="ww-half">
          <div className="tf-h">불출혈액<span>{units.length}개</span></div>
          <table className="ww-t"><thead><tr><th>혈액번호</th><th>혈액명</th><th>상태</th><th>최근 기록</th></tr></thead>
            <tbody>
              {units.map(x => <tr key={x.key} className={sel === x.key ? 'on' : ''} onClick={() => pick(x.key)} style={{ cursor: 'pointer' }}><td>{x.bno}</td><td className="l">{x.blood}</td><td>{status(x)}</td><td>{[...x.steps].sort((a, b) => (a.time || '').localeCompare(b.time || '')).slice(-1)[0]?.time}</td></tr>)}
              {units.length === 0 && <tr><td colSpan={4} className="ww-no">No data to display</td></tr>}
            </tbody></table>
        </div>
        <div className="ww-half">
          <div className="tf-h">선택 혈액 경과</div>
          <table className="ww-t"><thead><tr><th>일시</th><th>단계</th><th>BP</th><th>PR</th><th>RR</th><th>BT</th><th>비고</th></tr></thead>
            <tbody>
              {(u?.steps || []).map((r, k) => <tr key={k}><td>{r.time}</td><td>{r.step}</td><td>{r.bp}</td><td>{r.pr}</td><td>{r.rr}</td><td>{r.bt}</td><td className="l">{r.note}</td></tr>)}
              {!u && <tr><td colSpan={7} className="ww-no">혈액을 선택하세요</td></tr>}
            </tbody></table>
        </div>
      </div>
      <div className="tf-f">
        <div className="tf-st">{STAGES.map(s => <button key={s} type="button" className={stage === s ? 'on' : ''} onClick={() => { setStage(s); setMsg(''); }}>{s}</button>)}</div>
        <div className="tf-g">
          <label>일시</label>
          <span className="tf-i"><input type="date" value={f.date} max={today} onChange={e => e.target.value && set('date', e.target.value)} /><input type="time" value={f.time} onChange={e => set('time', e.target.value)} /><button type="button" onClick={() => { set('time', nowHm()); set('date', today); }}>C</button></span>
          <label>{stage === '혈액확인' ? '확인자' : stage === '종료' ? '종료자' : '실시자'}</label>
          <span className="tf-i"><input className="tf-n" value={f.by} placeholder={stage === '혈액확인' ? '2인 확인 간호사' : ''} onChange={e => set('by', e.target.value)} /></span>
        </div>
        {stage !== '혈액확인' && (
          <>
            <div className="tf-g">
              <label>활력징후</label>
              <span className="tf-i">BP<input className="tf-s" inputMode="numeric" placeholder="120/80" value={f.bp} onChange={e => set('bp', e.target.value.replace(/[^\d/]/g, ''))} />PR<input className="tf-s" inputMode="numeric" value={f.pr} onChange={e => set('pr', e.target.value.replace(/\D/g, ''))} />RR<input className="tf-s" inputMode="numeric" value={f.rr} onChange={e => set('rr', e.target.value.replace(/\D/g, ''))} />BT<input className="tf-s" inputMode="decimal" value={f.bt} onChange={e => set('bt', e.target.value.replace(/[^\d.]/g, ''))} />℃</span>
            </div>
            {stage !== '시작' && (
              <div className="tf-g tf-rx"><label>수혈관련 이상반응</label>
                <span className="tf-c">{REACT.map(x => <label key={x} className="ww-ck"><input type="checkbox" checked={f.re.includes(x)} onChange={e => set('re', e.target.checked ? (x === '없음' ? ['없음'] : [...f.re.filter(y => y !== '없음'), x]) : f.re.filter(y => y !== x))} />{x}</label>)}</span>
              </div>
            )}
          </>
        )}
        <div className="tf-g"><label>특이사항</label><span className="tf-i" style={{ flex: 1 }}><textarea maxLength={100} value={f.note} onChange={e => set('note', e.target.value)} /><em>{f.note.length}/100</em></span></div>
      </div>
      <div className="ww-ft">
        <button type="button" disabled>반납(취소)</button><button type="button" disabled>폐기</button><button type="button" disabled>보관</button>
        <span className="ww-sp" />{msg && <span className="ww-nt">{msg}</span>}
        <button type="button" className="ww-b" onClick={save}>저장</button><button type="button" onClick={del}>삭제</button><button type="button" onClick={onClose}>종료</button>
      </div>
      <style>{CSS}</style>
    </div>
  );
}

/* ---------- 감염병 안내사항 경고창 ---------- */
export function InfectionNotice({ name, iso, onOk }: { name: string; iso: string; onOk: () => void }) {
  const lines = /CRE|CPE/i.test(iso)
    ? ['CRE 보균환자 격리(마지막 양성보고 검체채취일 기준):', '3주 이내 격리', '3주~3개월 선제격리', '단, CPE는 마지막 양성일 기준 1년 이내까지 선제격리']
    : /공기|airborne|결핵|TB/i.test(iso) ? ['공기주의 격리 대상입니다.', '음압격리실 배정, N95 마스크 착용 후 입실', '환자 이동 시 수술용 마스크 착용']
    : /비말|droplet/i.test(iso) ? ['비말주의 격리 대상입니다.', '1인실 또는 코호트 격리, 입실 시 수술용 마스크 착용', '환자 이동 시 수술용 마스크 착용']
    : /접촉|contact/i.test(iso) ? ['접촉주의 격리 대상입니다.', '입실 시 장갑, 가운 착용', '전용 청진기, 체온계 사용 및 환경 소독']
    : [`${iso} 격리 대상입니다.`, '격리 종류에 맞는 표지, 보호구, 환경관리를 시행하세요.'];
  return (
    <div className="ww-ov ww-top2" role="alertdialog" aria-label="경고">
      <div className="ww-dg ww-al">
        <div className="ww-dh">경고</div>
        <div className="ww-alb">
          <p>{name} 환자의 감염병 안내사항이 있습니다.</p>
          <p className="ww-alt">&gt; [ {iso} ]</p>
          {lines.map((l, k) => <p key={k} className={k ? 'ww-all' : ''}>{l}</p>)}
        </div>
        <div className="ww-alf"><button type="button" autoFocus onClick={onOk}>확인</button></div>
      </div>
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.tf-up { flex: 0 0 34%; } .tf-h { font-weight: 700; padding: 6px 10px; color: var(--primary); display: flex; justify-content: space-between; } .tf-h span { color: var(--sub-text); font-weight: 400; }
.tf-f { padding: 6px 12px; overflow: auto; flex: 1 1 0; min-height: 0; border-top: 1px solid var(--border); }
.tf-st { display: flex; gap: 2px; margin-bottom: 8px; } .tf-st button { height: 28px; border: 1px solid var(--border); background: #f3f6fa; padding: 0 16px; border-radius: 3px 3px 0 0; font: inherit; font-weight: 700; cursor: pointer; } .tf-st button.on { background: #fff; color: var(--primary); border-bottom-color: #fff; }
.tf-g { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; } .tf-g > label { width: 96px; flex: none; font-weight: 700; }
.tf-i { display: inline-flex; align-items: center; gap: 4px; } .tf-i input, .tf-i textarea { border: 1px solid var(--border); border-radius: 3px; font: inherit; padding: 0 6px; height: 28px; box-sizing: border-box; background: #fff; }
.tf-i .tf-s { width: 64px; text-align: center; margin: 0 8px 0 4px; } .tf-i .tf-n { width: 130px; } .tf-i textarea { height: 54px; width: min(560px, 100%); padding: 4px 6px; resize: none; } .tf-i em { font-style: normal; color: var(--sub-text); }
.tf-i button { height: 28px; border: 1px solid #aeb8c6; background: #fff; border-radius: 3px; cursor: pointer; padding: 0 8px; }
.tf-rx { align-items: flex-start; } .tf-c { display: flex; flex-wrap: wrap; gap: 4px 14px; flex: 1; min-width: 0; }

.ww { position: relative; display: flex; flex-direction: column; height: 100%; min-height: 0; font-size: 12.5px; background: #fff; }
.ww-top { display: flex; align-items: center; gap: 8px; padding: 8px 12px; flex-wrap: wrap; }
.ww-top label, .ww-ft label, .ww-r label { font-weight: 700; }
.ww-v { display: inline-block; min-width: 90px; padding: 3px 8px; border: 1px solid var(--border); background: #f3f5f8; border-radius: 3px; }
.ww input[type=date], .ww input[type=time], .ww select, .ww-dg input[type=date], .ww-dg input[type=time] { height: 28px; padding: 0 6px; border: 1px solid var(--border); border-radius: 3px; font: inherit; background: #fff; box-sizing: border-box; }
.ww-sp { flex: 1; }
.ww button, .ww-dg button { height: 28px; padding: 0 14px; border: 1px solid #aeb8c6; background: #fff; border-radius: 3px; font: inherit; cursor: pointer; white-space: nowrap; }
.ww button:disabled { opacity: .45; cursor: default; }
.ww .ww-b { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
.ww .ww-n { width: 26px; padding: 0; }
.ww .ww-q, .ww-dg .ww-q { padding: 0 8px; font-weight: 700; }
.ww-sc { flex: 1 1 0; min-height: 0; overflow: auto; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.ww-t { width: 100%; border-collapse: collapse; }
.ww-t th, .ww-t td { border: 1px solid #d5dbe3; padding: 4px 8px; text-align: center; height: 24px; box-sizing: border-box; white-space: nowrap; }
.ww-t th { background: #f1f4f8; font-weight: 700; position: sticky; top: 0; z-index: 1; }
.ww-t tbody tr:nth-child(even) td { background: #fafbfc; }
.ww-t tbody tr.on td { background: #dfe8f7; }
.ww-t td.l { text-align: left; } .ww-t td.r { text-align: right; }
.ww-t td.ww-pk { background: #fff0f6 !important; } .ww-t td.ww-bl { background: #eaf6fb !important; }
.ww-t td.ww-in { padding: 0; } .ww-t td.ww-in input { width: 100%; height: 24px; border: 0; background: transparent; text-align: center; font: inherit; box-sizing: border-box; padding: 0 4px; }
.ww-t td.ww-in input:disabled { cursor: not-allowed; }
.ww-t td.ww-in input:focus { outline: 2px solid var(--primary); outline-offset: -2px; background: #fff; }
.ww-t td.ww-red { background: #f03a6a !important; color: #fff; font-weight: 700; }
.ww-t .ww-no { color: var(--sub-text); padding: 20px; }
.ww-ms td:nth-child(n+5) { min-width: 120px; }
.ww-ft { display: flex; align-items: center; gap: 8px; padding: 8px 12px; flex-wrap: wrap; }
.ww-ck { display: inline-flex; align-items: center; gap: 4px; font-weight: 400 !important; }
.ww-nt { color: var(--sub-text); }
.ww-pn { display: flex; flex: 1 1 0; min-height: 0; border-top: 1px solid var(--border); }
.ww-half { flex: 1; min-width: 0; overflow: auto; border-right: 1px solid var(--border); } .ww-half:last-child { border-right: 0; }
.ww-ov { position: absolute; inset: 0; z-index: 30; background: rgba(0,0,0,.25); display: flex; align-items: center; justify-content: center; }
.ww-ov.ww-top2 { position: fixed; z-index: 400; }
.ww-dg { width: min(560px, 94%); background: #fff; border: 1px solid #6f87ad; box-shadow: 0 8px 28px rgba(0,0,0,.3); display: flex; flex-direction: column; }
.ww-dg.ww-big { width: min(900px, 96%); height: min(520px, 90%); }
.ww-dh { background: #6f87ad; color: #fff; font-weight: 700; padding: 8px 12px; }
.ww-db { padding: 14px 16px 6px; display: flex; flex-direction: column; gap: 10px; }
.ww-r { display: flex; align-items: center; gap: 8px; } .ww-r > label:first-child { width: 64px; flex: none; }
.ww-r input.ww-w { flex: 1; height: 28px; border: 1px solid var(--border); border-radius: 3px; padding: 0 8px; font: inherit; box-sizing: border-box; min-width: 0; }
.ww-msg { color: #d3283f; }
.ww-df { display: flex; justify-content: flex-end; gap: 8px; padding: 10px 14px; border-top: 1px solid var(--border); margin-top: 8px; }
.ww-al { width: min(560px, 94%); } .ww-alb { padding: 22px 28px 14px; line-height: 1.55; } .ww-alb p { margin: 0 0 6px; } .ww-alt { margin-top: 14px !important; font-weight: 700; } .ww-all { padding-left: 8px; }
.ww-alf { display: flex; justify-content: center; padding: 8px 0 18px; }
`;
