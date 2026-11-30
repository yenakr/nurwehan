import type { Sample } from '../types';
import { dt, md, full, sec, memo, od, vit, mar } from './h';

const base = (o: Record<string, string>) => ({
  allergy: '무', iso: '없음', npo: '0', surg: '0', informant: '환자', religion: '무교', marital: '기혼', lang: '한국어', insight: '유', orderDate: dt(0), ...o,
});
const std = (ords: string[][] = []) => [
  sec('▶ 기본처방 ◀'),
  od('Check V/S q [4] hrs', '', '', '', '', '', [], '1'),
  od('Check I/O q [8] hrs', '', '', '', '', '', [], '1'),
  ...ords.map(([n, d, u, c, r, st, t]) => od(n, d, u, c, r, st, t ? t.split(',') : [], t ? '1' : '')),
];

// 산부인과 · 자연분만 후 1일 (여성 병실)
export const ob2: Sample = {
  key: 'ob2', subject: '여성', title: '모성 · 자연분만 산후 1일',
  data: {
    info: base({
      sampleKey: 'ob2', bed: '402-1', ptNo: '0031', name: '윤하나', ageSex: '29/F', ward: '41병동', dept: 'OB', doctor: '송자궁', admit: dt(-2),
      dx: 'Postpartum state after spontaneous vaginal delivery with 2nd degree perineal laceration', height: '161', weight: '66.0', purpose: 'delivery', job: '회사원',
      cc: '분만', onset: dt(-2), hpi: '임신 39주 2일 규칙적 진통으로 내원, 2일 전 질식분만으로 여아 출산(3.2kg). 회음 열상 2도 봉합함.', pmh: '특이사항 없음', fh: '특이사항 없음', social: '직장인, 남편과 거주', drink: '무', smoke: '무',
      pe: '혈압 112/70 (mmHg)  맥박 78 (/min)  호흡 18 (/min)  체온 36.8 (℃)\nUterus: firm, fundus U-1', plan: '- 자궁 수축·오로 관찰\n- 회음 상처 관리, 좌욕\n- 모유수유 교육\n- 산후 2일 퇴원 예정',
      route: '분만실', method: '휠체어', pain: 'NRS 3 (회음부)', bedsore: '20', fall: '20', disDate: dt(1), disMethod: '보행', disPlace: '자택', disGuardian: '남편', disTarget: '산모, 남편',
    }),
    progress: [{ time: full(0, '08:40'), dept: 'OB', text: 'S) 회음부 통증 있으나 견딜 만함. 모유수유 중.\nO) BP 112/70, HR 78, BT 36.8. Fundus firm U-1, lochia rubra 소량. 회음 봉합부 부종 경미.\nA) 산욕 1일 경과 양호.\nP) 좌욕, 진통제 유지, 내일 퇴원 예정.', author: '송자궁' }],
    orders: [...std([['Check lochia & fundus q [8] hrs', '', '', '', '', '', '1']]),
      sec('▶ 식사 처방 ◀'), od('산욕기 일반식', '', '', '', '', '집계완료'),
      sec('▶ 먹는약 ◀'), od('Ibuprofen 400mg (부루펜)', '1', 'T', '3회', 'PO', '집계완료', ['09:00/박', '15:00/', '21:00/'], '1'),
      od('Ferrous sulfate 80mg (훼로바)', '1', 'T', '1회', 'PO', '집계완료', ['09:00/박'], '1'),
      sec('▶ 검 사 ◀'), od('CBC', '', '', '', '', '접수')],
    mar: [mar(full(0, '09:05'), 'Ibuprofen 400mg (부루펜)', '1T', 'PO', '09:00', '박간호', { note: '회음부 통증 NRS 3' })],
    vitals: [vit(md(-1, '20:00'), '116/72', '82', '18', '36.9', '99', '4'), vit(md(0, '04:00'), '110/68', '76', '18', '36.7', '99', '3'), vit(md(0, '08:00'), '112/70', '78', '18', '36.8', '99', '3')],
    io: [{ time: `${dt(-1)} E`, intake: 'PO 600', output: '소변 500', note: '' }, { time: `${dt(0)} D`, intake: 'PO 500', output: '소변 450', note: '' }],
    labs: [{ name: 'Hb', value: '10.8', unit: 'g/dL', min: '12', max: '16', sample: 'Blood', time: md(0, '05:30') }, { name: 'WBC', value: '12.4', unit: '10^3/uL', min: '4.0', max: '10.0', sample: 'Blood', time: md(0, '05:30') }],
    notes: [
      { time: md(0, '10:00'), focus: '급성 통증', text: 'D)\n"앉을 때 회음부가 당겨요" 함. NRS 3, 봉합부 부종 경미, 발적 없음.\n\nA)\n회음 열상 2도 봉합 후 통증. 좌욕과 진통제로 조절 가능한 수준.\n\nR)\nIbuprofen 투여하고 좌욕 방법 설명함. 1시간 후 NRS 2로 감소함.', author: '박간호', shift: 'D' },
      { time: md(0, '11:00'), focus: '모유수유', text: 'D)\n"젖이 잘 나오는지 모르겠어요" 함. 유방 충만감 있고 유두 균열 없음.\n\nA)\n수유 자세 교정 필요함.\n\nR)\n수유 자세와 젖물리기 시범 보임. 산모가 직접 시행하며 아기가 잘 물음.', author: '박간호', shift: 'D' },
    ],
    care: [{ dx: '급성 통증', data: '회음부 NRS 3, 앉을 때 악화', goal: 'NRS 2 이하 유지', plan: '통증 사정, 진통제 투여, 좌욕 교육', eval: '' }],
  },
};

