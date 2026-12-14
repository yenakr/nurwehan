import { emptyChart, migrate, type ChartData, type Row } from '../types';
import { od, sec, vit, painForm } from '../cases/h';
import { newProc } from './proc';

// 간호과정 연습 사례 (가상 환자)
export type Item = { id: string; g: '주관적' | '객관적'; text: string; rel: boolean }; // rel: 통증 진단과 직접 관련
export type Seg = { id: string; at: string; kind: 'do' | 're'; title: string; lines: string[]; rows?: Row[]; kindOfRow?: 'mar' | 'vit' };
export type PCase = {
  key: string; title: string; sub: string; post?: boolean;
  name: string; age: string; sex: string; ward: string; bed: string; dx: string; start: string; // 'HH:mm'
  brief: string;
  items: Item[];
  segs: Seg[];
  build?: (d: ChartData) => void; // 사례별 차트 기록(환자 정보, 처방, 기록)
};

const DAY = '2026-11-20';
export const dayOf = (hm: string) => `${DAY} ${hm}`;

export const PCASES: PCase[] = [
  {
    key: 'postop-pain', title: '수술 후 통증', sub: '복강경 담낭절제술 1일째',
    name: '서영희', age: '56', sex: 'F', ward: '82병동', bed: '815-2', dx: 'Gallbladder stone with cholecystitis, s/p laparoscopic cholecystectomy (POD 1)', start: '09:00',
    brief: '복강경 담낭절제술 후 1일째, 오전 9시 첫 사정.',
    items: [
      { id: 's1', g: '주관적', text: '"수술한 배가 많이 아파요. 움직이거나 기침하면 더 아파요."', rel: true },
      { id: 's2', g: '주관적', text: '"아파서 숨을 깊게 쉬기가 겁나요."', rel: true },
      { id: 's3', g: '주관적', text: '"밤에 아파서 두 번 깼어요."', rel: true },
      { id: 's4', g: '주관적', text: '"어제 저녁에는 물만 마셨어요."', rel: false },
      { id: 's5', g: '주관적', text: '"집에서는 남편과 둘이 살아요."', rel: false },
      { id: 'o1', g: '객관적', text: '통증 NRS 7점 (복부 수술 부위, 움직일 때)', rel: true },
      { id: 'o2', g: '객관적', text: '혈압 138/86 mmHg, 맥박 96회/분, 호흡 22회/분, 체온 37.3℃, SpO2 96%', rel: true },
      { id: 'o3', g: '객관적', text: '얼굴을 찡그리고 복부를 손으로 감싸 쥠. 얕고 빠르게 호흡함', rel: true },
      { id: 'o4', g: '객관적', text: '복강경 포트 4곳 거즈 건조, 삼출물 없음', rel: false },
      { id: 'o5', g: '객관적', text: '현재 처방: 아세트아미노펜 1g IV 8시간마다, 케토롤락 30mg IV 필요시(통증 NRS 5 이상, 6시간 간격)', rel: true },
      { id: 'o6', g: '객관적', text: 'WBC 9.8, Hb 12.4 (오늘 아침 검사)', rel: false },
      { id: 'o7', g: '객관적', text: '키 158cm, 체중 61kg', rel: false },
      { id: 'o8', g: '객관적', text: '소변줄 제거 후 자가 배뇨함. 배액관은 없음', rel: false },
      { id: 'o9', g: '객관적', text: '알레르기 없음', rel: false },
    ],
    segs: [
      { id: 'd1', at: '09:20', kind: 'do', title: '수행 정보 1 (09:10~09:30)', lines: ['09:10 침상 머리를 30도 올리고, 베개로 복부를 지지하는 방법을 알려 줌. 환자가 복부를 지지하며 심호흡을 3회 따라 함.', '09:15 처방에 따라 아세트아미노펜 1g IV를 투여함 (30분간 주입).'], kindOfRow: 'mar',
        rows: [{ time: dayOf('09:15'), name: 'Acetaminophen inj 1g/100ml', dose: '1g', route: 'IV', slot: '09:00', by: '박간호', wb: '확인' }] },
      { id: 'r1', at: '10:00', kind: 're', title: '재평가 자료 1 (10:00)', lines: ['통증 NRS 5점 (움직일 때), 안정 시 4점', '혈압 132/82 mmHg, 맥박 90회/분, 호흡 20회/분, 체온 37.2℃, SpO2 97%', '복부를 지지하고 심호흡을 할 수 있음. 얼굴 찡그림이 줄어듦.'], kindOfRow: 'vit',
        rows: [vit('11-20 10:00', '132/82', '90', '20', '37.2', '97', '5')] },
      { id: 'd2', at: '10:15', kind: 'do', title: '수행 정보 2 (10:10~10:25)', lines: ['10:10 통증이 NRS 5점으로 필요시 처방 기준에 해당해 케토롤락 30mg IV를 투여함.', '10:20 병실 조명을 낮추고 방문객을 줄이도록 안내함. 천천히 코로 들이쉬고 입으로 내쉬는 이완 호흡을 함께 함.'], kindOfRow: 'mar',
        rows: [{ time: dayOf('10:10'), name: 'Keromin inj 30mg/1ml/A', dose: '30mg', route: 'IV', slot: 'PRN', by: '박간호', wb: '확인', note: '통증 NRS 5, 수술 부위' }] },
      { id: 'r2', at: '11:00', kind: 're', title: '재평가 자료 2 (11:00)', lines: ['통증 NRS 3점 (움직일 때), 안정 시 2점', '혈압 126/78 mmHg, 맥박 82회/분, 호흡 18회/분, 체온 37.1℃, SpO2 98%', '침대에 기대어 편안히 쉬고 있음. 심호흡을 깊게 할 수 있음.'], kindOfRow: 'vit',
        rows: [vit('11-20 11:00', '126/78', '82', '18', '37.1', '98', '3')] },
      { id: 'd3', at: '11:45', kind: 'do', title: '수행 정보 3 (11:30~11:45)', lines: ['11:30 복부를 베개로 지지하며 침상 가장자리에 앉도록 도움.', '11:40 간호사가 옆에서 부축하며 병실 안에서 천천히 걷도록 격려함.'] },
      { id: 'r3', at: '13:00', kind: 're', title: '재평가 자료 3 (13:00)', lines: ['통증 NRS 안정 시 2점, 보행 시 5점', '혈압 128/80 mmHg, 맥박 94회/분, 호흡 20회/분, 체온 37.1℃, SpO2 97%', '병실 안 20m를 걸었음. 걷는 중 복부를 잡고 쉬고 싶다고 함.'], kindOfRow: 'vit',
        rows: [vit('11-20 13:00', '128/80', '94', '20', '37.1', '97', '5')] },
    ],
  },
  {
    key: 'post', post: true, title: '사후 평가', sub: '복강경 충수절제술 1일째',
    name: '김민수', age: '48', sex: 'M', ward: '83병동', bed: '821-3', dx: 'Acute appendicitis, s/p laparoscopic appendectomy (POD 1)', start: '09:00',
    brief: '복강경 충수절제술 후 1일째, 오전 9시 첫 사정.',
    items: [
      { id: 's1', g: '주관적', text: '"가만히 있을 때도 아픈데, 일어나면 더 아파요."', rel: true },
      { id: 's2', g: '주관적', text: '"일어나려고 하면 배가 당겨서 겁이 나요."', rel: true },
      { id: 's3', g: '주관적', text: '"어젯밤에 아파서 잠을 설쳤어요."', rel: true },
      { id: 's4', g: '주관적', text: '"아직 방귀는 안 나왔고, 물은 조금 마셨어요."', rel: false },
      { id: 's5', g: '주관적', text: '"회사에서 일하다가 배가 아파서 병원에 왔어요."', rel: false },
      { id: 'o1', g: '객관적', text: '통증 NRS 안정 시 4점, 침상에서 일어날 때 6점 (복부 수술 부위)', rel: true },
      { id: 'o2', g: '객관적', text: '혈압 132/80 mmHg, 맥박 92회/분, 호흡 20회/분, 체온 37.1℃, SpO2 98%', rel: true },
      { id: 'o3', g: '객관적', text: '상체를 일으킬 때 얼굴을 찡그리고 손으로 복부를 지지함', rel: true },
      { id: 'o4', g: '객관적', text: '수술 부위 드레싱 건조, 삼출물 없음', rel: false },
      { id: 'o5', g: '객관적', text: '현재 처방: 아세트아미노펜 1g IV 8시간마다', rel: true },
      { id: 'o6', g: '객관적', text: 'WBC 8.6, Hb 14.1 (오늘 아침 검사)', rel: false },
      { id: 'o7', g: '객관적', text: '키 172cm, 체중 70kg', rel: false },
      { id: 'o8', g: '객관적', text: '소변줄과 배액관 없음. 자가 배뇨함', rel: false },
      { id: 'o9', g: '객관적', text: '알레르기 없음', rel: false },
    ],
    segs: [
      { id: 'd1', at: '09:35', kind: 'do', title: '수행 정보 1 (09:15~09:35)', lines: ['09:15 처방에 따라 아세트아미노펜 1g IV를 투여함 (30분간 주입).', '09:25 복부를 베개로 지지하며 옆으로 돌아누운 뒤 일어나 앉는 방법을 알려 줌. 환자가 2회 연습함.'], kindOfRow: 'mar',
        rows: [{ time: dayOf('09:15'), name: 'Acetaminophen inj 1g/100ml', dose: '1g', route: 'IV', slot: '09:00', by: '박간호', wb: '확인' }] },
      { id: 'r1', at: '10:00', kind: 're', title: '재평가 자료 1 (10:00)', lines: ['통증 NRS 안정 시 2점, 침상에서 일어날 때 4점', '혈압 128/78 mmHg, 맥박 86회/분, 호흡 18회/분, 체온 37.0℃, SpO2 98%', '전보다 편하게 앉을 수 있다고 함.'], kindOfRow: 'vit',
        rows: [vit('11-20 10:00', '128/78', '86', '18', '37.0', '98', '4')] },
      { id: 'd2', at: '10:45', kind: 'do', title: '수행 정보 2 (10:30~10:45)', lines: ['10:30 복부를 지지하며 침상 가장자리에 앉도록 돕고, 간호사가 옆에서 부축하며 복도 보행을 시작함.', '10:40 15m를 걸은 뒤 의자에 앉아 쉬도록 함.'] },
      { id: 'r2', at: '11:00', kind: 're', title: '재평가 자료 2 (11:00)', lines: ['통증 NRS 보행 중 5점, 앉아 쉰 뒤 2점', '혈압 130/80 mmHg, 맥박 94회/분, 호흡 20회/분, 체온 37.0℃, SpO2 98%', '걷는 중 절개 부위 통증으로 잠시 쉬고 싶다고 함.'], kindOfRow: 'vit',
        rows: [vit('11-20 11:00', '130/80', '94', '20', '37.0', '98', '5')] },
    ],
    build: d => {
      Object.assign(d.info, {
        height: '172', weight: '70', cc: '수술 부위 통증', pmh: '특이사항 없음', fh: '특이사항 없음', social: '배우자와 자녀와 거주, 흡연 안 함',
        hpi: '급성 충수염으로 어제 복강경 충수절제술을 시행함.', pe: '혈압 132/80 (mmHg)  맥박 92 (/min)  호흡 20 (/min)  체온 37.1 (℃)\nAbdomen: 복강경 포트 3곳, 드레싱 건조',
        plan: '- 통증 조절, 조기 보행, 식이 단계적 진행',
      });
      d.orders = [
        sec('▶ 기본처방 ◀'), od('Check V/S q [4] hrs', '', '', '', '', '', [], '1'), od('Check I/O q [8] hrs', '', '', '', '', '', [], '1'),
        sec('▶ 주사약 ◀'), od('Acetaminophen inj 1g/100ml', '1', 'g', '3', 'IV', '집계완료', ['01:00', '09:00', '17:00'], '1'),
      ];
      d.vitals = [vit('11-19 21:00', '130/82', '90', '18', '37.0', '98', '5'), vit('11-20 08:40', '132/80', '92', '20', '37.1', '98', '4')];
      d.notes = [{ time: '11-20 08:50', focus: '수술 후 경과', text: 'D)\n"가만히 있을 때도 아픈데, 일어나면 더 아파요."\n"일어나려고 하면 배가 당겨서 겁이 나요."\n"어젯밤에 아파서 잠을 설쳤어요."\n"아직 방귀는 안 나왔고, 물은 조금 마셨어요."\n"회사에서 일하다가 배가 아파서 병원에 왔어요."\n\nA)\n상체를 일으킬 때 얼굴을 찡그리고 손으로 복부를 지지함.\n수술 부위 드레싱 건조, 삼출물 없음.\n소변줄과 배액관 없음. 자가 배뇨함.\n\nR)\n활력징후 측정함. 계속 관찰함.', author: '김간호', shift: 'N' }];
      d.labs = [{ name: 'WBC', value: '8.6', unit: '10^3/uL', min: '4', max: '10', time: '11-20 06:00' }, { name: 'Hb', value: '14.1', unit: 'g/dL', min: '13', max: '17', time: '11-20 06:00' }];
      d.forms = { pain: [painForm('11-20 08:40', '4', '복부 수술 부위', '당김, 쑤심', '지속적, 일어날 때 심해짐', '체위 변경', '가만히 누워 있을 때', '침상 안정', '')] };
    },
  },
];
export const caseOf = (key: string) => PCASES.find(c => c.key === key);

