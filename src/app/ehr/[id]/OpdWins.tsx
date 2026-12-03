'use client';

import { useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import type { ChartData, Row } from '../types';
import { vnow } from '../vclock';
import { useWardPts, bedOf, split } from './WardWins';

const p2 = (n: number) => String(n).padStart(2, '0');
const ymd = (t: Date) => `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const dowOf = (s: string) => (s ? DOW[new Date(`${s}T00:00:00`).getDay()] : '');
type R = { id: string; ward: string | null; bed: string | null; name: string | null; ageSex: string | null };
export type OpdKind = 'hist' | 'cert' | 'opdrsv' | 'opdcal' | 'unauthw' | 'cmnstat';
type Props = { kind: OpdKind; data: ChartData; setData: Dispatch<SetStateAction<ChartData>>; roster: R[]; ward: string; caseId: string; userName: string; onClose?: () => void };

export default function OpdWins(p: Props) {
  switch (p.kind) {
    case 'hist': return <Hist {...p} />;
    case 'cert': return <Cert {...p} />;
    case 'opdrsv': return <OpdRsv {...p} />;
    case 'opdcal': return <OpdCal {...p} />;
    case 'unauthw': return <UnauthW {...p} />;
    default: return <CmnStat {...p} />;
  }
}

const sa = (d: ChartData) => (d.info.ageSex || '').replace(/\s/g, '');

/* ---------- 수진/수술/수혈/전과전동이력 ---------- */
function Hist({ data, onClose }: Props) {
  const i = data.info;
  const today = ymd(vnow());
  const [tab, setTab] = useState<'수진' | '수술' | '수혈' | '전과전동' | '입원예정'>('수진');
  const [kind, setKind] = useState<'외래' | '입원' | '응급실'>('입원');
  const [sk, setSk] = useState<'전체' | '예정' | '수술력'>('전체');
  const [d1, setD1] = useState(() => { const t = vnow(); t.setFullYear(t.getFullYear() - 1); return ymd(t); });
  const [d2, setD2] = useState(today);
  const year = today.slice(0, 4);
  const adm = (i.admit || '').slice(0, 10);
  const visits = useMemo(() => {
    const cur = i.ward && i.ward !== '외래' && i.ward !== '응급실' && adm ? [{ kind: '입원', admit: adm, dc: '', dept: i.dept || '', bed: i.bed || '', att: i.attending || '', doc: i.doctor || '', res: '', dx: i.dx || '' }] : [];
    const old = (data.history || []).map(h => ({ kind: h.kind || '외래', admit: h.date || '', dc: h.kind === '입원' ? h.date || '' : '', dept: h.dept || '', bed: '', att: '', doc: '', res: '', dx: [h.code ? `[${h.code}]` : '', h.dx].filter(Boolean).join(' ') }));
    return [...cur, ...old].filter(v => v.kind === kind).sort((a, b) => b.admit.localeCompare(a.admit));
  }, [data.history, i, adm, kind]);
  const ops = (data.surgery || []).filter(s => sk === '전체' || (sk === '예정' ? (s.date || '') > today : (s.date || '') <= today));
  const tf = useMemo(() => {
    const m = new Map<string, Row>();
    (data.transfusion || []).forEach(r => { const k = r.bno || r.blood || ''; if (k && !m.has(k)) m.set(k, r); });
    return [...m.values()].filter(r => { const mm = (r.time || '').match(/(\d{2})-(\d{2})/); const dd = mm ? `${year}-${mm[1]}-${mm[2]}` : ''; return !dd || (dd >= d1 && dd <= d2); });
  }, [data.transfusion, d1, d2, year]);
  const mv = [...(data.moves || [])].sort((a, b) => (b.time || '').localeCompare(a.time || ''));
  return (
    <div className="ow">
      <div className="ow-top"><label>환자번호</label><span className="ow-v">{i.ptNo}</span><b>{i.name}</b><span style={{ flex: 1 }} /><button type="button" className="ow-b">조회(F2)</button></div>
      <div className="ow-inf">
        <div><span>[성별/나이]</span> {sa(data)}</div><div><span>[최종 퇴원일]</span> {(data.history || []).filter(h => h.kind === '입원').map(h => h.date).sort().slice(-1)[0] || ''}</div>
      </div>
      <div className="ow-tabs">{(['수진', '수술', '수혈', '전과전동', '입원예정'] as const).map(t => <button key={t} type="button" className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
      {tab === '수진' && <div className="ow-opt"><label>내원구분</label>{(['외래', '입원', '응급실'] as const).map(k => <label key={k} className="ow-rd"><input type="radio" name="hk" checked={kind === k} onChange={() => setKind(k)} />{k}</label>)}</div>}
      {tab === '수술' && <div className="ow-opt"><label>수술구분</label>{(['전체', '예정', '수술력'] as const).map(k => <label key={k} className="ow-rd"><input type="radio" name="sk" checked={sk === k} onChange={() => setSk(k)} />{k}</label>)}</div>}
      {tab === '수혈' && <div className="ow-opt"><label>조회일자</label><input type="date" value={d1} max={d2} onChange={e => e.target.value && setD1(e.target.value)} />~<input type="date" value={d2} max={today} onChange={e => e.target.value && setD2(e.target.value)} /></div>}
      <div className="ow-sc">
        {tab === '수진' && <table className="ow-t"><thead><tr><th>순번</th><th>입원일자</th><th>퇴원일자</th><th>진료과</th><th>병동</th><th>주치의</th><th>지정의</th><th>퇴원결과</th><th>임상진단명</th></tr></thead>
          <tbody>{visits.map((v, k) => <tr key={k}><td>{k + 1}</td><td>{v.admit}</td><td>{v.dc}</td><td>{v.dept}</td><td>{v.bed}</td><td>{v.att}</td><td>{v.doc}</td><td>{v.res}</td><td className="l">{v.dx}</td></tr>)}{visits.length === 0 && <tr><td colSpan={9} className="ow-no">No data to display</td></tr>}</tbody></table>}
        {tab === '수술' && <table className="ow-t"><thead><tr><th>순번</th><th>수술일</th><th>수술명</th><th>진료과</th><th>마취</th><th>비고</th></tr></thead>
          <tbody>{ops.map((s, k) => <tr key={k}><td>{k + 1}</td><td>{s.date}</td><td className="l">{s.name}</td><td>{s.dept}</td><td>{s.anes}</td><td className="l">{s.note}</td></tr>)}{ops.length === 0 && <tr><td colSpan={6} className="ow-no">No data to display</td></tr>}</tbody></table>}
        {tab === '수혈' && <table className="ow-t"><thead><tr><th>순번</th><th>진료일시</th><th>내원구분</th><th>처방명</th><th>진료과</th><th>병동</th><th>혈액번호</th><th>수혈기록</th></tr></thead>
          <tbody>{tf.map((r, k) => <tr key={k}><td>{k + 1}</td><td>{r.time}</td><td>입원</td><td className="l">{r.blood}</td><td>{i.dept}</td><td>{i.ward}</td><td>{r.bno}</td><td>●</td></tr>)}{tf.length === 0 && <tr><td colSpan={8} className="ow-no">No data to display</td></tr>}</tbody></table>}
        {tab === '전과전동' && <table className="ow-t"><thead><tr><th>일시</th><th>구분</th><th>이전</th><th>전입</th><th>사유</th></tr></thead>
          <tbody>{mv.map((m, k) => <tr key={k}><td>{m.time}</td><td>{m.type}</td><td>{m.from}</td><td>{m.to}</td><td className="l">{m.reason}</td></tr>)}{mv.length === 0 && <tr><td colSpan={5} className="ow-no">No data to display</td></tr>}</tbody></table>}
        {tab === '입원예정' && <table className="ow-t"><thead><tr><th>순번</th><th>입원예정일</th><th>입원일</th><th>병동</th><th>지정의</th><th>경로</th><th>특기사항</th></tr></thead>
          <tbody>{adm ? <tr><td>1</td><td>{adm}</td><td>{adm}</td><td>{i.bed ? `${i.ward} ${i.bed}` : i.ward}</td><td>{i.doctor}</td><td>{(data.moves || [])[0]?.from === '응급실' ? '응급' : '외래'}</td><td className="l" /></tr> : <tr><td colSpan={7} className="ow-no">No data to display</td></tr>}</tbody></table>}
      </div>
      <div className="ow-ft"><span style={{ flex: 1 }} /><button type="button" onClick={onClose}>종료(Esc)</button></div>
      <style>{CSS}</style>
    </div>
  );
}

/* ---------- 제증명서 작성/조회 ---------- */
const CERTS = ['공무원재해보상 장해진단서', '사립학교교직원연금 장해진단서(척추 및 신경계통)', '진단서', '소견서', '건강보험(희귀,중증난치,치매)산정특례 등록신청서', '건강보험(암) 산정특례 등록신청서', '의료급여(희귀,중증난치)산정특례 등록신청서', '의료급여(암) 산정특례 등록신청서', '당뇨병환자 소모성재료 처방전(건강보험)', '당뇨병환자 소모성재료 처방전(의료급여)', '당뇨병환자 등록신청서(건강보험)', '요양급여의뢰서', '진료의뢰서', '사망진단서 / 사체검안서', '장애진단서 - 신양식', '장애진단서 - 신양식(신경분과)', '진단서(영문)-직접서명용', '진단서(영문)', '후유장해진단서(재활의학영역 국한)', '후유장해진단서(신)', '의사소견서(노인장기요양소견서)_new', '장애등급별 의사소견서(지체장애(상/하지기능, 척추))', '장애등급별 의사소견서(뇌병변장애)', '의료급여연장신청서', '보장구,보조기기 처방전'];
function Cert({ data, setData, userName, onClose }: Props) {
  const i = data.info;
  const today = ymd(vnow());
  const [tab, setTab] = useState<'new' | 'log'>('new');
  const [q, setQ] = useState('');
  const [name, setName] = useState('진단서');
  const [dept, setDept] = useState('');
  const [cnt, setCnt] = useState('1');
  const [tel, setTel] = useState('');
  const [addr, setAddr] = useState(i.addr || '');
  const [kind, setKind] = useState<'추정' | '최종'>('추정');
  const [dx, setDx] = useState(i.dx || '');
  const [code, setCode] = useState('');
  const [sub, setSub] = useState('');
  const [onset, setOnset] = useState('');
  const [dxDate, setDxDate] = useState(today);
  const [tx, setTx] = useState('');
  const [msg, setMsg] = useState('');
  const logs = data.memos.filter(m => m.type === 'cert');
  const list = CERTS.filter(c => !q || c.includes(q));
  const sign = () => {
    if (!dept.trim()) { setMsg('진료과를 입력하세요'); return; }
    if (!tel.trim()) { setMsg('연락처를 입력하세요'); return; }
    if (!dx.trim()) { setMsg('주상병을 입력하세요'); return; }
    if (!tx.trim()) { setMsg('치료내용을 입력하세요'); return; }
    const no = `${today.slice(0, 4)}-${String(logs.length + 1).padStart(6, '0')}`;
    setData(d => ({ ...d, memos: [...d.memos, { type: 'cert', text: name, no, date: today, dept, cnt, dx, author: userName }] }));
    setMsg(`발급 기록을 남겼습니다. 발행번호 ${no}`);
    setTx('');
  };
  return (
    <div className="ow ow-cert">
      <div className="ow-top"><label>환자번호</label><span className="ow-v">{i.ptNo}</span><span className="ow-v">{i.name}</span><span className="ow-v" style={{ minWidth: 50 }}>{(i.ageSex || '').split('/')[1] || ''}</span><label>발행일</label><span className="ow-v">{today}</span><label>발행의</label><span className="ow-v">{userName}</span></div>
      <div className="ow-cg">
        <div className="ow-cl">
          <div className="ow-tabs"><button type="button" className={tab === 'new' ? 'on' : ''} onClick={() => setTab('new')}>제증명 신규작성</button><button type="button" className={tab === 'log' ? 'on' : ''} onClick={() => setTab('log')}>제증명 발급내역</button></div>
          {tab === 'new' ? (
            <>
              <input className="ow-s" value={q} onChange={e => setQ(e.target.value)} aria-label="제증명 검색" />
              <div className="ow-ls">{list.map(c => <button key={c} type="button" className={name === c ? 'on' : ''} onClick={() => setName(c)}>{c}</button>)}</div>
            </>
          ) : (
            <div className="ow-ls">{logs.length === 0 ? <div className="ow-no">No data to display</div> : logs.map((m, k) => <div key={k} className="ow-lg"><b>{m.text}</b><span>{m.no}, {m.date}, {m.author}</span></div>)}</div>
          )}
        </div>
        <div className="ow-cr">
          <div className="ow-tb"><button type="button" disabled>삭제 (F7)</button><button type="button" disabled>임시저장 (F9)</button><button type="button" className="ow-b" onClick={sign}>서명 (F8)</button><button type="button" onClick={() => window.print()}>서식출력</button><button type="button" onClick={onClose}>닫기</button>{msg && <span className="ow-nt">{msg}</span>}</div>
          <div className="ow-doc">
            <h2>{name}</h2>
            <div className="ow-f"><label>진료과</label><input value={dept} onChange={e => setDept(e.target.value)} /><label>신청매수</label><input className="ow-sm" value={cnt} onChange={e => setCnt(e.target.value.replace(/\D/g, ''))} /></div>
            <div className="ow-f"><label>등록번호</label><span className="ow-v">{i.ptNo}</span><label>환자성명</label><span className="ow-v">{i.name}</span></div>
            <div className="ow-f"><label>환자주소</label><input className="ow-w" value={addr} onChange={e => setAddr(e.target.value)} /></div>
            <div className="ow-f"><label>연락처</label><input value={tel} onChange={e => setTel(e.target.value)} placeholder="010-0000-0000" /></div>
            <div className="ow-f"><label>질병명</label><label className="ow-rd"><input type="radio" checked={kind === '추정'} onChange={() => setKind('추정')} />임상적 추정</label><label className="ow-rd"><input type="radio" checked={kind === '최종'} onChange={() => setKind('최종')} />최종진단</label></div>
            <div className="ow-f ow-top2"><label>주상병</label><textarea maxLength={750} value={dx} onChange={e => setDx(e.target.value)} /><label>주상병코드</label><textarea className="ow-cd" value={code} onChange={e => setCode(e.target.value)} /></div>
            <div className="ow-cn">글자수 {dx.length}/750</div>
            <div className="ow-f ow-top2"><label>부상병</label><textarea maxLength={750} value={sub} onChange={e => setSub(e.target.value)} /></div>
            <div className="ow-f"><label>발병년월일</label><input type="date" value={onset} max={today} onChange={e => setOnset(e.target.value)} /><label>진단년월일</label><input type="date" value={dxDate} max={today} onChange={e => setDxDate(e.target.value)} /></div>
            <div className="ow-f ow-top2"><label>치료내용 / 향후 치료에 대한 소견</label><textarea className="ow-tall" maxLength={5000} value={tx} onChange={e => setTx(e.target.value)} /></div>
          </div>
        </div>
      </div>
      <style>{CSS}</style>
    </div>
  );
}

/* ---------- 외래검사예약현황(환자별) ---------- */
function OpdRsv({ data, onClose }: Props) {
  const i = data.info;
  const rows = [...(data.appts || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return (
    <div className="ow">
      <div className="ow-top"><label>환자번호</label><span className="ow-v">{i.ptNo}</span><span className="ow-v">{i.name}</span><label>S/A</label><span className="ow-v">{sa(data)}</span><span style={{ flex: 1 }} /><button type="button" className="ow-b">조회 (F2)</button></div>
      <div className="ow-sec">예약현황</div>
      <div className="ow-sc">
        <table className="ow-t"><thead><tr><th>예약일자</th><th>예약시간</th><th>초재진</th><th>진료과</th><th>진료의</th><th>진료구분</th><th>진찰</th><th>수납</th><th>특기사항(예약)</th><th>취소일시</th><th>취소사유</th></tr></thead>
          <tbody>{rows.map((r, k) => { const cx = r.st === '취소'; const dn = (r.date || '') <= ymd(vnow()); return <tr key={k}><td>{r.date}</td><td>{r.time}</td><td>재진</td><td>{r.dept}</td><td>{r.doc}</td><td>진료과</td><td>{dn && !cx ? 'Y' : ''}</td><td>{dn && !cx ? 'Y' : ''}</td><td className="l">{r.purpose}</td><td>{cx ? r.date : ''}</td><td className="l">{cx ? r.note : ''}</td></tr>; })}{rows.length === 0 && <tr><td colSpan={11} className="ow-no">No data to display</td></tr>}</tbody></table>
      </div>
      <div className="ow-ft"><span style={{ flex: 1 }} /><button type="button" onClick={onClose}>종료 (Esc)</button></div>
      <style>{CSS}</style>
    </div>
  );
}

/* ---------- 외래예약(달력) ---------- */
function OpdCal({ data, setData, onClose }: Props) {
  const i = data.info;
  const now = vnow();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sel, setSel] = useState(ymd(now));
  const [time, setTime] = useState('10:00');
  const [dept, setDept] = useState(i.dept || '');
  const [doc, setDoc] = useState(i.doctor || '');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const first = new Date(ym.y, ym.m, 1);
  const days = Array.from({ length: 42 }, (_, k) => new Date(ym.y, ym.m, 1 - first.getDay() + k));
  const rows = (data.appts || []).filter(a => a.st !== '취소');
  const byDay = (d: string) => rows.filter(a => a.date === d);
  const shift = (n: number) => setYm(v => { const t = new Date(v.y, v.m + n, 1); return { y: t.getFullYear(), m: t.getMonth() }; });
  const save = () => {
    if (sel < ymd(now)) { setMsg('지난 날짜에는 예약할 수 없습니다'); return; }
    if (!dept.trim() || !doc.trim()) { setMsg('진료과와 진료의를 입력하세요'); return; }
    const row: Row = { date: sel, time, dept: dept.trim(), doc: doc.trim(), purpose: note.trim(), st: '예약' };
    setData(d => ({ ...d, appts: [...d.appts, row] }));
    setNote(''); setMsg('예약했습니다.');
  };
  const cancel = (a: Row) => setData(d => ({ ...d, appts: d.appts.map(x => (x === a ? { ...x, st: '취소' } : x)) }));
  return (
    <div className="ow">
      <div className="ow-top"><label>환자번호</label><span className="ow-v">{i.ptNo}</span><span className="ow-v">{i.name}</span><span className="ow-v" style={{ minWidth: 50 }}>{sa(data)}</span>{i.ward && i.ward !== '외래' && <span className="ow-v" style={{ minWidth: 40 }}>입원중</span>}
        <label>진료과</label><input value={dept} onChange={e => setDept(e.target.value)} style={{ width: 90 }} /><label>진료의</label><input value={doc} onChange={e => setDoc(e.target.value)} style={{ width: 90 }} /></div>
      <div className="ow-sec">[{i.name} ({i.ptNo}) 님의 진료예약]</div>
      <div className="ow-sc ow-h1">
        <table className="ow-t"><thead><tr><th>예약일시</th><th>진료과</th><th>진료의</th><th>특기사항</th><th>상태</th><th /></tr></thead>
          <tbody>{(data.appts || []).map((a, k) => <tr key={k}><td>{a.date} {a.time}</td><td>{a.dept}</td><td>{a.doc}</td><td className="l">{a.purpose}</td><td>{a.st}</td><td>{a.st !== '취소' && (a.date || '') >= ymd(now) ? <button type="button" onClick={() => cancel(a)}>예약취소</button> : ''}</td></tr>)}{(data.appts || []).length === 0 && <tr><td colSpan={6} className="ow-no">No data to display</td></tr>}</tbody></table>
      </div>
      <div className="ow-calw">
        <div className="ow-cal">
          <div className="ow-nav"><button type="button" onClick={() => shift(-12)}>&laquo;</button><button type="button" onClick={() => shift(-1)}>&lsaquo;</button><b>{ym.y} . {p2(ym.m + 1)}</b><button type="button" onClick={() => shift(1)}>&rsaquo;</button><button type="button" onClick={() => shift(12)}>&raquo;</button></div>
          <div className="ow-g">
            {DOW.map((d, k) => <div key={d} className={`ow-gh ${k === 0 ? 'r' : k === 6 ? 'b' : ''}`}>{d}</div>)}
            {days.map(d => { const s = ymd(d); const n = byDay(s).length; return (
              <button key={s} type="button" className={`ow-gd ${d.getMonth() !== ym.m ? 'o' : ''} ${s === sel ? 'on' : ''} ${d.getDay() === 0 ? 'r' : d.getDay() === 6 ? 'b' : ''}`} onClick={() => setSel(s)}>{d.getDate()}{n > 0 && <i>{n}건</i>}</button>
            ); })}
          </div>
        </div>
        <div className="ow-rp">
          <div className="ow-sec">예약일 {sel} ({dowOf(sel)})</div>
          <div className="ow-f"><label>시간</label><input type="time" value={time} onChange={e => setTime(e.target.value)} /></div>
          <div className="ow-f"><label>특기사항</label><input className="ow-w" value={note} onChange={e => setNote(e.target.value)} /></div>
          <div className="ow-sec">예약환자</div>
          <table className="ow-t"><thead><tr><th>No</th><th>환자명</th><th>환자번호</th><th>S/A</th><th>시간</th><th>특기사항</th></tr></thead>
            <tbody>{byDay(sel).map((a, k) => <tr key={k}><td>{k + 1}</td><td>{i.name}</td><td>{i.ptNo}</td><td>{sa(data)}</td><td>{a.time}</td><td className="l">{a.purpose}</td></tr>)}{byDay(sel).length === 0 && <tr><td colSpan={6} className="ow-no">No data to display</td></tr>}</tbody></table>
        </div>
      </div>
      <div className="ow-ft">{msg && <span className="ow-nt">{msg}</span>}<span style={{ flex: 1 }} /><button type="button" className="ow-b" onClick={save}>예약 (F9)</button><button type="button" onClick={onClose}>종료 (Esc)</button></div>
      <style>{CSS}</style>
    </div>
  );
}

/* ---------- 미인증 기록관리(작성자별) ---------- */
function UnauthW({ roster, ward, caseId, data, userName, onClose }: Props) {
  const pts = useWardPts(roster, ward, caseId, data);
  const today = ymd(vnow());
  const [d1, setD1] = useState(() => { const t = vnow(); t.setDate(t.getDate() - 30); return ymd(t); });
  const [d2, setD2] = useState(today);
  const [fl, setFl] = useState('전체');
  const rows = useMemo(() => (pts || []).flatMap(({ r, d }) => {
    const y = today.slice(0, 4);
    const vit = (d.vitals || []).filter(v => v.auth === '미인증').map(v => { const m = (v.at || v.time || '').match(/(?:(\d{4})-)?(\d{2})-(\d{2})/); const dd = m ? `${m[1] || y}-${m[2]}-${m[3]}` : today; return { r, d, date: dd, kind: '임상관찰(활력징후)' }; });
    const ord = (d.orders || []).filter(o => (o.ua || '').length > 0).map(() => ({ r, d, date: today, kind: '병동 처방액팅(모바일)' }));
    return [...vit, ...ord];
  }).filter(x => x.date >= d1 && x.date <= d2 && (fl === '전체' || x.kind.startsWith(fl))), [pts, d1, d2, fl, today]);
  return (
    <div className="ow">
      <div className="ow-top"><label>작성자</label><span className="ow-v">{userName}</span><label>작성기간</label><input type="date" value={d1} max={d2} onChange={e => e.target.value && setD1(e.target.value)} />~<input type="date" value={d2} max={today} onChange={e => e.target.value && setD2(e.target.value)} />
        <label>조회조건</label><select value={fl} onChange={e => setFl(e.target.value)}><option>전체</option><option>임상관찰</option><option>병동</option></select><span style={{ flex: 1 }} /><button type="button" className="ow-b">조회</button></div>
      <div className="ow-sc">
        <table className="ow-t"><thead><tr><th>순번</th><th>작성일자</th><th>기준일자</th><th>등록번호</th><th>성명</th><th>S/A</th><th>기록종류</th><th>구분</th></tr></thead>
          <tbody>{!pts && <tr><td colSpan={8} className="ow-no">불러오는 중</td></tr>}{rows.map((x, k) => <tr key={k}><td>{k + 1}</td><td>{x.date}</td><td>{x.date}(처방일)</td><td>{x.d.info.ptNo}</td><td>{x.r.name}</td><td>{(x.d.info.ageSex || '').split('/').reverse().join('/')}</td><td className="l">{x.kind}</td><td /></tr>)}{pts && rows.length === 0 && <tr><td colSpan={8} className="ow-no">No data to display</td></tr>}</tbody></table>
      </div>
      <div className="ow-ft"><span style={{ flex: 1 }} /><button type="button" onClick={onClose}>종료</button></div>
      <style>{CSS}</style>
    </div>
  );
}

/* ---------- 공통업무지원 의뢰현황 ---------- */
function CmnStat({ roster, ward, caseId, data, onClose }: Props) {
  const pts = useWardPts(roster, ward, caseId, data);
  const today = ymd(vnow());
  const [d1, setD1] = useState(today);
  const [d2, setD2] = useState(today);
  const stOf = (m: Row) => {
    const x = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(m.at || '');
    if (!x) return '의뢰';
    const e = (vnow().getTime() - new Date(+x[1], +x[2] - 1, +x[3], +x[4], +x[5]).getTime()) / 60000;
    return e < 2 ? '의뢰' : e < 5 ? '접수' : e < 10 ? '수행중' : '완료';
  };
  const rows = useMemo(() => (pts || []).flatMap(({ r, d }) => (d.memos || []).filter(m => m.type === 'cmnreq' && (m.date || '') >= d1 && (m.date || '') <= d2).map(m => ({ r, d, m }))).sort((a, b) => (a.m.date || '').localeCompare(b.m.date || '')), [pts, d1, d2]);
  return (
    <div className="ow">
      <div className="ow-tabs"><button type="button" className="on">공통업무지원 의뢰현황</button></div>
      <div className="ow-top"><label>시행일자</label><input type="date" value={d1} max={d2} onChange={e => e.target.value && setD1(e.target.value)} />~<input type="date" value={d2} min={d1} onChange={e => e.target.value && setD2(e.target.value)} /><label>병동</label><span className="ow-v" style={{ minWidth: 110 }}>{ward}</span><span style={{ flex: 1 }} /><button type="button" className="ow-b">조회 (F2)</button></div>
      <div className="ow-sc">
        <table className="ow-t"><thead><tr><th>순번</th><th>시행일자</th><th>요일</th><th>위치</th><th>진료과</th><th>환자명</th><th>환자번호</th><th>의뢰내용</th><th>진행상태</th><th>시행시간</th><th>의뢰시간</th><th>의뢰자</th><th>전달사항</th></tr></thead>
          <tbody>{!pts && <tr><td colSpan={13} className="ow-no">불러오는 중</td></tr>}{rows.map(({ r, d, m }, k) => { const [rm, bd] = split(bedOf({ r, d })); return <tr key={k}><td>{k + 1}</td><td>{m.date}</td><td>{dowOf(m.date || '')}</td><td>{rm}-{bd}</td><td>{d.info.dept}</td><td>{r.name}</td><td>{d.info.ptNo}</td><td className="l">{m.text}</td><td>{stOf(m)}</td><td>{m.when}</td><td>{m.at}</td><td>{m.author}</td><td className="l">{m.note}</td></tr>; })}{pts && rows.length === 0 && <tr><td colSpan={13} className="ow-no">No data to display</td></tr>}</tbody></table>
      </div>
      <div className="ow-ft"><span style={{ flex: 1 }} /><button type="button" onClick={() => window.print()}>출력</button><button type="button" onClick={onClose}>종료</button></div>
      <style>{CSS}</style>
    </div>
  );
}

const CSS = `
.ow { display: flex; flex-direction: column; height: 100%; min-height: 0; font-size: 12.5px; background: #fff; }
.ow-top { display: flex; align-items: center; gap: 8px; padding: 8px 12px; flex-wrap: wrap; } .ow-top > label { font-weight: 700; }
.ow-v { display: inline-block; min-width: 90px; padding: 3px 8px; border: 1px solid var(--border); background: #f3f5f8; border-radius: 3px; }
.ow input:not([type=radio]):not([type=checkbox]), .ow select, .ow textarea { border: 1px solid var(--border); border-radius: 3px; font: inherit; padding: 0 6px; height: 28px; box-sizing: border-box; background: #fff; }
.ow textarea { height: 60px; padding: 4px 6px; resize: none; }
.ow button { height: 28px; padding: 0 14px; border: 1px solid #aeb8c6; background: #fff; border-radius: 3px; font: inherit; cursor: pointer; white-space: nowrap; } .ow button:disabled { opacity: .45; cursor: default; }
.ow .ow-b { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
.ow-inf { display: flex; gap: 30px; padding: 2px 14px 8px; } .ow-inf span { color: var(--sub-text); }
.ow-tabs { display: flex; gap: 2px; padding: 0 10px; border-bottom: 1px solid var(--border); } .ow-tabs button { border: 1px solid var(--border); border-bottom: 0; background: #f3f6fa; border-radius: 3px 3px 0 0; font-weight: 700; } .ow-tabs button.on { background: #fff; color: var(--primary); }
.ow-opt { display: flex; align-items: center; gap: 12px; padding: 8px 14px; } .ow-opt > label:first-child { font-weight: 700; } .ow-rd { display: inline-flex; align-items: center; gap: 4px; font-weight: 400 !important; }
.ow-sc { flex: 1 1 0; min-height: 0; overflow: auto; border-top: 1px solid var(--border); } .ow-sc.ow-h1 { flex: 0 0 120px; }
.ow-t { width: 100%; border-collapse: collapse; } .ow-t th, .ow-t td { border: 1px solid #d5dbe3; padding: 4px 8px; text-align: center; height: 24px; box-sizing: border-box; white-space: nowrap; }
.ow-t th { background: #f1f4f8; font-weight: 700; position: sticky; top: 0; z-index: 1; } .ow-t td.l { text-align: left; } .ow-t tbody tr:nth-child(even) td { background: #fafbfc; } .ow-t button { height: 22px; padding: 0 8px; }
.ow-no { color: var(--sub-text); padding: 20px !important; }
.ow-ft { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-top: 1px solid var(--border); } .ow-nt { color: var(--sub-text); }
.ow-sec { font-weight: 700; color: var(--primary); padding: 8px 12px 4px; }
.ow-cg { display: flex; flex: 1 1 0; min-height: 0; border-top: 1px solid var(--border); } .ow-cl { width: 280px; flex: none; border-right: 1px solid var(--border); display: flex; flex-direction: column; min-height: 0; padding: 8px; gap: 6px; }
.ow-cl .ow-tabs { padding: 0; } .ow-s { width: 100%; } .ow-ls { flex: 1 1 0; overflow: auto; border: 1px solid var(--border); display: flex; flex-direction: column; }
.ow-ls button { border: 0 !important; border-bottom: 1px solid #eef2f6 !important; border-radius: 0 !important; text-align: left; height: auto !important; padding: 6px 8px !important; white-space: normal !important; background: #fff; } .ow-ls button.on { background: #dfe8f7 !important; }
.ow-lg { padding: 6px 8px; border-bottom: 1px solid #eef2f6; display: flex; flex-direction: column; } .ow-lg span { color: var(--sub-text); font-size: 11.5px; }
.ow-cr { flex: 1; min-width: 0; display: flex; flex-direction: column; } .ow-tb { display: flex; gap: 6px; align-items: center; padding: 6px 10px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
.ow-doc { flex: 1; overflow: auto; padding: 10px 18px; } .ow-doc h2 { text-align: center; margin: 4px 0 12px; letter-spacing: .4em; }
.ow-f { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; } .ow-f > label:first-child { width: 90px; font-weight: 700; flex: none; } .ow-f > label:not(:first-child):not(.ow-rd) { font-weight: 700; margin-left: 10px; }
.ow-f .ow-w { flex: 1; min-width: 200px; max-width: 520px; } .ow-f .ow-sm { width: 50px; text-align: center; } .ow-top2 { align-items: flex-start; } .ow-top2 textarea { flex: 1; min-width: 220px; max-width: 520px; } .ow-top2 textarea.ow-cd { flex: none; width: 140px; } .ow-top2 textarea.ow-tall { height: 150px; }
.ow-cn { color: var(--sub-text); margin: -4px 0 8px 98px; }
.ow-calw { display: flex; gap: 10px; flex: 1 1 0; min-height: 0; border-top: 1px solid var(--border); } .ow-cal { width: 420px; flex: none; padding: 8px; } .ow-rp { flex: 1; min-width: 0; overflow: auto; padding-right: 8px; }
.ow-nav { display: flex; justify-content: center; align-items: center; gap: 10px; padding: 4px 0 8px; } .ow-nav button { width: 30px; padding: 0; }
.ow-g { display: grid; grid-template-columns: repeat(7, 1fr); border-left: 1px solid #d5dbe3; border-top: 1px solid #d5dbe3; } .ow-gh { text-align: center; background: #f1f4f8; font-weight: 700; padding: 4px 0; border-right: 1px solid #d5dbe3; border-bottom: 1px solid #d5dbe3; }
.ow .ow-gd { height: 52px; border: 0; border-right: 1px solid #d5dbe3; border-bottom: 1px solid #d5dbe3; border-radius: 0; text-align: left; padding: 3px 5px; display: flex; flex-direction: column; justify-content: space-between; background: #fff; } .ow .ow-gd i { font-style: normal; font-size: 11px; color: var(--primary); text-align: right; }
.ow .ow-gd.o { color: #b4bcc8; } .ow-gd.on { background: #dfe8f7 !important; } .ow-gh.r, .ow-gd.r { color: #d3283f; } .ow-gh.b, .ow-gd.b { color: #1d4ed8; }
`;