// 소아청소년과 · 급성 장염 (여아 병실)
export const pd2: Sample = {
  key: 'pd2', subject: '아동', title: '아동 · 급성 위장관염',
  data: {
    info: base({
      sampleKey: 'pd2', bed: '502-1', ptNo: '0032', name: '이하윤', ageSex: '5/F', ward: '51병동', dept: 'PD', doctor: '유어린', admit: dt(-1),
      dx: 'Acute gastroenteritis with mild dehydration', height: '109', weight: '18.5', purpose: 'treatment', job: '유치원생', marital: '미혼', guardian: '어머니',
      cc: '구토, 설사', onset: dt(-2), hpi: '2일 전부터 하루 5회 이상 구토와 묽은 설사, 38.0℃ 발열이 있고 경구 섭취가 줄어 내원함. 입원하여 수액 치료 중.', pmh: '특이사항 없음', fh: '특이사항 없음', social: '유치원 다님',
      pe: '혈압 96/58 (mmHg)  맥박 118 (/min)  호흡 24 (/min)  체온 37.8 (℃)\n입술 건조, 피부 탄력 약간 저하, 복부 장음 항진', plan: '- 수액 치료, 경구 수분 소량씩 시작\n- 활력징후, 탈수 징후, 대변 양상 관찰\n- 손 위생과 접촉주의 교육',
      route: '응급실', method: '안김', pain: 'FLACC 1', bedsore: '20', fall: '20', iso: '접촉주의',
    }),
    progress: [{ time: full(0, '08:30'), dept: 'PD', text: 'S) 밤새 구토 1회, 설사 2회. 물은 조금씩 마심.\nO) BT 37.4, HR 108, 입술 촉촉해짐, 소변 양호.\nA) 탈수 호전 중.\nP) 수액 유지, ORS 소량씩 증량.', author: '유어린' }],
    orders: [...std(), sec('▶ 식사 처방 ◀'), od('소아 죽식', '', '', '', '', '집계완료'),
      sec('▶ 주사약 ◀'), od('D5 0.45% N/S 500ml', '500', 'ml', '1회', 'IV', '집계완료', ['06:00/최'], '1'),
      od('Ondansetron 2mg (온단세트론)', '2', 'mg', '1회', 'IV', '', [], '', 'PRN'), memo('※ 구토 시. 최소투여간격 8시간.'),
      sec('▶ 먹는약 ◀'), od('Acetaminophen syr 5mL (타이레놀시럽)', '5', 'mL', '1회', 'PO', '', [], '', 'PRN'), memo('※ BT 38.0℃ 이상 시, 최소투여간격 4시간.'),
      sec('▶ 검 사 ◀'), od('Stool rotavirus Ag, culture', '', '', '', '', '접수')],
    mar: [mar(full(0, '06:05'), 'D5 0.45% N/S 500ml', '500ml', 'IV', '06:00', '최간호')],
    vitals: [vit(md(-1, '22:00'), '98/60', '120', '24', '38.0', '98', '1'), vit(md(0, '04:00'), '96/58', '112', '22', '37.6', '99', '0'), vit(md(0, '08:00'), '98/60', '108', '22', '37.4', '99', '0')],
    io: [{ time: `${dt(-1)} N`, intake: 'IV 300 / PO 50', output: '소변 120 / 설사 2회', note: '' }, { time: `${dt(0)} D`, intake: 'IV 150 / PO 100', output: '소변 150 / 설사 1회', note: '' }],
    labs: [{ name: 'Na', value: '136', unit: 'mmol/L', min: '135', max: '145', sample: 'Blood', time: md(-1, '22:00') }, { name: 'CRP', value: '1.8', unit: 'mg/dL', min: '0', max: '0.5', sample: 'Blood', time: md(-1, '22:00') }, { name: 'BUN', value: '22', unit: 'mg/dL', min: '7', max: '20', sample: 'Blood', time: md(-1, '22:00') }],
    notes: [
      { time: md(0, '09:30'), focus: '체액 불균형 위험', text: 'D)\n입술 건조, 소변량 감소. 어머니가 "자꾸 토해서 물을 못 먹여요"라고 함. 구토 1회, 설사 2회.\n\nA)\n경도 탈수 상태. 수액 유지하며 경구 수분 소량 시도 필요.\n\nR)\nORS를 5mL씩 5분 간격으로 먹이도록 설명함. 1시간 동안 60mL 섭취, 구토 없음.', author: '최간호', shift: 'D' },
      { time: md(0, '10:30'), focus: '감염 전파 예방', text: 'D)\n접촉주의 격리 중. 어머니가 기저귀 교환 후 손 위생을 생략함.\n\nA)\n전파 예방 교육 필요.\n\nR)\n손 위생 6단계 시범 보임. 어머니가 따라 하며 이해함.', author: '최간호', shift: 'D' },
    ],
    care: [{ dx: '체액량 결핍 위험성', data: '입술 건조, 구토·설사, 소변량 감소', goal: '48시간 내 탈수 징후 소실', plan: '수액 유지, ORS 소량 투여, I/O 관찰', eval: '' }],
  },
};

