import type { ChartData, Row } from './types';
import { freqCode } from './usage';
import { medQr, patientQr } from './pda';
import { qrSvg } from './qr';
import { timesFor, slotsOf } from './ordday';
import { narcOf } from './narc';

const esc = (t: string) => (t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function show(title: string, body: string, css = '', auto = false) {
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title><style>
@page { size: A4; margin: 10mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif; color: #000; font-size: 12px; }
${css}
@media print { .pbar { display: none; } }
.pbar { position: sticky; top: 0; background: #f3f6fa; border-bottom: 1px solid #ccd; padding: 8px 12px; display: flex; gap: 8px; align-items: center; }
.pbar button { font: inherit; padding: 6px 16px; border: 1px solid #1d4e89; background: #1d4e89; color: #fff; border-radius: 4px; cursor: pointer; }
</style></head><body>${auto ? '' : '<div class="pbar"><button onclick="window.print()">인쇄</button></div>'}${body}</body></html>`;
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.open();
  w.document.write(html);
  w.document.close();
  if (auto) setTimeout(() => w.print(), 400);
}

// 네임지(명패): 병상 앞에 붙이는 카드. 가상 환자 정보만 쓴다.
export function printNameTag(i: Record<string, string | null | undefined>, id?: string) {
  const row = (k: string, v?: string | null) => (v ? `<tr><th>${k}</th><td>${esc(v)}</td></tr>` : '');
  show('네임지', `<div class="tag">
<div class="bed">${esc(`${i.ward || ''} ${i.bed || ''}`.trim())}</div>
<div class="nm">${esc(i.name || '')}</div>
${id ? `<div class="qr">${qrSvg(patientQr(id), 96)}<span>환자 팔찌 QR</span></div>` : ''}
<table>${row('환자번호', i.ptNo)}${row('나이/성별', i.ageSex)}${row('진료과', i.dept)}${row('주치의', i.doctor)}${row('진단명', i.dx)}${row('입원일', i.admit)}${i.allergy && !/^(없음|무|none|-)$/i.test(i.allergy.trim()) ? `<tr class="al"><th>알러지</th><td>${esc(i.allergy)}</td></tr>` : ''}</table>
</div>`, `.qr{float:right;text-align:center;font-size:9px;margin-left:6px}.qr span{display:block}.tag{width:90mm;margin:10mm auto;border:2px solid #000;padding:8mm}.bed{font-size:14px;font-weight:700}.nm{font-size:30px;font-weight:800;margin:4px 0 8px}table{width:100%;border-collapse:collapse}th{width:24mm;text-align:left;padding:3px 0;font-weight:600}td{padding:3px 0}.al th,.al td{color:#c00;font-weight:700}`);
}

export type TicketKind = '투약' | '주사' | '수액';
const FLUID = /(n\/s|d5|d10|saline|식염|포도당|hartmann|하트만|수액|plasma|링거|ringer|[0-9]\s?ml\s*\/\s*h)/i;
const kindOf = (r: Row): TicketKind => {
  const route = (r.route || '').toUpperCase();
  if (route === 'PO' || route === 'SL' || route === 'PR') return '투약';
  return FLUID.test(r.name || '') ? '수액' : '주사';
};

const ROUTE_KO: Record<string, string> = { PO: '경구', SL: '설하', IV: '정주', IM: '근주', SC: '피하', ID: '피내', PR: '직장', TOP: '외용', INH: '흡입' };
const ap = (t: string) => { const h = Number(t.slice(0, 2)); return `${String(h % 12 === 0 ? 12 : h % 12).padStart(2, '0')}${h < 12 ? 'AM' : 'PM'}`; };
const isHome = (r: Row) => /지참|home/i.test(`${r.pri || ''} ${r.name || ''} ${r.memo || ''}`);

// 투약라벨: 투약 시각마다 한 장. 왼쪽에 환자, 약 정보, 오른쪽에 큰 QR, 아래에 경로, 횟수와 시각
export function printTickets(d: ChartData, kind: TicketKind | '전체', id?: string) {
  const i = d.info;
  const meds = d.orders.filter(r => r.kind !== 'sec' && r.kind !== 'memo' && r.pri !== 'D/C' && r.st !== '취소' && (r.dose || r.route) && (kind === '전체' || kindOf(r) === kind));
  const room = `${i.ward ? i.ward.replace(/병동$/, '') : ''}${i.bed ? `-${i.bed.replace(/^.*?-/, '')}` : ''}`.replace(/^-/, '');
  const md = (() => { const t = (d.info.vbase || '').slice(5, 10).replace('-', '/'); return t || ''; })();
  const labels: string[] = [];
  const dt = (d.info.vbase || '').slice(0, 10);
  const KO = ['투약', '주사', '수액'];
  const RO = ['PO', 'SL', 'IV', 'IM', 'SC', 'ID', 'IVF', 'CIV', 'INH', 'TOP', 'PR', 'NG', 'L-tube'];
  const ro = (r: Row) => { const k = RO.indexOf((r.route || '').toUpperCase()); return k < 0 ? RO.length : k; };
  meds.sort((x, y) => KO.indexOf(kindOf(x)) - KO.indexOf(kindOf(y)) || ro(x) - ro(y));
  // 시간대 순으로 나누고, 같은 시각 안에서는 종류, 경로별로 묶는다. PRN은 맨 뒤에 따로.
  const ents = meds.flatMap(r => {
    const times = r.pri === 'PRN' ? [''] : timesFor(r, 'med').length ? timesFor(r, 'med') : [''];
    return times.map(t => ({ r, t, prn: r.pri === 'PRN' }));
  });
  const slot = (e: { t: string; prn: boolean }) => (e.prn ? 2 : e.t ? 0 : 1);
  ents.sort((x, y) => slot(x) - slot(y) || x.t.localeCompare(y.t) || KO.indexOf(kindOf(x.r)) - KO.indexOf(kindOf(y.r)) || ro(x.r) - ro(y.r));
  let lastG = '';
  ents.forEach(({ r, t, prn }) => {
    const rl = ROUTE_KO[(r.route || '').toUpperCase()] || (r.route || '기타').toUpperCase();
    const g = `${prn ? 'PRN' : t ? ap(t) : '시간 미지정'}, ${isHome(r) ? '지참약' : kindOf(r)}, ${rl}`;
    if (g !== lastG) { labels.push(`<h3 class="rg">${esc(g)}</h3>`); lastG = g; }
    const idx = d.orders.indexOf(r);
    const times = [t];
    const n = (r.cnt || '').replace(/[^0-9]/g, '') || String(timesFor(r, 'med').length || 1);
    const rt = (r.route || '').toUpperCase();
    times.forEach(t => labels.push(`<div class="tk">
<div class="l1"><b>${esc(room || `${i.ward || ''} ${i.bed || ''}`.trim())}</b><span>${esc(i.name || '')} ${esc(i.ptNo || '')}</span><em>${esc(md)}</em></div>
<div class="body"><div class="tx">
<div class="kd">${esc(isHome(r) ? '지참약' : kindOf(r))}${r.pri === 'PRN' ? ', PRN' : ''}</div>
<div class="nm">${esc(r.name || '')}</div>
<div class="ds">${esc([r.dose && `${r.dose}${r.unit || ''}`, freqCode(r)].filter(Boolean).join(', '))}</div>
${i.allergy && !/^(없음|무|none|-)$/i.test(i.allergy.trim()) ? `<div class="al">알러지 ${esc(i.allergy)}</div>` : ''}
</div>${id ? `<div class="qr">${qrSvg(medQr(i.ptNo || id, idx, r.name || '', dt ? `${dt}@${t || 'PRN'}` : ''), 150)}</div>` : ''}</div>
<div class="l3"><b>${esc(`${ROUTE_KO[rt] || rt} ${n}P`.trim())}</b><b>${t ? ap(t) : 'PRN'}</b></div>
</div>`));
  });
  show(`${kind} 라벨`, `<h2>${kind} 라벨 (${labels.filter(x => !x.startsWith('<h3')).length})</h2><div class="g">${labels.join('') || '<p>출력할 처방이 없어요.</p>'}</div>`,
    `h2{font-size:14px;margin:8px 12px}.g{display:grid;grid-template-columns:repeat(auto-fill,90mm);gap:5mm;padding:0 12px 12px}
.tk{width:90mm;height:52mm;border:1.5px solid #000;padding:2.5mm 3mm;break-inside:avoid;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
.l1{display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-size:13px}.l1 b{font-size:15px}.l1 em{font-style:normal}
.body{display:flex;gap:3mm;align-items:center;flex:1;min-height:0}.tx{flex:1;min-width:0}.kd{font-size:11px;font-weight:700}.nm{font-size:15px;font-weight:800;line-height:1.25;overflow-wrap:anywhere}.ds{font-size:11px;margin-top:2px}.al{font-size:10.5px;font-weight:700;margin-top:2px}
.rg{grid-column:1/-1;font-size:13px;margin:6px 0 0;padding:2px 6px;background:#eee;break-after:avoid}.qr{flex:none;line-height:0}.qr svg{width:26mm;height:26mm}
.l3{display:flex;justify-content:space-between;font-size:16px;border-top:1px solid #000;padding-top:1mm}`);
}

const SCH_HOURS = ['00', '06', '07', '08', '12', '13', '14', '17', '18', '21', '22'];
const HIGHRX = /insulin|인슐린|heparin|헤파린|kcl|potassium|칼륨|morphine|fentanyl|midazolam|digoxin|warfarin|propofol|항암|clexane|lantus|novorapid|f-rbc/i;

// 투약스케줄: 가로 A4. 환자, 처방별 한 줄, 시간대별 칸에 예정(○)/수행(●) 표시
export function printSchedule(list: { d: ChartData; id: string }[], date: string) {
  const col = (t: string) => { const h = Number(t.slice(0, 2)); return SCH_HOURS.reduce((b, c) => (Math.abs(Number(c) - h) < Math.abs(Number(b) - h) ? c : b), SCH_HOURS[0]); };
  const rows: string[] = [];
  list.forEach(({ d }) => {
    const i = d.info;
    d.orders.filter(r => r.kind !== 'sec' && r.kind !== 'memo' && r.pri !== 'D/C' && r.st !== '취소' && (r.dose || r.route)).forEach(r => {
      const ts = r.pri === 'PRN' ? [] : timesFor(r, 'med');
      const done = slotsOf(r).length;
      const cells: Record<string, string> = {};
      ts.forEach((t, k) => { const c = col(t); cells[c] = (cells[c] || '') + (k < done ? '●' : '○'); });
      const warn = [narcOf(r.name) || '', HIGHRX.test(r.name || '') ? '고위험' : ''].filter(Boolean).join(' ');
      rows.push(`<tr><td>${esc(`${i.ward || ''} ${i.bed || ''}`.trim())}</td><td>${esc([i.ptNo, i.ageSex].filter(Boolean).join(' '))}</td><td><b>${esc(i.name || '')}</b></td><td>${kindOf(r)}</td><td>${esc(r.pri === 'PRN' ? 'PRN' : isHome(r) ? '지참약' : '정규')}</td><td class="nm">${esc(r.name || '')}</td><td class="w">${esc(warn)}</td><td>${esc(r.dose || '')}</td><td>${esc(r.unit || '')}</td><td>${esc(freqCode(r))}</td><td>${esc(r.route || '')}</td>${SCH_HOURS.map(h => `<td class="h">${cells[h] || ''}</td>`).join('')}</tr>`);
    });
  });
  show('투약스케줄', `<div class="top"><b>처방일자: ${esc(date)}</b><span>투약스케줄</span><em>○ 예정 ● 수행</em></div>
<table><thead><tr><th>병실</th><th>환자정보</th><th>환자명</th><th>종류</th><th>투약구분</th><th>처방명</th><th>주의표시</th><th>용량</th><th>단위</th><th>용법</th><th>구분</th>${SCH_HOURS.map(h => `<th class="h">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('') || '<tr><td colspan="22">출력할 처방이 없어요.</td></tr>'}</tbody></table>`,
    `@page{size:A4 landscape;margin:8mm}.top{display:flex;justify-content:space-between;align-items:baseline;margin:6px 0}.top span{font-size:18px;font-weight:800}.top em{font-style:normal;font-size:11px}
table{width:100%;border-collapse:collapse;font-size:10.5px}th,td{border:1px solid #000;padding:2px 4px;text-align:center;vertical-align:middle}th{background:#e6e6e6}td.nm{text-align:left;min-width:48mm}td.w{color:#b91c1c;font-weight:700}th.h,td.h{width:8mm;padding:2px 0}tr{break-inside:avoid}`);
}
