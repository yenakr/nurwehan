import type { ChartData } from './types';

// 인수인계지에 나오는 항목 전체를 간호메모 글로 만든다 (간호메모를 고치면 인수인계지 출력에 그대로 반영)
export const HANDOVER_MARK = '[진료]';

export function composeHandover(d: ChartData, etc: string): string {
  const i = d.info;
  const v = [...d.vitals].sort((a, b) => (b.time || '').localeCompare(a.time || ''))[0];
  const h = d.handover[0];
  const req = d.memos.filter(x => x.type === '진료메모').slice(-2).map(x => x.text).filter(Boolean).join(' / ');
  const al = i.allergy && !/^(없음|무|none|-)$/i.test(i.allergy.trim());
  const diet = d.dietord[d.dietord.length - 1];
  const drains = [...d.lines.filter(x => x.st !== '제거').map(x => `${x.kind || ''} ${x.site || ''}`), ...d.wounds.map(x => `${x.kind || ''} ${x.site || ''}`)].map(x => x.trim()).filter(Boolean);
  const cons = d.consult.filter(x => x.st !== '회신완료').map(x => `${x.dept || ''} ${x.req || ''}`.trim());
  const meds = d.orders.filter(o => o.pri === 'PRN' || /insulin|lantus|novorapid|fiasp|pine inj|heparin|morphine|KCl/i.test(o.name || '')).map(o => o.name).filter(Boolean);
  const labs = d.labs.filter(x => !x.value).map(x => x.name);
  const row = (lb: string, s: string) => `[${lb}] ${s || '-'}`;
  const lines = [
    row('진료', req),
    row('식이', diet ? diet.type || '' : ''),
    row('환자정보', [al && `알러지 ${i.allergy}`, i.iso && i.iso !== '해당 없음' && i.iso !== '없음' && i.iso, i.npo === '1' && '금식'].filter(Boolean).join(', ')),
    row('배액관/상처관리', drains.join(', ')),
    row('협진', cons.join(', ')),
    row('투약', meds.join(', ')),
    row('검사', labs.join(', ')),
  ];
  if (v) lines.push(['V/S', v.time, v.bp && `BP ${v.bp}`, v.hr && `HR ${v.hr}`, v.rr && `RR ${v.rr}`, v.bt && `BT ${v.bt}`, v.spo2 && `SpO₂ ${v.spo2}`].filter(Boolean).join(' '));
  if (h) lines.push('SBAR ' + [h.s && `S ${h.s}`, h.b && `B ${h.b}`, h.a && `A ${h.a}`, h.r && `R ${h.r}`].filter(Boolean).join(' / '));
  lines.push(`[기타]${etc.trim() ? ' ' + etc.trim() : ''}`);
  return lines.join('\n');
}