// 소화기·내분비내과 · 당뇨 혈당 조절 (여성 병실)
export const en2: Sample = {
  key: 'en2', subject: '내과', title: '내분비 · 제2형 당뇨 혈당 조절',
  data: {
    info: base({
      sampleKey: 'en2', bed: '702-1', ptNo: '0033', name: '박영숙', ageSex: '61/F', ward: '71병동', dept: 'EN', doctor: '한당뇨', admit: dt(-2),
      dx: 'Type 2 diabetes mellitus with hyperglycemia', height: '157', weight: '63.0', purpose: 'treatment', job: '주부',
      cc: '다음, 다뇨, 피로감', onset: dt(-14), hpi: '당뇨 12년. 2주 전부터 갈증과 다뇨, 피로감이 심해지고 혈당 380mg/dL로 내원하여 인슐린 조절 위해 입원함.', pmh: '당뇨(유) 12년, 고혈압(유)', fh: '모) 당뇨', social: '남편과 거주', drink: '무', smoke: '무',
      pe: '혈압 138/84 (mmHg)  맥박 84 (/min)  호흡 18 (/min)  체온 36.6 (℃)\n구강 점막 건조', plan: '- Basal-bolus 인슐린 용량 조절\n- 식전·식후 혈당 측정\n- 당뇨 교육(인슐린 자가주사, 저혈당 대처)',
      route: '외래', method: '보행', pain: 'NRS 0', bedsore: '22', fall: '20',
    }),
    progress: [{ time: full(0, '08:50'), dept: 'EN', text: 'S) 갈증 호전됨. 아침 식전 혈당 182.\nO) BP 134/82, HR 80. 공복혈당 182, 식후 2시간 246.\nA) 인슐린 조정 후 혈당 하강 중.\nP) Glargine 2U 증량, 자가주사 교육 진행.', author: '한당뇨' }],
    orders: [...std(), sec('▶ 식사 처방 ◀'), od('당뇨식 1800kcal', '', '', '', '', '집계완료'),
      sec('▶ 주사약 ◀'), od('Insulin glargine 14U (란투스)', '14', 'U', '1회', 'SC', '집계완료', ['22:00/'], '1'), od('Insulin aspart 6U (노보래피드)', '6', 'U', '3회', 'SC', '집계완료', ['07:30/최', '11:30/박', '17:30/'], '1'),
      sec('▶ 먹는약 ◀'), od('Metformin 500mg (다이아벡스)', '1', 'T', '2회', 'PO', '집계완료', ['08:00/최', '19:00/'], '1'), od('Amlodipine 5mg (노바스크)', '1', 'T', '1회', 'PO', '집계완료', ['09:00/최'], '1'),
      sec('▶ 검 사 ◀'), od('HbA1c, 소변 알부민/크레아티닌', '', '', '', '', '접수')],
    mar: [mar(full(0, '07:35'), 'Insulin aspart 6U (노보래피드)', '6U', 'SC', '07:30', '최간호', { note: '식전 혈당 182' })],
    vitals: [vit(md(-1, '20:00'), '140/86', '86', '18', '36.7', '98', '0'), vit(md(0, '04:00'), '132/80', '78', '18', '36.5', '98', '0'), vit(md(0, '08:00'), '134/82', '80', '18', '36.6', '98', '0')],
    io: [{ time: `${dt(-1)} E`, intake: 'PO 800', output: '소변 1200', note: '' }, { time: `${dt(0)} D`, intake: 'PO 600', output: '소변 900', note: '' }],
    labs: [{ name: 'HbA1c', value: '10.4', unit: '%', min: '4.0', max: '6.0', sample: 'Blood', time: md(-2, '09:00') }, { name: 'Glucose (fasting)', value: '182', unit: 'mg/dL', min: '70', max: '110', sample: 'Blood', time: md(0, '05:30') }, { name: 'Creatinine', value: '0.8', unit: 'mg/dL', min: '0.5', max: '1.1', sample: 'Blood', time: md(0, '05:30') }],
    notes: [
      { time: md(0, '10:00'), focus: '불안정 혈당', text: 'D)\n식전 혈당 182mg/dL, 식후 2시간 246mg/dL. "입이 덜 마르긴 해요" 함. 어지럼, 식은땀 없음.\n\nA)\n고혈당 호전 중이나 목표 범위(식전 80~130) 이상. 저혈당 증상 없음.\n\nR)\n처방대로 인슐린 투여, 식후 혈당 재측정 예정. 식사량 확인함.', author: '최간호', shift: 'D' },
      { time: md(0, '14:00'), focus: '지식부족', text: 'D)\n인슐린 펜 사용이 처음이라 용량 다이얼 맞추기를 어려워함.\n\nA)\n자가주사 교육 필요.\n\nR)\n주사 부위 교대와 용량 설정 시범 보임. 환자가 직접 시행하여 14U를 정확히 맞춤.', author: '박간호', shift: 'E' },
    ],
    care: [{ dx: '불안정 혈당 위험성', data: '식전 182, 식후 246, HbA1c 10.4%', goal: '퇴원 시 식전 혈당 80~130 유지', plan: '혈당 측정, 인슐린 투여, 식사량·저혈당 증상 관찰', eval: '' }],
  },
};

