import type { Row, Sample } from './types';
import { residentName } from './names';
import { buildHistory } from './history';

// 새 기능(상병코드, 식이처방, 중증도, 서식지, 퇴원예고 등)에 맞춰 예시 환자 자료를 채운다.
// 이미 값이 있는 항목은 건드리지 않는다.

const ymd = (v?: string) => (v || '').slice(0, 10);

// 샘플 데이터 버전: 올리면 이전 버전으로 저장된 미제출 샘플 차트는 정리되고 새 데이터로 다시 열린다.
export const SAMPLE_VER = '32';


export function enrich(s: Sample): Sample {
  const d = s.data;
  const ext = s.ext || {};
  const info = d.info;
  const ward = info.ward || '';
  const inpatient = ward !== '외래' && ward !== '응급실';
  const orders: Row[] = d.orders || [];
  const labs: Row[] = d.labs || [];
  const out: Partial<typeof d> = {};
  const day = ymd(info.orderDate) || ymd(info.admit);
  const key = s.key;
  const hsh = [...(info.ptNo || info.name || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0);
  out.info = { ...info, blood: info.blood || ['A+', 'B+', 'O+', 'AB+', 'A-', 'O-'][hsh % 6], guardian: info.guardian || (key === 'child' ? '어머니 (가상)' : key === 'women' ? '배우자 (가상)' : '보호자 (가상)'), dataVer: SAMPLE_VER, ...(inpatient && info.dept && !info.attending ? { attending: residentName(info.dept) } : {}) };

  // 처방: 단독투여, 비급여 표시
  if (orders.length && !orders.some(r => r.opt)) {
    out.orders = orders.map(r => {
      if (r.kind === 'sec' || r.kind === 'memo' || !r.name) return r;
      if (/insulin|lantus|novorapid|fiasp|pine inj|KCl|potassium|heparin|morphine|fentanyl|vancomycin/i.test(r.name)) return { ...r, opt: '단독' };
      if (/Kabiven|SMOF|Winuf|Omegaven|비타민|vitamin/i.test(r.name)) return { ...r, opt: '비급여' };
      return r;
    });
  }
  // 협진: 의뢰일, 회신의, 실시일 칸 채움
  const cons: Row[] = (d.consult || []).map(r => ({ rdoc: r.st === '회신완료' ? residentName(r.rdept || '') : '', perf: r.st === '회신완료' ? r.date || day : '', ...r }));
  if (inpatient && !cons.length && ext.consult) ext.consult.forEach(([rdept, req, reply, st]) => cons.push({ date: day, dept: info.dept || '', doc: info.doctor || '', req, rdept, reply, st, rdoc: st === '회신완료' ? residentName(rdept) : '', perf: st === '회신완료' ? day : '' }));
  if (cons.length) out.consult = cons;
  // 식이처방이 비었으면 사례별 기본 식이
  if (!d.dietord?.length && !out.dietord && inpatient && ext.diet) out.dietord = [{ start: ymd(info.admit), end: '', type: ext.diet[0], st: '등록', by: info.doctor || '', note: ext.diet[1] }];
  // 노티, 서류요청, 간호의사소통(메모 행)
  const memos: Row[] = d.memos || [];
  const add: Row[] = [];
  if (inpatient && !memos.some(m => m.type === '노티')) (ext.noti || []).forEach(([hm, text, u]) => add.push({ type: '노티', text, doctor: info.doctor || '', rank: '주치의', dept: info.dept || '', urgent: u, status: '발송', time: `${day} ${hm}`, author: '박간호', shift: 'D' }));
  if (inpatient && ext.docreq && !memos.some(m => m.type === '서류요청')) add.push({ type: '서류요청', text: ext.docreq[0], copies: ext.docreq[1], how: ext.docreq[2], note: '', status: '요청', time: `${day} 09:20`, author: '박간호', shift: 'D' });
  if (inpatient && ext.comm && !memos.some(m => m.type === '간호의사소통')) add.push({ type: '간호의사소통', title: ext.commTitle || '', cat: /항암|chemo|regimen/i.test(ext.comm) ? '항암치료' : /수혈|T&S|혈액/.test(ext.comm) ? '수혈' : /협진|history|과거|반복 입원/i.test(ext.comm) ? '진료' : /CRRT|ECMO|HD\b|투석/.test(ext.comm) ? '특수치료' : /검사|CT|MRI|검체/.test(ext.comm) ? '검사' : /항생제|인슐린|투약|지참약|복용/.test(ext.comm) ? '투약' : '주요정보', text: ext.comm, time: `${day} 08:00`, author: '박간호', shift: 'D' });
  // 처방 변경 확인 기준(간호가 마지막으로 확인한 처방 내용)
  if (!memos.some(m => m.type === 'ordack')) {
    orders.forEach(o => { if (o.name && o.kind !== 'sec' && o.kind !== 'memo') add.push({ type: 'ordack', name: o.name, sig: [o.dose, o.unit, o.cnt, o.route, o.pri].map(x => x || '').join('|'), text: `${o.dose || ''}${o.unit || ''} ${o.route || ''} ${o.cnt || ''} ${o.pri || ''}`.replace(/\s+/g, ' ').trim() || '-', author: '', time: '' }); });
  }
  // 방종이력
  if (!memos.some(m => m.type === 'vacc')) {
    const mo = (n: number) => { const t = new Date(`${day}T00:00:00`); t.setMonth(t.getMonth() - n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
    const V: [number, string, string, string][] = key === 'child'
      ? [[6, 'B형간염 (HepB)', '2차', '대퇴부'], [6, 'DTaP', '2차', '대퇴부'], [6, 'IPV (폴리오)', '2차', '대퇴부'], [6, 'Hib', '2차', '대퇴부'], [6, 'PCV (폐렴구균)', '2차', '대퇴부'], [8, 'BCG', '1차', 'Rt. 상완']]
      : [[2, '인플루엔자 (독감)', '2026-27', 'Lt. 상완'], [96, 'Td (파상풍, 디프테리아)', '추가', 'Lt. 상완'], [20, 'COVID-19', '추가', 'Lt. 상완']];
    V.forEach(([m, name, dose, site]) => add.push({ type: 'vacc', name, date: mo(m), dose, site, note: '' }));
  }
  // 처방 비교용 이력: 용량이 바뀐 약 1건, 전일에 중지된 처방 1건
  if (inpatient && orders.length && !memos.some(m => m.type === 'ordhist')) {
    const prevDay = (() => { const t = new Date(`${day}T00:00:00`); t.setDate(t.getDate() - 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; })();
    const admitD = ymd(info.admit) || prevDay;
    const idx = orders.findIndex(o => o.kind !== 'sec' && o.kind !== 'memo' && o.name && o.route && /^\d+(\.\d+)?$/.test(o.dose || '') && o.pri !== 'D/C' && o.st !== '추가' && (!o.sd || o.sd === prevDay) && !orders.some(x => x.pri === 'D/C' && x.name && (x.name.split(/[\s(]/)[0] || '').toLowerCase() === (o.name || '').split(/[\s(]/)[0].toLowerCase()) && /furosemide|risperidone|carvedilol|spironolactone|oseltamivir|acetylcysteine|pantoprazole|enalapril/i.test(o.name));
    if (idx >= 0) {
      const o = orders[idx];
      const hv = Number(o.dose) * 0.5; const half = String(hv >= 10 ? Math.round(hv) : Math.max(0.5, Math.round(hv * 2) / 2));
      add.push({ type: 'ordhist', name: o.name || '', dose: half, unit: o.unit || '', cnt: o.cnt || '', route: o.route || '', sd: admitD, ed: prevDay });
      out.orders = orders.map((r, j) => (j === idx ? { ...r, sd: prevDay } : r));
    }
    if (orders.some(o => /^IV$/i.test(o.route || '') && o.pri !== 'D/C')) add.push({ type: 'ordhist', name: 'Normal saline 1000mL (수액)', dose: '1000', unit: 'mL', cnt: '1', route: 'IV', sd: admitD, ed: prevDay });
  }
  // 검사 시계열용 과거 수치 (같은 검사의 이전 3일)
  if (inpatient && !memos.some(m => m.type === 'labhist') && labs.length) {
    const base = new Date(`${day}T00:00:00`);
    const num = labs.filter(r => r.value && !Number.isNaN(parseFloat(r.value)));
    const seen = new Set<string>();
    num.forEach(r => {
      const nm = r.name || '';
      if (seen.has(nm)) return; seen.add(nm);
      const v = parseFloat(r.value || '0');
      [-1, -2, -3].forEach((n, k) => {
        const t = new Date(base); t.setDate(t.getDate() + n);
        const mdS = `${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
        const f = 1 + ((((nm.length + k * 3) % 5) - 2) * 0.06) * (k + 1);
        const val = v * f;
        add.push({ type: 'labhist', name: nm, value: Math.abs(v) >= 100 ? String(Math.round(val)) : val.toFixed(1), unit: r.unit || '', time: `${mdS} 05:30` });
      });
    });
  }
  if (add.length) out.memos = [...memos, ...add];

  if (!d.dxcode?.length && ext.dx) {
    out.dxcode = ext.dx.map(([kind, code, name]) => ({ kind, code, name, date: ymd(info.admit), doc: info.doctor || '' }));
  }
  if (!d.acu?.length && d.risk?.length) {
    out.acu = d.risk.filter(r => /위험/.test(r.level || '')).map(r => ({
      date: ymd(info.admit), level: /고위험/.test(r.level || '') ? '3군' : '2군', risk: (r.kind || '').split('(')[0], by: r.author || '', note: r.plan || '',
    }));
  }
  if (!d.dietord?.length) {
    const rows: Row[] = [];
    let on = false;
    orders.forEach(r => {
      if (r.kind === 'sec') { on = /식/.test(r.name || ''); return; }
      if (on && r.kind !== 'memo' && (r.name || '').trim()) rows.push({ start: ymd(info.admit), end: r.pri === 'D/C' ? ymd(info.orderDate) : '', type: r.name || '', st: r.pri === 'D/C' ? '중지' : '등록', by: info.doctor || '', note: '' });
    });
    if (rows.length) out.dietord = rows;
  }
  if (inpatient && !d.docs?.length) {
    const docs: Row[] = [
      { name: '입원생활안내문', date: ymd(info.admit), st: '설명 완료', by: '박간호', note: '' },
      { name: '개인정보 동의서', date: ymd(info.admit), st: '스캔 등록', by: '박간호', note: '' },
    ];
    if (d.risk?.some(r => /낙상/.test(r.kind || '') && /위험/.test(r.level || ''))) docs.push({ name: '낙상예방 안내문', date: ymd(info.admit), st: '설명 완료', by: '박간호', note: '보호자 서명 받음' });
    out.docs = docs;
  }
  if (info.disDate && !d.dcnote?.length) {
    out.dcnote = [{ date: info.disDate, doc: info.doctor || '', plan: '퇴원', diet: '미확인', note: '' }];
  }
  if (info.disDate && !d.dcmed?.length) {
    const meds = orders.filter(r => r.kind !== 'sec' && r.kind !== 'memo' && r.pri !== 'D/C' && r.pri !== 'PRN' && r.pri !== 'STAT' && r.route === 'PO' && r.dose);
    if (meds.length) out.dcmed = meds.map(r => ({ name: r.name || '', dose: `${r.dose}${r.unit || ''}`, cnt: r.cnt || '', days: '14', st: '미확인', note: '' }));
  }
  if (inpatient && !d.sched?.length) {
    let lab = false;
    const rows: Row[] = [];
    orders.forEach(r => {
      if (r.kind === 'sec') { lab = /검\s*사/.test(r.name || ''); return; }
      if (lab && r.kind !== 'memo' && (r.name || '').trim() && (r.st === '접수' || !r.st)) rows.push({ time: '', kind: '검사', name: r.name || '', prep: '', st: '예정' });
    });
    if (rows.length) out.sched = rows;
  }
  // 입원일~가상 오늘 전날까지의 일별 처방, 투약, 활력, I&O, 기록
  if (inpatient) {
    const h = buildHistory({ key, info: out.info || info, orders: out.orders || orders, memos: out.memos || memos, vitals: d.vitals || [], io: d.io || [], notes: d.notes || [], progress: d.progress || [], mar: d.mar || [], surgery: d.surgery || [] });
    Object.assign(out, { orders: h.orders, memos: h.memos, vitals: h.vitals, io: h.io, notes: h.notes, progress: h.progress, mar: h.mar, info: h.info });
  }
  // 식사 처방: 끼니별 한 줄 (조식/중식/석식) 형식으로 펼친다
  if (inpatient) {
    const base = out.orders || orders;
    if (!base.some(r => /^\d{4}-\d{2}-\d{2} (조식|중식|석식)/.test(r.name || ''))) {
      const admitD = ymd(info.admit) || day;
      const surgD = ymd(d.surgery?.[0]?.date);
      const hasDC = base.some(r => r.pri === 'D/C' && /^(NPO|금식)/i.test(r.name || ''));
      const startOf = (r: Row) => ymd(r.sd) || (hasDC && r.pri !== 'D/C' ? surgD || ymd((out.info || info).orderDate) || admitD : admitD);
      let inDiet = false;
      const ex: Row[] = [];
      base.forEach(r => {
        if (r.kind === 'sec') { inDiet = /식사/.test(r.name || ''); ex.push(r); return; }
        if (!inDiet || r.kind === 'memo' || !r.name) { ex.push(r); return; }
        const diet = /^NPO$/i.test(r.name.trim()) ? '금식' : r.name;
        ['조식', '중식', '석식'].forEach(m => ex.push({ ...r, name: `${startOf(r)} ${m} [환자식] ${diet}   (종료일 : 2999-12-31)` }));
      });
      out.orders = ex;
    }
  }
  return Object.keys(out).length ? { ...s, data: { ...d, ...out } } : s;
}
