import type { ChartData } from '../types';
import type { Cite } from './proc';

export type SrcRow = Omit<Cite, 'id'> & { id: string };
export type SrcGroup = { tab: string; rows: SrcRow[] };

const hash = (t: string) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return `c${(h >>> 0).toString(36)}`; };
const SUBJ = /["“”]|라고 (함|말함)|다고 (함|말함)|호소|말함/;
const mk = (src: string, text: string, g?: Cite['g']): SrcRow => ({ id: hash(src + text), src, text, g: g || (SUBJ.test(text) ? '주관적' : '객관적') });

// 간호과정 사정에서 가져올 수 있는 차트 기록. 학생이 직접 쓴 기록도 같이 나온다.
export function chartSources(d: ChartData): SrcGroup[] {
  const i = d.info;
  const notes: SrcRow[] = [...d.notes].sort((a, b) => (b.time || '').localeCompare(a.time || '')).flatMap(n =>
    (n.text || '').split('\n').map(x => x.trim()).filter(x => x && !/^[DAR]\)$/.test(x)).map(x => mk(`간호기록 ${n.time || ''}`.trim(), x)));
  const vitals: SrcRow[] = [...d.vitals].sort((a, b) => (b.time || '').localeCompare(a.time || '')).map(v =>
    mk(`활력징후 ${v.time}`, [v.bp && `혈압 ${v.bp} mmHg`, v.hr && `맥박 ${v.hr}회/분`, v.rr && `호흡 ${v.rr}회/분`, v.bt && `체온 ${v.bt}℃`, v.spo2 && `SpO2 ${v.spo2}%`].filter(Boolean).join(', '), '객관적'));
  const pain: SrcRow[] = ((d.forms?.pain as typeof d.vitals | undefined) || []).map(p =>
    mk(`통증사정 ${p.time}`, `통증 NRS ${p.nrs}점${p.site ? ` (${p.site})` : ''}${[p.quality, p.pattern].filter(Boolean).length ? `, ${[p.quality, p.pattern].filter(Boolean).join(', ')}` : ''}${p.worse ? `, 악화 요인: ${p.worse}` : ''}${p.better ? `, 완화 요인: ${p.better}` : ''}`, '객관적'));
  const orders: SrcRow[] = d.orders.filter(o => o.name && o.kind !== 'sec').map(o =>
    mk('처방', o.kind === 'memo' ? o.name : `${o.name}${o.dose ? ` ${o.dose}${o.unit || ''}` : ''}${o.route ? ` ${o.route}` : ''}${o.pri ? ` (${o.pri})` : ''}`, '객관적'));
  const mar: SrcRow[] = d.mar.map(m => mk(`투약 ${m.time || ''}`.trim(), `${m.name} ${m.dose} ${m.route} 투여${m.note ? ` (${m.note})` : ''}`, '객관적'));
  const labs: SrcRow[] = d.labs.filter(l => l.value).map(l => mk(`검사 ${l.time || ''}`.trim(), `${l.name} ${l.value}${l.unit ? ` ${l.unit}` : ''}`, '객관적'));
  const base: SrcRow[] = [
    i.cc && mk('기본정보', `주 호소: ${i.cc}`), i.hpi && mk('기본정보', `현병력: ${i.hpi}`, '객관적'), i.pmh && mk('기본정보', `과거력: ${i.pmh}`, '객관적'),
    i.height && i.weight && mk('기본정보', `키 ${i.height}cm, 체중 ${i.weight}kg`, '객관적'), i.allergy && mk('기본정보', `알레르기: ${i.allergy}`, '객관적'), i.social && mk('기본정보', `사회력: ${i.social}`, '객관적'),
  ].filter((x): x is SrcRow => !!x);
  return [
    { tab: '간호기록', rows: notes }, { tab: '활력징후', rows: vitals }, { tab: '통증사정', rows: pain },
    { tab: '처방과 투약', rows: [...orders, ...mar] }, { tab: '검사', rows: labs }, { tab: '기본정보', rows: base },
  ];
}