// 일반외과 · 복강경 담낭절제술 후 1일 (여성 병실)
export const gs2: Sample = {
  key: 'gs2', subject: '외과', title: '일반외과 · 복강경 담낭절제술 후 1일',
  data: {
    info: base({
      sampleKey: 'gs2', bed: '802-1', ptNo: '0034', name: '임수정', ageSex: '44/F', ward: '81병동', dept: 'GS', doctor: '백외과', admit: dt(-2),
      dx: 'Acute cholecystitis with gallstone, s/p laparoscopic cholecystectomy', height: '160', weight: '61.0', surg: '1', purpose: 'operation', job: '교사',
      cc: '우상복부 통증', onset: dt(-3), hpi: '3일 전부터 식후 우상복부 통증과 오심이 반복되고 발열이 있어 내원. 복부 초음파상 담석을 동반한 급성 담낭염 소견으로 수술함.', pmh: '특이사항 없음', fh: '특이사항 없음', social: '직장인, 가족과 거주', drink: '무', smoke: '무',
      pe: '입원 시: 혈압 128/78 (mmHg)  맥박 94 (/min)  호흡 18 (/min)  체온 37.9 (℃)\nAbdomen: RUQ tenderness (+), Murphy sign (+)', plan: '- 복강경 담낭절제술 후 금식 → 단계식\n- 항생제, 진통제, 조기 보행\n- 수술 부위 관찰',
      route: '외래', method: '휠체어', pain: 'NRS 4 (수술 부위)', bedsore: '20', fall: '20', disDate: dt(2), disMethod: '보행', disPlace: '자택', disGuardian: '남편', disTarget: '환자, 남편',
    }),
    progress: [{ time: full(0, '08:45'), dept: 'GS', text: 'S) 수술 부위 통증은 견딜 만함. 가스 배출함.\nO) BT 37.2, BP 120/74, HR 80. Port site clean, 삼출 없음.\nA) 수술 후 1일 경과 양호.\nP) 죽식 시작, 조기 보행, 내일 퇴원 예정.', author: '백외과' }],
    orders: [...std([['Op site dressing check', '', '', '', '', '', '1']]), sec('▶ 식사 처방 ◀'), od('NPO', '', '', '', '', '집계완료', [], '', 'D/C'), od('Soft diet', '', '', '', '', '집계완료'),
      sec('▶ 주사약 ◀'), od('Cefazolin 1g/V (세파졸린)', '1', 'g', '3회', 'IV', '집계완료', ['06:00/최', '14:00/박', '22:00/'], '1'), od('Ketorolac 30mg/mL (케토롤)', '30', 'mg', '2회', 'IV', '집계완료', ['06:00/최', '18:00/'], '1'),
      od('Ondansetron 4mg/2mL (온단세트론)', '4', 'mg', '1회', 'IV', '', [], '', 'PRN'), memo('※ 구역·구토 시. 최소투여간격 8시간.'),
      sec('▶ 검 사 ◀'), od('CBC, CRP, LFT', '', '', '', '', '접수')],
    mar: [mar(full(0, '06:05'), 'Cefazolin 1g/V (세파졸린)', '1g', 'IV', '06:00', '최간호')],
    vitals: [vit(md(-1, '19:00'), '124/76', '90', '18', '37.5', '98', '5'), vit(md(0, '04:00'), '118/72', '82', '18', '37.2', '98', '4'), vit(md(0, '08:00'), '120/74', '80', '16', '37.2', '99', '4')],
    io: [{ time: `${dt(-1)} E`, intake: 'IV 600', output: '소변 450', note: '' }, { time: `${dt(0)} D`, intake: 'PO 300 / IV 300', output: '소변 400', note: '' }],
    labs: [{ name: 'WBC', value: '13.2', unit: '10^3/uL', min: '4.0', max: '10.0', sample: 'Blood', time: md(0, '05:30') }, { name: 'CRP', value: '5.4', unit: 'mg/dL', min: '0', max: '0.5', sample: 'Blood', time: md(0, '05:30') }, { name: 'AST', value: '34', unit: 'U/L', min: '0', max: '40', sample: 'Blood', time: md(0, '05:30') }],
    notes: [
      { time: md(0, '10:00'), focus: '급성 통증', text: 'D)\n"움직일 때 배가 당겨요" 함. NRS 4, 안정 시 2. 수술 부위 삼출 없음.\n\nA)\n복강경 수술 후 부위 통증, 진통제로 조절 가능.\n\nR)\n처방 진통제 투여하고 복부 지지하며 기침하는 방법 시범 보임. 40분 후 NRS 2로 감소함.', author: '박간호', shift: 'D' },
      { time: md(0, '11:30'), focus: '조기 이상', text: 'D)\n수술 후 첫 보행 시도. 침상 끝에서 3분 앉은 후 일어남. 어지럼 없고 BP 120/74.\n\nA)\n보조 하에 보행 가능.\n\nR)\n간호사 보조로 병실 복도 20m 보행함. 보행 후 통증 증가 없음.', author: '박간호', shift: 'D' },
    ],
    care: [{ dx: '급성 통증', data: '수술 부위 NRS 4, 움직일 때 악화', goal: 'NRS 3 이하 유지', plan: '통증 사정, 진통제 투여, 복부 지지 교육', eval: '' }, { dx: '감염 위험성', data: 'Port 4곳, WBC 13.2, CRP 5.4', goal: '퇴원 시까지 상처 감염 징후 없음', plan: '무균 드레싱, 항생제 투여, 상처 관찰', eval: '' }],
  },
};