export function buildProcChart(c: PCase, ai: boolean): { title: string; data: ChartData } {
  const d = emptyChart();
  d.info = {
    mode: 'skill', procKey: c.key, sampleKey: `pr:${c.key}`, dept: 'GS', doctor: '장일반', orderDate: DAY, admit: '2026-11-19',
    ptNo: String(8200 + Math.floor(Math.random() * 700)), name: c.name, ageSex: c.age ? `${c.age}/${c.sex}` : '', ward: c.ward, bed: c.bed, dx: c.dx,
    allergy: '무', height: '158', weight: '61', iso: '없음', npo: '0', surg: '1', lang: '한국어', vbase: dayOf(c.start), slotDay: DAY, dataVer: 'sk3',
    cc: '수술 부위 통증', pmh: '고혈압 (약 복용 중)', fh: '특이사항 없음', social: '배우자와 거주, 비흡연, 비음주',
    hpi: '담낭 결석에 의한 급성 담낭염으로 어제 복강경 담낭절제술을 시행함.', pe: '혈압 138/86 (mmHg)  맥박 96 (/min)  호흡 22 (/min)  체온 37.3 (℃)\nAbdomen: 복강경 포트 4곳, 거즈 건조',
    plan: '- 통증 조절, 조기 보행, 식이 단계적 진행',
  };
  if (c.items.length) {
    d.orders = [
      sec('▶ 기본처방 ◀'), od('Check V/S q [4] hrs', '', '', '', '', '', [], '1'), od('Check I/O q [8] hrs', '', '', '', '', '', [], '1'),
      sec('▶ 주사약 ◀'),
      od('Acetaminophen inj 1g/100ml', '1', 'g', '3', 'IV', '집계완료', ['01:00', '09:00', '17:00'], '1'),
      od('Keromin inj 30mg/1ml/A', '30', 'mg', '1', 'IV', '', [], '1', 'PRN'),
      memo2('※ 통증 NRS 5점 이상일 때, 6시간 간격'),
    ];
    d.vitals = [vit('11-19 21:00', '134/84', '92', '20', '37.2', '97', '6'), vit('11-20 08:40', '138/86', '96', '22', '37.3', '96', '7')];
    d.notes = [{ time: '11-20 08:50', focus: '수술 후 경과', text: 'D)\n"수술한 배가 많이 아파요. 움직이거나 기침하면 더 아파요."\n"아파서 숨을 깊게 쉬기가 겁나요."\n"밤에 아파서 두 번 깼어요."\n"어제 저녁에는 물만 마셨어요."\n\nA)\n얼굴을 찡그리고 복부를 손으로 감싸 쥠. 얕고 빠르게 호흡함.\n복강경 포트 4곳 거즈 건조, 삼출물 없음.\n소변줄 제거 후 자가 배뇨함. 배액관은 없음.\n\nR)\n활력징후 측정함. 계속 관찰함.', author: '김간호', shift: 'N' }];
    d.labs = [{ name: 'WBC', value: '9.8', unit: '10^3/uL', min: '4', max: '10', time: '11-20 06:00' }, { name: 'Hb', value: '12.4', unit: 'g/dL', min: '12', max: '16', time: '11-20 06:00' }];
    d.forms = { pain: [painForm('11-20 08:40', '7', '복부 수술 부위', '쑤심, 당김', '지속적, 움직일 때 심해짐', '기침, 체위 변경', '가만히 누워 있을 때', '침상 안정', '')] };
  }
  c.build?.(d);
  d.proc = newProc(c.key, ai, !!c.post);
  return { title: `[간호과정] ${c.title}${c.post ? '' : `, ${c.name}`}`, data: migrate(d) };
}
function memo2(name: string): Row { return { kind: 'memo', name }; }

// 공개된 자료를 차트 기록으로 옮긴다
export function injectSeg(d: ChartData, s: Seg): ChartData {
  if (!s.rows?.length) return d;
  if (s.kindOfRow === 'vit') return { ...d, vitals: [...d.vitals, ...s.rows], forms: { ...d.forms, pain: [...(d.forms?.pain || []), painForm(s.rows[0].time, s.rows[0].pain, '복부 수술 부위', '', '', '', '', '', '')] } };
  if (s.kindOfRow === 'mar') return { ...d, mar: [...d.mar, ...s.rows.map(r => ({ ...r, sc: '1' }))] };
  return d;
}
