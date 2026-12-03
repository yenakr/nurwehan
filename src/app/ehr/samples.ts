import type { Row, Sample } from './types';

// 가상 환자 예시 (실제 환자 정보 아님). 사례별 내용은 cases/ 폴더에 있다.
import adult from './cases/data/adult.json';
import child from './cases/data/child.json';
import women from './cases/data/women.json';
import psych from './cases/data/psych.json';
import gi from './cases/data/gi.json';
import pul from './cases/data/pul.json';
import gs from './cases/data/gs.json';
import os from './cases/data/os.json';
import ob2 from './cases/data/ob2.json';
import pd2 from './cases/data/pd2.json';
import en2 from './cases/data/en2.json';
import gs2 from './cases/data/gs2.json';
import ns2 from './cases/data/ns2.json';
import psy2 from './cases/data/psy2.json';
import op1 from './cases/data/op1.json';
import op2 from './cases/data/op2.json';
import er1 from './cases/data/er1.json';
import er2 from './cases/data/er2.json';
import med1 from './cases/data/med1.json';
import { enrich } from './enrich';

export const SAMPLES: Sample[] = ([adult, child, women, psych, gi, pul, gs, os, ob2, pd2, en2, gs2, ns2, psy2, op1, op2, er1, er2, med1] as unknown as Sample[]).map(enrich);

export type Ward = { name: string; floor: number; dept: string; group: '내과' | '외과' | null; rooms: number[] };
const R = [4, 2, 2, 1, 2]; // 병실별 병상 수 (총 11병상)
export const WARDS: Ward[] = [
  { name: '41병동', floor: 4, dept: '산부인과', group: null, rooms: R },
  { name: '51병동', floor: 5, dept: '소아청소년과', group: null, rooms: R },
  { name: '61병동', floor: 6, dept: '순환기, 호흡기내과', group: '내과', rooms: R },
  { name: '71병동', floor: 7, dept: '소화기, 내분비내과', group: '내과', rooms: R },
  { name: '81병동', floor: 8, dept: '일반외과', group: '외과', rooms: R },
  { name: '91병동', floor: 9, dept: '정형외과, 신경외과', group: '외과', rooms: R },
  { name: '101병동', floor: 10, dept: '정신건강의학과', group: null, rooms: R },
];
export const roomNo = (w: Ward, r: number) => w.floor * 100 + r; // r: 1부터
export const bedLabel = (w: Ward, r: number, b: number) => `${roomNo(w, r)}-${b}`;

export const VIEW_LIST: { name: string; label: string; group: string | null }[] = [
  ...WARDS.map(w => ({ name: w.name, label: w.name, group: w.group })),
  { name: '외래', label: '외래', group: null },
  { name: '응급', label: '응급', group: null },
  { name: '퇴원', label: '퇴원 환자', group: null },
];