// 정형·신경외과 · 만성 경막하혈종 천공술 후 (남성 병실)
export const ns2: Sample = {
  key: 'ns2', subject: '외과', title: '신경외과 · 만성 경막하혈종 천공술 후 1일',
  data: {
    info: base({
      sampleKey: 'ns2', bed: '902-1', ptNo: '0035', name: '정만수', ageSex: '74/M', ward: '91병동', dept: 'NS', doctor: '조신경', admit: dt(-3),
      dx: 'Chronic subdural hematoma, s/p burr hole trephination', height: '168', weight: '64.0', surg: '1', purpose: 'operation', job: '무직',
      cc: '두통, 좌측 하지 힘 빠짐', onset: dt(-10), hpi: '3주 전 낙상 후 2주 전부터 두통이 심해지고 좌측 다리에 힘이 빠져 내원. 뇌 CT상 우측 만성 경막하혈종 확인되어 어제 천공술 시행함.', pmh: '고혈압(유)', fh: '특이사항 없음', social: '아내와 거주', drink: '주 2회', smoke: '과거 흡연',
      pe: '혈압 142/88 (mmHg)  맥박 76 (/min)  호흡 18 (/min)  체온 36.8 (℃)\nGCS 15, 좌측 하지 근력 grade 4', plan: '- 수술 후 두부 배액관 관찰, 신경학적 사정 q4h\n- 침상 안정 후 점진적 보행\n- 낙상 예방',
      route: '응급실', method: '휠체어', pain: 'NRS 3 (두통)', bedsore: '19', fall: '60', disDate: dt(3), disMethod: '보행', disPlace: '자택', disGuardian: '아내', disTarget: '환자, 아내',
    }),
    progress: [{ time: full(0, '08:30'), dept: 'NS', text: 'S) 두통 호전됨. 좌측 다리 힘이 조금 나아짐.\nO) GCS 15, 좌측 하지 grade 4+. 배액관 양 30mL 혈성.\nA) 수술 후 1일 경과 양호.\nP) 배액관 내일 제거 예정, 재 CT 확인.', author: '조신경' }],
    orders: [...std([['Neuro check q [4] hrs', '', '', '', '', '', '1'], ['Drain output check q [8] hrs', '', '', '', '', '', '1']]), sec('▶ 식사 처방 ◀'), od('일반식', '', '', '', '', '집계완료'),
      sec('▶ 주사약 ◀'), od('Cefazolin 1g/V (세파졸린)', '1', 'g', '3회', 'IV', '집계완료', ['06:00/최', '14:00/박', '22:00/'], '1'), od('Mannitol 20% 100ml', '100', 'ml', '2회', 'IV', '집계완료', ['09:00/최', '21:00/'], '1'),
      sec('▶ 먹는약 ◀'), od('Levetiracetam 500mg (케프라)', '1', 'T', '2회', 'PO', '집계완료', ['09:00/최', '21:00/'], '1'), od('Acetaminophen 650mg (타이레놀)', '1', 'T', '3회', 'PO', '집계완료', ['09:00/최', '15:00/', '21:00/'], '1'),
      sec('▶ 검 사 ◀'), od('Brain CT', '', '', '', '', '접수'), od('CBC, PT/INR', '', '', '', '', '접수')],
    mar: [mar(full(0, '06:05'), 'Cefazolin 1g/V (세파졸린)', '1g', 'IV', '06:00', '최간호'), mar(full(0, '09:05'), 'Levetiracetam 500mg (케프라)', '500mg', 'PO', '09:00', '최간호')],
    vitals: [vit(md(-1, '20:00'), '146/90', '78', '18', '36.9', '97', '4'), vit(md(0, '04:00'), '138/84', '74', '18', '36.7', '98', '3'), vit(md(0, '08:00'), '142/88', '76', '18', '36.8', '98', '3')],
    io: [{ time: `${dt(-1)} N`, intake: 'IV 600 / PO 300', output: '소변 700 / 배액 40', note: '' }, { time: `${dt(0)} D`, intake: 'PO 600', output: '소변 500 / 배액 30', note: '' }],
    labs: [{ name: 'Hb', value: '12.6', unit: 'g/dL', min: '13', max: '17', sample: 'Blood', time: md(0, '05:30') }, { name: 'PT INR', value: '1.05', unit: '', min: '0.9', max: '1.2', sample: 'Blood', time: md(0, '05:30') }, { name: 'Na', value: '138', unit: 'mmol/L', min: '135', max: '145', sample: 'Blood', time: md(0, '05:30') }],
    notes: [
      { time: md(0, '09:30'), focus: '낙상 위험', text: 'D)\n좌측 하지 근력 grade 4, 일어날 때 휘청거림. 낙상 위험도 Morse 60점. 환자가 "혼자 화장실 갈 수 있어요" 함.\n\nA)\n낙상 고위험. 보조 없이 이동 시 낙상 가능성 높음.\n\nR)\n침상 난간 올리고 호출벨 사용 설명함. 화장실 이동 시 간호사 호출하도록 교육하여 환자가 복창함.', author: '최간호', shift: 'D' },
      { time: md(0, '10:30'), focus: '두개내압 상승 위험', text: 'D)\nGCS 15, 동공 3mm 대광반사 양측 정상. 두통 NRS 3. 배액관 혈성 30mL.\n\nA)\n신경학적 변화 없음. 배액관 정상 작동.\n\nR)\n두부 30도 거상 유지하고 배액관 관찰함. 두통 악화 시 알리도록 설명함.', author: '최간호', shift: 'D' },
    ],
    care: [{ dx: '낙상 위험성', data: 'Morse 60, 좌측 하지 근력 저하', goal: '입원 기간 중 낙상 없음', plan: '낙상 예방 교육, 침상 난간, 보행 보조', eval: '' }, { dx: '비효율적 대뇌 조직 관류 위험성', data: '경막하혈종 천공술 후, 배액관 유지', goal: '신경학적 상태 유지', plan: '신경학적 사정 q4h, 배액관 관찰, 두부 거상', eval: '' }],
  },
};

// 정신건강의학과 · 알코올 금단 (남성 병실)
export const psy2: Sample = {
  key: 'psy2', subject: '정신', title: '정신 · 알코올 금단 증상',
  data: {
    info: base({
      sampleKey: 'psy2', bed: '1001-2', ptNo: '0036', name: '신동혁', ageSex: '52/M', ward: '101병동', dept: 'PSY', doctor: '마음숙', admit: dt(-2),
      dx: 'Alcohol withdrawal syndrome', height: '172', weight: '70.0', purpose: 'treatment', job: '자영업',
      cc: '손 떨림, 불안, 불면', onset: dt(-3), hpi: '20년간 매일 소주 2병 음주. 3일 전 음주 중단 후 손 떨림, 식은땀, 불면, 불안이 심해져 입원함.', pmh: '알코올성 지방간(유)', fh: '부) 알코올 의존', social: '가족과 별거 중', drink: '매일 소주 2병', smoke: '1갑/일',
      pe: '혈압 150/94 (mmHg)  맥박 102 (/min)  호흡 20 (/min)  체온 37.2 (℃)\n양 손 진전(+), 발한(+), CIWA-Ar 14점', plan: '- Benzodiazepine 감량 요법\n- CIWA-Ar 사정 q4h\n- 비타민 B1 투여, 수분·영양 공급',
      route: '외래', method: '보행', pain: 'NRS 0', bedsore: '20', fall: '40',
    }),
    progress: [{ time: full(0, '09:00'), dept: 'PSY', text: 'S) 밤에 두 시간밖에 못 잠. 손 떨림 약간 있음.\nO) CIWA-Ar 9점, HR 92, BP 138/88. 지남력 정상.\nA) 금단 증상 호전 중.\nP) Diazepam 감량 유지, Thiamine 지속.', author: '마음숙' }],
    orders: [...std([['CIWA-Ar q [4] hrs', '', '', '', '', '', '1']]), sec('▶ 식사 처방 ◀'), od('일반식', '', '', '', '', '집계완료'),
      sec('▶ 주사약 ◀'), od('Thiamine 100mg/2mL (티아민)', '100', 'mg', '1회', 'IM', '집계완료', ['09:00/최'], '1'),
      sec('▶ 먹는약 ◀'), od('Diazepam 5mg (바리움)', '1', 'T', '3회', 'PO', '집계완료', ['09:00/최', '15:00/', '21:00/'], '1'), od('Folic acid 1mg (폴산)', '1', 'T', '1회', 'PO', '집계완료', ['09:00/최'], '1'), od('Lorazepam 1mg (아티반)', '1', 'T', '1회', 'PO', '', [], '', 'PRN'), memo('※ CIWA-Ar 15점 이상 시. 최소투여간격 4시간.'),
      sec('▶ 검 사 ◀'), od('LFT, GGT, CBC', '', '', '', '', '접수')],
    mar: [mar(full(0, '09:05'), 'Diazepam 5mg (바리움)', '5mg', 'PO', '09:00', '최간호', { note: 'CIWA-Ar 9점' }), mar(full(0, '09:05'), 'Thiamine 100mg/2mL (티아민)', '100mg', 'IM', '09:00', '최간호')],
    vitals: [vit(md(-1, '20:00'), '150/92', '104', '20', '37.2', '98', '0'), vit(md(0, '04:00'), '142/90', '96', '18', '36.9', '98', '0'), vit(md(0, '08:00'), '138/88', '92', '18', '36.8', '98', '0')],
    io: [{ time: `${dt(-1)} N`, intake: 'PO 700', output: '소변 800', note: '' }, { time: `${dt(0)} D`, intake: 'PO 800', output: '소변 700', note: '' }],
    labs: [{ name: 'AST', value: '96', unit: 'U/L', min: '0', max: '40', sample: 'Blood', time: md(-2, '10:00') }, { name: 'ALT', value: '62', unit: 'U/L', min: '0', max: '40', sample: 'Blood', time: md(-2, '10:00') }, { name: 'GGT', value: '210', unit: 'U/L', min: '0', max: '60', sample: 'Blood', time: md(-2, '10:00') }],
    notes: [
      { time: md(0, '10:00'), focus: '급성 금단', text: 'D)\n"손이 떨리고 잠이 안 와요" 함. 양 손 진전 경미, 발한 감소. CIWA-Ar 9점. 지남력 정상.\n\nA)\n금단 증상 호전 중이나 불면과 불안 지속.\n\nR)\n처방 Diazepam 투여하고 조용한 환경 제공함. 1시간 후 진전 감소, 환자가 "좀 편해졌다" 함.', author: '최간호', shift: 'D' },
      { time: md(0, '14:00'), focus: '영양 불균형', text: 'D)\n입원 3일간 식사량 1/3 정도. 체중 70kg, 얼굴 부종 없음.\n\nA)\n영양 섭취 부족, 비타민 보충 필요.\n\nR)\nThiamine 투여, 식사 시 간식 제공함. 점심 2/3 섭취함.', author: '박간호', shift: 'E' },
    ],
    care: [{ dx: '비효율적 알코올 금단 증후군 위험성', data: '진전, 발한, 불면, CIWA-Ar 9점', goal: '48시간 내 CIWA-Ar 8점 이하', plan: 'CIWA-Ar 사정 q4h, 처방약 투여, 안정 환경 제공', eval: '' }],
  },
};

export const MORE: Sample[] = [ob2, pd2, en2, gs2, ns2, psy2];
