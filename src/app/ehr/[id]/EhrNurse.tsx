'use client';

import { PatientSummary } from './PatientSummary';
import { TimeoutWin } from './TimeoutWin';
import { CprWin } from './CprWin';
import DietWin from './DietWin';
import Handoff from './Handoff';
import WardLists from './WardLists';
import WardWins, { InfectionNotice } from './WardWins';
import RefLists from './RefLists';
import OpdWins from './OpdWins';
import DocMemo from './DocMemo';
import { ScalePick, SCALE_ITEMS } from './EhrForms';
import { vnow } from '../vclock';
import { SAMPLES, WARDS } from '../samples';
import { MATS, matsFor } from '../codes';
import NurseForm from './NurseForms';
import ProcInput from './ProcInput';
import { MatReturn, EduMgr } from './MatEdu';
import { AsmtTool, EmrAccess, LineTubeView, NarcMgmt } from './AsmtWin';
import DxReg from './DxReg';
import { USAGE_MAP, usageOf } from '../usage';
import { RxCompare, FutureSched, Sticker, CommonReq, DcPlan, UsageWin, BedTransfer } from './RefWins';
import NurseInitWin from './NurseInit';
import { CautionWin, AllergyWin, ChecklistWin, CarePlanWin, BodyWin, DnaWin, DoseCalc, FeeWin, NarcQuery, MedGuide } from './ClinWins';
import LabResults from './LabResults';
import ConsultView from './ConsultView';
import { residentName } from '../names';
import CursorLoading from './CursorLoading';
import { narcOf } from '../narc';
import { printSchedule } from '../print';
import OrderCompare from './OrderCompare';
import NursingRecord from './NursingRecord';
import { labTestsFor, resolveLabs } from '../labref';
import { PatInfo, SurgHist, VaccHist, QrView } from './PatientViews';
import { StaffWin, DocReqWin, RichMemo } from './NurseExtras';
import { DEPTS, buildDirectory } from '../directory';
import { confirmDialog } from '@/components/Dialog';
import Rules from './Rules';
import FlowTrend, { type TSeries } from './FlowTrend';
import { MealQuery, BloodMgmt } from './MealBlood';
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { isMed, slotsOf, timesFor, group, viewOrders, rollover, mealShow, type Item, type Groups } from '../ordday';
import { migrate, shiftChart, withBp, type ChartData, type Row } from '../types';
import WardBulk, { type BulkPt } from '../WardBulk';
import GroupRec from './GroupRec';
import CommBoard, { COMM_CATS, catOf } from './CommBoard';
import DrugInfo from './DrugInfo';

export type Roster = { id: string; ward: string | null; bed: string | null; name: string | null; ageSex: string | null; ptNo: string | null; doctor: string | null; admit?: string | null; disDate?: string | null; orders?: Row[] };

const MENUS: { id: string; label: string }[] = [
  { id: 'todo', label: '대시보드' },
  { id: 'notes', label: '간호기록' },
  { id: 'overview', label: '환자 현황' },
  { id: 'flowsheet', label: 'Flowsheet' },
  { id: 'medrec', label: '투약이력조회' },
  { id: 'labres', label: '검사결과조회' },
  { id: 'memos', label: '메모, 인수인계' },
  { id: 'handoff', label: '간호인수인계' },
  { id: 'vitals', label: '임상관찰' },
  { id: 'bst', label: 'BST기록(개별)' },
  { id: 'nurseinfo', label: '간호초기평가(성인)' },
  { id: 'care', label: '간호계획' },
  { id: 'nact', label: '간호행위' },
  { id: 'mat', label: '처치/재료입력' },
  { id: 'ret', label: '약품반납관리' },
  { id: 'consult', label: '협진' },
  { id: 'bulk', label: '신체계측 일괄입력' },
  { id: 'docreq', label: '서류 요청' },
  { id: 'handover', label: '인수인계지' },
  { id: 'adm', label: '입원(예정)/재원/퇴원(예정)환자조회' },
  { id: 'discharge', label: '퇴원정보/계획' },
  { id: 'dir', label: '원내번호조회' },
  { id: 'druginfo', label: '약물정보조회' },
  { id: 'wardpt', label: '병동별환자조회' },
  { id: 'staff', label: '의료진, Notify' },
  { id: 'psum', label: 'Patient Summary' },
  { id: 'timeout', label: '시술 전 점검' },
  { id: 'cprrec', label: 'CPR 기록' },
  { id: 'patinfo', label: '환자기본정보조회' },
  { id: 'qr', label: '환자 QR' },
  { id: 'dxhist', label: '상병등록' },
  { id: 'surghist', label: '수술이력' },
  { id: 'vacc', label: '방종이력' },
  { id: 'rxcmp', label: '전처방 비교' },
  { id: 'futsch', label: '환자향후일정조회' },
  { id: 'sticker', label: '환자 네임스티커 출력' },
  { id: 'cmnreq', label: '공통업무지원 의뢰' },
  { id: 'comm', label: '간호 의사소통' },
  { id: 'docmemo', label: '진료메모' },
  { id: 'dcplan', label: '퇴원후 건강계획' },
  { id: 'matret', label: '처치/재료반납' },
  { id: 'edu', label: '통합 교육자료 관리' },
  { id: 'narcmg', label: '마약관리' },
  { id: 'asmt', label: 'ASSESSMENT TOOL' },
  { id: 'lnq', label: 'Line & Tube 일괄 조회' },
  { id: 'emracc', label: '사용자 EMR 접근권한 확인' },
  { id: 'usage', label: '용법조회' },
  { id: 'unauth', label: '미인증기록' },
  { id: 'caution', label: 'Caution 관리' },
  { id: 'allergy', label: '알레르기 관리' },
  { id: 'chk', label: 'Checklist' },
  { id: 'dose', label: '투약용량계산식' },
  { id: 'fee', label: '수가정보조회' },
  { id: 'narcq', label: '환자별 마약처방조회' },
  { id: 'guide', label: '복약지도서' },
  { id: 'dietmgt', label: '식사발행' },
  { id: 'mealq', label: '식사내역조회' },
  { id: 'rules', label: '규정집' },
  { id: 'proc', label: '간호과정' },
  { id: 'bloodmg', label: '혈액관리' },
  { id: 'memohist', label: '간호메모 이력조회' },
  { id: 'wl:work', label: '간호단위 WORKLIST' },
  { id: 'wl:proc', label: '처치종류별 환자관리' },
  { id: 'wl:round', label: 'Rounding Note' },
  { id: 'wl:ulcer', label: '욕창환자 관리리스트' },
  { id: 'wl:cls', label: '환자분류' },
];

// 아직 만들지 않은 메뉴: 실제 화면과 같은 위치에 흐리게 보이고 누를 수 없다
// 내용이 작은 창은 화면 가득 채우지 않고 알맞은 크기로 연다
const SMALLW: Record<string, [number, number]> = { mealq: [760, 460], rules: [1000, 640], bloodmg: [1120, 560], body: [900, 480], dna: [1000, 560], psum: [980, 620], timeout: [760, 520], cprrec: [900, 560], dose: [760, 300], chk: [620, 400], caution: [760, 440], allergy: [760, 440], fee: [860, 520], narcq: [860, 480], guide: [860, 780], usage: [900, 560], docmemo: [680, 500], bst: [1020, 640], miss: [1100, 680], tfn: [1100, 760], prn: [1020, 640], imgrsv: [1100, 640], hist: [1100, 640], cert: [1180, 720], cmnstat: [1200, 600], opdrsv: [1100, 520], opdcal: [1200, 720], unauthw: [1000, 600] };
const STUBS: { id: string; label: string }[] = [
  { id: 'hist', label: '수진/수술/수혈/전과전동이력' }, { id: 's:hh', label: '가정간호의뢰환자조회' }, { id: 's:opsch', label: '수술스케줄조회' },
  { id: 's:rsv', label: '예약검사처방조회' }, { id: 's:vac', label: '통합예방접종표 관리' }, { id: 's:guide', label: '안내용환자조회' }, { id: 's:ptsch', label: '환자검색조회' },
  { id: 's:ptcnd', label: '환자조회 조건설정' }, { id: 's:hbv', label: 'B형수직감염 환자조회' }, { id: 's:pathq', label: '병리검사 진행사항' }, { id: 'cert', label: '제증명서 작성/조회' },
  { id: 's:ref1', label: '진료협력센터 심평원 의뢰서' }, { id: 's:ref2', label: '진료협력센터 진료정보교류 의뢰서' }, { id: 's:ref3', label: '진료협력센터 진료정보교류 의뢰서(기간별)' }, { id: 's:dtl', label: 'DAILY TOTAL LAB(병동)' },
  { id: 's:labcd', label: '검사코드정보조회' }, { id: 's:drugs', label: '의약품집' }, { id: 's:abbr', label: '표준/금기약어' }, { id: 's:dmg', label: '약품파손발생보고조회' }, { id: 's:norcv', label: '약품미수령요청조회' },
  { id: 's:chemo', label: '항암제 투여환자 조회' }, { id: 's:dxpt', label: '상병별 환자조회' }, { id: 's:dpmv', label: '진료과별 전입전출 조회' }, { id: 's:roomst', label: '병동별 병실현황 조회' },
  { id: 'imgrsv', label: '병동별 영상검사 예약환자조회' }, { id: 's:round2', label: '회진시간표' }, { id: 'prn', label: "PRN 가능 처방 목록" }, { id: 's:imgcp', label: '영상복사 조회' },
  { id: 's:init2', label: '간호초기평가(신생아)' }, { id: 's:move', label: '전동기록지' }, { id: 'body', label: '신체계측' }, { id: 'bstw', label: 'BST기록(병동일괄)' },
  { id: 's:poct', label: 'POCT 검사결과입력' }, { id: 'tfn', label: '수혈기록' }, { id: 's:preop', label: '수술 전 처치 및 간호상태 확인표' }, { id: 's:cpr', label: 'CPR 기록' },
  { id: 'miss', label: '간호기록미비현황' }, { id: 's:emr', label: 'EMR서식기록작성' },
  { id: 's:matpub', label: '처치재료 발행 현황' }, { id: 's:rxuse', label: '처방성 물품 사용현황조회' }, { id: 's:rxq', label: '처방조회' },
  { id: 's:rxpt', label: '처방별시행환자조회' }, { id: 's:inj', label: '주사처방현황조회' }, { id: 's:retchk', label: '간호반납확인' }, { id: 's:pillid', label: '약품식별 의뢰/조회' },
{ id: 's:path', label: '병리검사 바코드 출력' }, { id: 's:bchk', label: '병동일괄채혈(간호)' },
  { id: 's:sched', label: '일정관리' }, { id: 'dna', label: '간호활동(Daily Nursing Activity)' },
  { id: 's:rev', label: '심사요청' }, { id: 's:wprint', label: '병동일괄출력' },
  { id: 'cmnstat', label: '공통업무지원 의뢰현황' }, { id: 'opdrsv', label: '외래검사예약현황(환자별)' }, { id: 'opdcal', label: '외래예약/조회' }, { id: 'unauthw', label: '미인증기록 관리' },
  { id: 's:team', label: '병실팀관리' },
  { id: 's:rxlabel', label: '투약라벨' }, { id: 's:admplan', label: '입원예정환자조회' }, { id: 's:rep', label: '근무보고(병동)' }, { id: 's:acrd', label: '인증평가 항목조회' }, { id: 's:subn', label: '대체간호사 근무일지' },
  { id: 's:img', label: '이미지 등록 및 조회' }, { id: 's:smsx', label: 'SMS 예문관리' }, { id: 's:sms', label: 'SMS 전송' }, { id: 's:dmg2', label: '약품파손발생보고(공통)' },
  { id: 's:wsel', label: '병동환자선택' }, { id: 's:emrpt', label: 'EMR환자조회' }, { id: 's:hhsel', label: '가정간호환자선택' }, { id: 's:visit', label: '병동 방문자 관리' }, { id: 's:covid', label: '코로나19 검사의뢰서' },
  { id: 's:emrreq', label: 'EMR 열람신청' }, { id: 's:emredit', label: 'EMR(간호기록)수정/삭제신청' }, { id: 's:cert2', label: '인증서관리' }, { id: 's:emrv', label: 'EMR통합뷰' },

];

const GROUPS: Record<string, { label: string; kids: [string, string][] }> = {
  'g:bst': { label: 'BST 기록', kids: [['bst', '개별'], ['bstw', '병동 일괄']] },
  'g:body': { label: '신체계측', kids: [['body', '개별'], ['bulk', '일괄 입력']] },
  'g:cmn': { label: '업무 의뢰', kids: [['cmnreq', '의뢰'], ['cmnstat', '현황']] },
};
const CATS: { name: string; items: string[] }[] = [
  { name: '최근사용', items: [] },
  { name: '환자', items: ['sticker', 'wardpt', '-', 'patinfo', 'hist', 'adm', 'allergy', 'caution', '-', 'edu', 'cert', 'imgrsv'] },
  { name: '관찰 및 기록', items: ['flowsheet', 'vitals', 'g:bst', 'tfn', 'g:body', '-', 'notes', 'care', 'nurseinfo', 'dcplan', 'nact', 'lnq', '-', 'asmt', 'bloodmg', 'mealq', '-', 'labres', 'futsch', 'miss', 'unauth', 'chk'] },
  { name: '투약 및 처치', items: ['mat', 'matret', 'ret', '-', 'medrec', 'dose', 'rxcmp', 'prn', 'druginfo', 'guide', '-', 'narcmg', 'narcq'] },
  { name: '소통 및 인계', items: ['handoff', 'handover', '-', 'comm', 'docreq', 'g:cmn', 'docmemo', 'memohist', '-', 'consult', 'staff', 'dir'] },
  { name: '병동 업무', items: ['todo', 'usage', 'dna', 'dietmgt', '-', 'wl:proc', 'wl:work', 'wl:round', 'wl:ulcer', 'wl:cls'] },
  { name: '예약 및 퇴원', items: ['opdcal', 'opdrsv', 'discharge'] },
  { name: '참고', items: ['proc', 'rules', '-', 'unauthw', 'emracc'] },
];

const ORG = buildDirectory();

const pad = (n: number) => String(n).padStart(2, '0');
// 간호메모, 간호의사소통 기록 지침(2025.2) 분류
const DOC_CATS = ['진료', '식이', '상처관리/적용기구', '환자정보', '검사', '기타'];
const NUR_CATS = COMM_CATS;
const NFG: { g: string; guide: string; subs: { s: string; items: string[] }[] }[] = [
  { g: '욕창예방 및 관리', guide: 'Braden Scale로 욕창 위험을 평가하고 고위험군은 2시간마다 체위변경 후 피부 상태를 확인해 기록합니다.', subs: [
    { s: '욕창위험평가도구(성인)', items: ['욕창 평가 사유', '욕창위험 평가도구(Braden)'] },
    { s: '평가 및 관리활동', items: ['Coccyx', 'Buttock (Rt)', 'Buttock (Lt)', 'Back', 'Occipital', 'Heel (Rt)', 'Heel (Lt)', 'Malleolus (Rt)', 'Malleolus (Lt)'] },
  ] },
  { g: '낙상예방 및 관리', guide: '입원 시 및 상태 변화 시 낙상위험도를 평가하고, 고위험군은 낙상 예방 중재를 시행한 뒤 해당 시간 칸에 기록합니다.', subs: [
    { s: '낙상위험평가', items: ['제외대상(고위험중재 대상)', '낙상 평가 사유', '낙상위험 평가도구(Morse)'] },
    { s: '낙상예방 표준간호중재', items: ['환경 및 시설 관리', '낙상에 대한 직원들의 정보 공유', '환자, 보호자에게 낙상 예방교육', '수면 전 배뇨 확인 및 화장실 다녀오기', '의식이 불안정한 환자는 보호자 상주', '신체보호대 적용(의사 order 시)', '환자 이송 시 기능원에게 낙상 주의사항 설명'] },
    { s: '낙상예방 고위험간호중재(성인)', items: ['고위험간호중재(성인)'] },
    { s: '낙상예방 고위험간호중재(소아)', items: ['고위험간호중재(소아)'] },
    { s: '낙상재평가 미시행사유', items: ['낙상재평가 미시행 사유'] },
  ] },
  { g: '신체보호대 관리', guide: '의사 처방에 따라 신체보호대를 적용하고, 적용 중에는 적용 부위와 환자 반응을 관찰해 손상을 예방합니다.', subs: [
    { s: '신체보호대 관리', items: ['적용부위 관찰', '신체보호대 적용', '환자반응 사정', '손상예방'] },
  ] },
  { g: '수술/시술 후 환자사정', guide: '수술 또는 시술 후 환자 상태를 사정하여 해당 시간 칸에 기록합니다.', subs: [
    { s: '시술 후', items: ['시술 후 환자사정'] },
    { s: '수술 후', items: ['수술 후 환자사정'] },
  ] },
  { g: 'Line&Tube 관련사정', guide: '삽입된 라인과 튜브, 배액관의 고정 상태와 개방성, 삽입 부위를 확인하고 투석과 가스치료 내용을 기록합니다.', subs: [
    { s: '튜브 관리', items: ['튜브 종류', '고정 상태 확인', '삽입 부위 피부 확인', '개방성 확인'] },
    { s: '배액 확인', items: ['배액 양상', '배액량(mL)', '배액관 비움'] },
    { s: '투석', items: ['HD'] },
    { s: '가스치료', items: ['Oxygen Tx', 'Device (O2)', 'FiO2 (%)', 'O2 유량 (L/min)'] },
  ] },
  { g: '통증관리', guide: 'NRS(0~10)로 통증을 평가하고 중재 후 재평가 결과를 기록합니다.', subs: [
    { s: '통증평가', items: ['통증 평가 사유', '통증유무', '통증 시작시기', '통증강도(척도)', '통증위치', '통증강도(점수)', '통증양상'] },
    { s: '통증완화중재', items: ['비약물요법', '약물요법'] },
  ] },
  { g: '감염관리', guide: '격리 대상 환자는 격리 종류에 맞는 표지, 보호구, 환경관리를 시행하고 환자, 보호자 교육 후 기록합니다.', subs: [
    { s: '격리 및 예방', items: ['격리 종류', '격리 표지 부착', '개인보호구 착용 확인', '손위생 교육', '환경 소독'] },
  ] },
];
// 서명은 성만 보여 주고, 마우스를 올리면 이름 전체가 뜬다
function Sig({ v }: { v: string }) {
  const j = v.indexOf('/');
  if (j < 0) return <>{v}</>;
  const name = v.slice(j + 1).replace(/^시스템\s*/, '').trim();
  return <span title={name}>{v.slice(0, j)}/{Array.from(name)[0] || ''}</span>;
}
const hm = () => { const d = vnow(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const dutyNow = () => { const h = vnow().getHours(); return h >= 6 && h < 14 ? 'D' : h >= 14 && h < 22 ? 'E' : 'N'; };
const HIGH = /(insulin|lantus|novorapid|novomix|fiasp|pine inj|인슐린|heparin|헤파린|potassium|kcl|칼륨|morphine|모르핀|fentanyl|펜타닐|midazolam|미다졸람|항암|digoxin|디곡신|warfarin|와파린|propofol|ketamine|마약)/i;
// 병실 기준 담당 팀: 1~3호실 1팀, 4호실 이후 2팀
const PBAR = '<div class="pbar" style="position:sticky;top:0;background:#f3f6fa;border-bottom:1px solid #ccd;padding:8px 12px"><style>@media print{.pbar{display:none}}</style><button onclick="window.print()" style="font:inherit;padding:6px 16px;border:1px solid #1d4e89;background:#1d4e89;color:#fff;border-radius:4px;cursor:pointer">인쇄</button></div>';
const teamOf = (bed: string | null) => ((Number((bed || '').split('-')[0]) || 0) % 100 <= 3 ? '1팀' : '2팀');
const SUBS = ['먹는약', '주사약', '기타', 'PRN'];
const subOf = (r: Row) => (r.pri === 'PRN' ? 3 : /주사|IV|IM|SC|inj/i.test(`${r.route || ''}`) ? 1 : /PO|경구/i.test(r.route || '') ? 0 : 2);
export { slotsOf, timesFor, group } from '../ordday';
export type { Item, Groups } from '../ordday';

// 수술, 시술, 검사 예정마다 필요한 준비 항목. 해당 없으면 비어 있다.
type CkGroup = { title: string; items: string[] };
function checklist(d: ChartData): CkGroup[] {
  const today = vnow();
  const ymd = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  // 수술, 시술, 침습적 검사 "전" 준비가 필요한 것만 대상으로 한다 (이미 끝난 수술, 수술 후 관찰, 간호는 제외)
  const NOT = /수술\s*후|술\s*후|후\s|관찰|dressing|드레싱|보행|교육|POD|재료|상처|배액|조기|f\/u|추적/i;
  const src: [string, string][] = [
    ...d.sched.filter(r => r.st !== '완료' && r.st !== '취소').map((r): [string, string] => [r.kind || '', r.name || '']),
    ...d.surgery.filter(r => r.name && (r.date || '').slice(0, 10) >= ymd).map((r): [string, string] => ['수술', r.name || '']),
    ...d.orders.filter(r => r.kind !== 'sec' && r.kind !== 'memo' && r.pri !== 'D/C' && r.name && r.st !== '완료' && r.st !== '집계완료' && r.st !== '취소' && !Object.keys(r).some(k => /^t\d+$/.test(k) && r[k])).map((r): [string, string] => ['', r.name || '']),
  ];
  const out: CkGroup[] = [];
  const seen = new Set<string>();
  src.forEach(([kind, name]) => {
    if (!name.trim() || NOT.test(name)) return;
    const t = `${kind} ${name}`;
    let items: string[] = [];
    let label = '';
    if (/수술|시술|관상동맥|PCI|angioplasty/i.test(t)) { items = ['금식', '동의서', '보호자', '수술, 시술 부위 확인', '장신구, 틀니 제거']; label = /시술/.test(t) && !/수술/.test(t) ? '시술' : '수술'; }
    else if (/내시경|endoscop|colonoscop|EGD/i.test(t)) { items = ['금식', '동의서', '장 정결 확인']; label = '침습 검사'; }
    else if (/생검|biopsy|천자|paracentesis|thoracentesis|조영술|angiograph/i.test(t)) { items = ['금식', '동의서', '조영제 알러지 확인']; label = '침습 검사'; }
    else if (/수혈|transfusion|PRBC/i.test(t) && !/cross|matching|type/i.test(t)) { items = ['동의서', '혈액 준비 확인']; label = '수혈'; }
    if (!items.length) return;
    const title = `${label}, ${name.trim()}`;
    if (seen.has(title)) return;
    seen.add(title);
    out.push({ title, items });
  });
  return out;
}

export type Todo = { time: string; label: string; name: string; detail: string; state: '완료' | '지연' | '예정'; it: Item; nth: number; first: boolean };
function todoOf(g: Groups, duty: string, isToday: boolean): Todo[] {
  const out: Todo[] = [];
  const add = (arr: Item[], kind: 'med' | 'base' | 'lab', label: string) => arr.forEach(it => {
    if (it.r.pri === 'D/C' || it.r.st === '취소') return;
    const times = timesFor(it.r, kind);
    const nDone = kind === 'lab' ? (it.r.st === '완료' || it.r.st === '집계완료' ? times.length : 0) : slotsOf(it.r).length;
    const h0 = Number(hm().slice(0, 2));
    const from = duty === 'D' ? 6 : duty === 'E' ? 14 : 22;
    times.forEach((t, k) => {
      const done = k < nDone;
      const th = Number(t.slice(0, 2));
      const inDuty = duty === 'N' ? (th >= 22 || th < 6) : (th >= from && th < from + 8);
      if (kind !== 'med' && !done && isToday && !inDuty) return;
      void h0;
      const late = !done && isToday && t < hm() && (Number(hm().slice(0, 2)) * 60 + Number(hm().slice(3)) - (Number(t.slice(0, 2)) * 60 + Number(t.slice(3)))) > 60;
      out.push({ time: t, label, name: it.r.name || '', detail: [it.r.dose && `${it.r.dose}${it.r.unit || ''}`, it.r.route].filter(Boolean).join(', '), state: done ? '완료' : late ? '지연' : '예정', it, nth: k, first: k === nDone });
    });
  });
  add(g.med, 'med', '투약');
  add(g.base, 'base', '간호');
  add(g.lab, 'lab', '검사');
  out.sort((a, b) => a.time.localeCompare(b.time));
  return out;
}


type Dot = { v: 'front' | 'back'; x: number; y: number; c: string; t: string; li?: number };
// 좌표는 신체 그림 이미지(앞면 224×480) 픽셀 기준: 실제 실루엣을 측정해 정했다.
// 앞면에서는 환자의 오른쪽(Rt.)이 화면 왼쪽, 뒷면은 좌우가 반대라 가운데(112)를 기준으로 뒤집는다.
function bodyPlace(kind: string, site: string): { v: 'front' | 'back'; x: number; y: number } {
  const t = `${kind} ${site}`;
  const R = /우|rt|right/i.test(site), L = /좌|lt|left/i.test(site);
  const back = /천골|엉덩|sacr|둔|회음|(?<!손)등|배면|견갑|후두|뒤꿈치|발뒤꿈|heel|back|occip/i.test(t) && !/foley|도뇨|요도/i.test(t);
  const sx = (x: number) => (back ? 223 - x : x);
  const side = (r: number, l: number, mid: number) => (R ? r : L ? l : mid);
  const at = (x: number, y: number) => ({ v: back ? ('back' as const) : ('front' as const), x: sx(x), y });
  if (/foley|도뇨|요도|방광|urethra|bladder/i.test(t)) return at(112, 264);
  if (/l-tube|ng tube|비위관|경관|nasogastric|위관/i.test(t)) return at(112, 54);
  if (/t-cannula|tracheo|기관/i.test(t)) return at(112, 84);
  if (/chest tube|흉관/i.test(t)) return at(side(86, 138, 112), 160);
  if (/후두|occip/i.test(t)) return at(112, 34);
  if (/두|머리|head|비강|코|얼굴/i.test(t)) return at(112, 40);
  if (/central|c-line|중심정맥|picc|port|쇄골|경부|목|jugular|subclav/i.test(t)) return at(side(92, 132, 112), 98);
  if (/천골|sacr|엉덩|둔/i.test(t)) return at(112, 258);
  if (/회음/i.test(t)) return at(112, 284);
  if (/견갑/i.test(t)) return at(side(92, 132, 112), 130);
  if (/(?<!손)등|배면|back/i.test(t)) return at(112, 165);
  if (/흉|가슴|chest/i.test(t)) return at(side(92, 132, 112), 145);
  if (/복|abd|jp|drain|배액|위루|장루|stoma|배꼽/i.test(t)) return at(side(98, 126, 112), /하복|suprapubic|치골/i.test(t) ? 238 : /상복|epigas|명치/i.test(t) ? 190 : 214);
  if (/손|수부|hand|손목|wrist/i.test(t)) return at(side(28, 196, 28), 268);
  if (/전완|팔|상지|arm|iv|정맥|말초|peripheral|a-line|동맥|주관절/i.test(t)) return at(side(48, 176, 48), 205);
  if (/뒤꿈치|발뒤꿈|heel/i.test(t)) return at(side(75, 160, 75), 456);
  if (/발|foot|족/i.test(t)) return at(side(75, 160, 75), 458);
  if (/무릎|knee/i.test(t)) return at(side(86, 147, 86), 395);
  if (/대퇴|허벅|thigh/i.test(t)) return at(side(89, 142, 89), 335);
  if (/다리|하지|종아리|leg|calf/i.test(t)) return at(side(87, 147, 87), 430);
  return at(side(98, 126, 112), 214);
}
const lr = (x: string) => x.replace(/우측\s*/g, 'Rt. ').replace(/좌측\s*/g, 'Lt. ').replace(/양측\s*/g, 'Both ');
export function bodyDots(data: ChartData): Dot[] {
  const dots: Dot[] = [];
  data.wounds.forEach(w => { if (w.site) dots.push({ ...bodyPlace(w.kind || '', w.site), c: '#d97706', t: `${w.kind || '상처'} ${lr(w.site)}` }); });
  data.lines.forEach((l, li) => { if (l.st !== '제거' && (l.site || l.kind)) dots.push({ ...bodyPlace(l.kind || '', l.site || ''), c: '#2563eb', t: `${l.kind || '라인'} ${lr(l.site || '')}${l.ins ? `, 삽입 ${l.ins}` : ''}${l.chg ? `, 교환 ${l.chg}` : ''}`, li }); });
  return dots;
}
// 왼쪽이 뒷면, 오른쪽이 앞면
function BodyFig({ dots, width, onDot, sel }: { dots: Dot[]; width: number; onDot?: (d: Dot, k: number) => void; sel?: number }) {
  return (
    <svg viewBox="0 0 450 480" width={width} aria-label="환자 현황 신체">
      <rect x="0" y="0" width="450" height="480" rx="8" fill="#fff" />
      <image href="/ehr/body-back.png" x="2" y="0" width="218" height="480" />
      <image href="/ehr/body-front.png" x="226" y="0" width="224" height="480" />
      <text x="110" y="476" textAnchor="middle" fontSize="14" fill="#64748b">뒤</text>
      <text x="338" y="476" textAnchor="middle" fontSize="14" fill="#64748b">앞</text>
      {dots.map((d, k) => <circle key={k} cx={(d.v === 'back' ? 2 : 226) + d.x} cy={d.y} r="11" fill={d.c} stroke={sel === k ? '#0f172a' : '#fff'} strokeWidth={sel === k ? 3.5 : 2.5} style={onDot ? { cursor: 'pointer' } : undefined} onClick={() => onDot?.(d, k)}><title>{d.t}</title></circle>)}
    </svg>
  );
}

export default function EhrNurse({
  data, setData, userName: userNameRaw, roster, caseId, win, onOpen, onClose, drawer, nav, actions, onChart, onLabel, procNode, noteAi,
}: {
  procNode?: ReactNode;
  noteAi?: boolean;
  data: ChartData;
  setData: Dispatch<SetStateAction<ChartData>>;
  userName: string;
  roster: Roster[];
  caseId: string;
  win: string | null;
  onOpen: (id: string) => void;
  onClose: () => void;
  drawer: ReactNode;
  nav?: ReactNode;
  actions?: { label: string; run: () => void; disabled?: boolean }[];
  onChart: () => void;
  onLabel: () => void;
}) {
  const router = useRouter();
  const userName = userNameRaw.replace(/^시스템\s*/, '');
  const i = data.info;
  const skillMode = i.mode === 'skill';
  const SMP: typeof SAMPLES = skillMode ? [] : SAMPLES; // 핵심술기 EHR은 자율 EHR 환자와 섞이지 않는다
  const [date, setDate] = useState(() => { const t = vnow(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; });
  const [ward, setWard] = useState(i.ward || '');
  const [maxed, setMaxed] = useState(false);
  useEffect(() => { if (procNode) openMenu('proc'); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { const w0 = sessionStorage.getItem('nw.openWin'); if (w0) { sessionStorage.removeItem('nw.openWin'); openMenu(w0); } } catch { /* 저장 불가 */ } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { if (caseId && !skillMode) localStorage.setItem('ehr.lastPt', String(caseId)); } catch { /* 저장 불가 */ } }, [caseId]);
  const [team, setTeam] = useState(() => teamOf(i.bed || ''));
  const [dmsg, setDmsg] = useState('');
  const [duty, setDuty] = useState(dutyNow());
  // 격리 대상 환자를 열면 감염병 안내사항 경고창을 한 번 보여 준다
  const isoName = i.iso && !/^(없음|해당 없음|무|-)$/.test(i.iso.trim()) ? i.iso : '';
  const [isoOpen, setIsoOpen] = useState(false);
  const [bodyOpen, setBodyOpen] = useState(true);
  const PCARDS: [string, string][] = [['body', '기본 신체사항 및 활력징후'], ['addr', '주소 및 연락처'], ['docmemo', '진료메모'], ['nurcomm', '간호 의사소통']];
  const [pcOn, setPcOn] = useState<Record<string, boolean>>({ body: true, addr: true, docmemo: true, nurcomm: true });
  const [pcDlg, setPcDlg] = useState<Record<string, boolean> | null>(null);
  useEffect(() => { try { const j = localStorage.getItem('ns.pcards'); if (j) setPcOn(o => ({ ...o, ...JSON.parse(j) })); } catch { /* 읽기 불가 */ } }, []);
  const pcSave = (v: Record<string, boolean>) => { setPcOn(v); try { localStorage.setItem('ns.pcards', JSON.stringify(v)); } catch { /* 저장 불가 */ } };
  useEffect(() => {
    if (!isoName) { setIsoOpen(false); return; }
    try { setIsoOpen(sessionStorage.getItem(`ehr.iso.${caseId}`) !== isoName); } catch { setIsoOpen(true); }
  }, [caseId, isoName]);
  const isoOk = () => { try { sessionStorage.setItem(`ehr.iso.${caseId}`, isoName); } catch { /* 저장 불가 */ } setIsoOpen(false); };
  const [q, setQ] = useState('');
  const [qMsg, setQMsg] = useState('');
  const [opening, setOpening] = useState(false);
  useEffect(() => { setOpening(false); }, [caseId]);
  const [cmp, setCmp] = useState(false);
  const [msg, setMsg] = useState('');
  const [dq, setDq] = useState('');
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [chk, setChk] = useState<Item | null>(null);
  const [cert, setCert] = useState<{ idx: number; key: string } | null>(null);
  const [c5, setC5] = useState<Record<string, boolean>>({ g2: true, g3: true });
  const [dbl, setDbl] = useState('');
  const [pt, setPt] = useState('');
  const [doseAt, setDoseAt] = useState('');
  const [hold, setHold] = useState<string | null>(null);
  const [holdNote, setHoldNote] = useState('');
  const todayStr = (() => { const t = vnow(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; })();
  const live = date === (i.slotDay || todayStr);
  const vo = useMemo(() => viewOrders(data, date, todayStr), [data, date, todayStr]);
  const g = useMemo(() => group(vo), [vo]);
  const ordNotes = [...g.base, ...g.med, ...g.prn, ...g.lab].flatMap(it => it.notes).filter(n => n.replace('※', '').trim());
  // 날이 바뀌면(가상 시계 포함) 지난 날의 수행 도장을 기록으로 옮기고 새 날을 비운다
  useEffect(() => { if (i.slotDay && i.slotDay < todayStr) setData(d => rollover(d, todayStr)); }, [todayStr, i.slotDay]); // eslint-disable-line react-hooks/exhaustive-deps
  const wards = Array.from(new Set([...WARDS.map(w => w.name), ...roster.map(r => r.ward).filter((w): w is string => !!w && w !== '외래' && w !== '응급실'), ...(i.ward ? [i.ward] : [])]));
  const list = roster.filter(r => r.ward === ward && (team === '전체' || teamOf(r.bed) === team)).sort((a, b) => (a.bed || '').localeCompare(b.bed || '', 'ko', { numeric: true }));
  const panelRows: { key: string; id: string; ptNo: string; bed: string; name: string; doctor: string; on: boolean }[] = [
    ...list.map(r => ({ key: r.id, id: r.id, ptNo: r.ptNo || '', bed: r.bed || '', name: r.name || '', doctor: r.doctor || '', on: r.name === i.name && r.ptNo === i.ptNo })),
    ...SMP.filter(sp => { const x = sp.data.info; return x.ward === ward && !roster.some(r => r.ptNo === x.ptNo) && (team === '전체' || teamOf(x.bed || '') === team); })
      .map(sp => ({ key: `s${sp.key}`, id: '', ptNo: sp.data.info.ptNo || '', bed: sp.data.info.bed || '', name: sp.data.info.name || '', doctor: sp.data.info.doctor || '', on: false })),
  ].sort((a, b) => a.bed.localeCompare(b.bed, 'ko', { numeric: true }));
  const flags = Array.from(new Set([...data.acu.map(r => r.risk), ...data.risk.filter(r => /고위험/.test(r.level || '')).map(r => (r.kind || '').split('(')[0])].filter(Boolean)));
  const bulkPts: BulkPt[] = [
    ...list.map(r => ({ self: r.ptNo === i.ptNo, key: r.id, bed: r.bed || '', name: r.name || '', ageSex: r.ageSex || '', id: r.id, make: () => ({ title: '', subject: null, data: {} }) })),
    ...SMP.filter(sp => {
      const x = sp.data.info;
      return x.ward === ward && !roster.some(r => r.ptNo === x.ptNo) && (team === '전체' || teamOf(x.bed || '') === team);
    }).map(sp => ({ key: sp.key, bed: sp.data.info.bed || '', name: sp.data.info.name || '', ageSex: sp.data.info.ageSex || '', make: () => ({ title: sp.title, subject: sp.subject, data: shiftChart(migrate(sp.data)) }) })),
  ].sort((a, b) => a.bed.localeCompare(b.bed, 'ko', { numeric: true }));
  const shift = (n: number) => {
    const [y, m, d0] = date.split('-').map(Number);
    if (!y) return;
    const t = new Date(y, m - 1, d0 + n);
    setDate(`${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`);
  };
  const [adate, setAdate] = useState(date);
  const shiftA = (n: number) => {
    const [y, m, d0] = adate.split('-').map(Number);
    if (!y) return;
    const t = new Date(y, m - 1, d0 + n);
    setAdate(`${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`);
  };
  const admRows = (adm: boolean) => {
    const rows: Roster[] = [...roster];
    const have = new Set(roster.map(r => r.ptNo));
    SMP.forEach(sp => {
      const x = sp.data.info;
      if (!x.ward || x.ward === '외래' || x.ward === '응급실' || have.has(x.ptNo || '')) return;
      rows.push({ id: '', ward: x.ward, bed: x.bed || '', name: x.name || '', ageSex: x.ageSex || '', ptNo: x.ptNo || '', doctor: x.doctor || '', admit: x.admit, disDate: x.disDate });
    });
    return rows.filter(r => (adm ? (r.admit || '') : (r.disDate || '')).slice(0, 10) === adate);
  };
  const [wpDept, setWpDept] = useState('');
  const [wpWard, setWpWard] = useState('');
  const [wpFlt, setWpFlt] = useState<'' | 'star' | 'op' | 'iso'>('');
  const [wpStar, setWpStar] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('nw.star') || '[]'); } catch { return []; } });
  const toggleStar = (no: string) => setWpStar(a => { const n = a.includes(no) ? a.filter(x => x !== no) : [...a, no]; try { localStorage.setItem('nw.star', JSON.stringify(n)); } catch {} return n; });
  const wpRowsF = () => {
    const wd = wpWard || ward;
    type WR = { bed: string; ptNo: string; name: string; sa: string; admit: string; op: string; dept: string; doctor: string; att: string; dx: string; memo: string; iso: boolean };
    const mk = (d: ChartData | null, r: Roster | null): WR => {
      const x = d?.info || {};
      const dxr = d?.dxcode.find(y => y.kind === '주상병' && y.name);
      const pm = (d?.memos || []).filter(m => m.type === '진료메모').slice(-1)[0];
      return { bed: x.bed || r?.bed || '', ptNo: x.ptNo || r?.ptNo || '', name: x.name || r?.name || '', sa: (x.ageSex || r?.ageSex || '').replace('/', '/'), admit: dd(x.admit || r?.admit || ''), op: dd(d?.surgery?.[0]?.date), dept: x.dept || '', doctor: x.doctor || r?.doctor || '', att: x.attending || '', dx: dxr?.name || x.dx || '', memo: pm?.text || '', iso: !!x.iso && !/^(없음|무|-)$/.test(x.iso) };
    };
    const rows: WR[] = [];
    const have = new Set<string>();
    roster.filter(r => r.ward === wd).forEach(r => { have.add(r.ptNo || ''); rows.push(r.ptNo === i.ptNo ? mk(data, r) : mk((() => { const sp = SMP.find(z => z.data.info.ptNo === r.ptNo); return sp ? migrate(sp.data) : null; })(), r)); });
    SMP.forEach(sp => { if (sp.data.info.ward === wd && !have.has(sp.data.info.ptNo || '')) rows.push(mk(migrate(sp.data), null)); });
    return rows.filter(r => !wpDept || r.dept === wpDept).filter(r => wpFlt === 'star' ? wpStar.includes(r.ptNo) : wpFlt === 'op' ? !!r.op : wpFlt === 'iso' ? r.iso : true).sort((a, b) => a.bed.localeCompare(b.bed, 'ko', { numeric: true }));
  };
  const visit = i.ward === '외래' || i.ward === '응급실';
  const dd = (v?: string) => (v || '').slice(0, 10);
  const vToday = (() => { const t = vnow(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; })();
  useEffect(() => { setDate(vToday); }, [vToday]);
  const dayN = (from?: string) => {
    const f = dd(from);
    if (!f) return '';
    const n = Math.round((new Date(vToday).getTime() - new Date(f).getTime()) / 86400000) + 1;
    return n > 0 ? `${n}일째` : '';
  };
  const podN = (from?: string) => {
    const f = dd(from);
    if (!f) return '';
    const n = Math.round((new Date(vToday).getTime() - new Date(f).getTime()) / 86400000);
    return n > 0 ? `POD#${n}` : n === 0 ? '수술당일' : `D-${-n}`;
  };
  const dxMain = data.dxcode.find(r => r.kind === '주상병' && r.name);
  const [chip, setChip] = useState('');
  const [pmOpen, setPmOpen] = useState(false);
  const [actOn, setActOn] = useState(false);
  const [actH, setActH] = useState(0); // 간호활동 창 높이(px), 위쪽 경계를 끌어 조절
  const [actCtx, setActCtx] = useState<{ x: number; y: number } | null>(null);
  // 화면 틀이 창 높이에 딱 맞도록 틀 위쪽 위치를 잰다. 영역별로 따로 스크롤한다
  useEffect(() => {
    const root = document.documentElement;
    const upd = () => {
      const el = document.querySelector('.ns-nu'); if (!el) return;
      const top = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY));
      root.style.setProperty('--ns-top', `${top}px`);
      // 틀이 창에 다 들어가는 크기에서는 페이지 자체 스크롤을 없앤다
      root.style.overflowY = window.innerWidth > 980 && window.innerHeight - top > 470 ? 'hidden' : '';
    };
    upd();
    window.addEventListener('resize', upd);
    const t = setInterval(upd, 800);
    return () => { window.removeEventListener('resize', upd); clearInterval(t); root.style.overflowY = ''; };
  }, []);
  const [cat, setCat] = useState('');
  const [ddSub, setDdSub] = useState<{ key: string; x: number; y: number } | null>(null);
  useEffect(() => { setDdSub(null); }, [cat]);
  const [admW, setAdmW] = useState('');
  const [notifyDraft, setNotifyDraft] = useState('');
  const [orgSel, setOrgSel] = useState('순환기내과');
  const [fold, setFold] = useState<Record<string, boolean>>({ g2: true, g3: true });
  const tg = (k: string) => setFold(f => ({ ...f, [k]: !f[k] }));
  const [mOpen, setMOpen] = useState(0); // 0 닫힘, 1 메뉴, 2 메뉴 > 업무
  const [mq, setMq] = useState('');
  const [figOpen, setFigOpen] = useState(true);
  const [rOpen, setROpen] = useState(true);
  const [win2, setWin2] = useState<string | null>(null);
  const OWN = ['todo', 'psum', 'timeout', 'cprrec', 'care', 'nurseinfo', 'body', 'dna', 'notes', 'patinfo', 'dxhist', 'surghist', 'vacc', 'labres', 'medrec', 'flowsheet', 'overview', 'adm', 'dir', 'bulk', 'staff', 'comm', 'docmemo', 'consult', 'druginfo', 'wardpt', 'docreq', 'vitals', 'bst', 'bstw', 'miss', 'tfn', 'prn', 'imgrsv', 'hist', 'cert', 'cmnstat', 'opdrsv', 'opdcal', 'unauthw', 'mat', 'nact', 'qr', 'rxcmp', 'futsch', 'sticker', 'cmnreq', 'dcplan', 'matret', 'edu', 'asmt', 'emracc', 'lnq', 'narcmg', 'usage', 'unauth', 'caution', 'allergy', 'chk', 'dose', 'fee', 'narcq', 'guide', 'dietmgt', 'mealq', 'bloodmg', 'rules', 'proc', 'memohist', 'handoff', 'wl:proc', 'wl:round', 'wl:ulcer', 'wl:cls', 'wl:work'];
  const isOwn = (x: string) => OWN.includes(x) || x.startsWith('grp:');
  const winLabel = (x: string) => (x === 'staff' ? '의료진, Notify' : x.startsWith('grp:') ? `그룹기록, ${x.slice(4)}` : MENUS.find(m => m.id === x)?.label ?? STUBS.find(m => m.id === x)?.label ?? GROUPS[x]?.label ?? x);
  const [drugQ, setDrugQ] = useState('');
  const [dctx, setDctx] = useState<{ x: number; y: number; name: string; idx: number; lab?: boolean; oth?: boolean } | null>(null);
  const [toName, setToName] = useState('');
  const [careHist, setCareHist] = useState(false);
  const [careSel, setCareSel] = useState(0);
  const [dotSel, setDotSel] = useState(-1);
  const [ldlg, setLdlg] = useState<number | null>(null);
  const [lf, setLf] = useState({ ins: '', chg: '' });
  const [vdlg, setVdlg] = useState<{ idx: number } | null>(null);
  const [vf, setVf] = useState({ doc: '', text: '', at: '', rec: '', way: '구두' });
  const [sdlg, setSdlg] = useState<{ idx: number } | null>(null);
  const [sf, setSf] = useState({ hope: '', rsv: '', urg: false });
  const isLab = (r: Row) => !r.dose && !r.route && !/^(check|message)/i.test((r.name || '').trim()) && /CBC|BNP|Chemistry|X-?ray|\bCT\b|MRI|Echo|EKG|ECG|angio|조영|내시경|Sono|culture|U\/A|ABGA|검사|PCR|Troponin|CK-MB|Pro-?BNP/i.test(r.name || '');
  const [ddPos, setDdPos] = useState<{ left: number; top: number } | null>(null);
  useEffect(() => { if (!ddPos) return; const c = (ev?: Event) => { if ((ev?.target as Element | null)?.closest?.('.ns-dd')) return; setCat(''); setMq(''); }; window.addEventListener('scroll', c, true); window.addEventListener('resize', c); return () => { window.removeEventListener('scroll', c, true); window.removeEventListener('resize', c); }; }, [ddPos]);
  const place = (el: HTMLElement) => { const r = el.getBoundingClientRect(); setDdPos({ left: Math.max(4, Math.min(r.left, window.innerWidth - 190)), top: r.bottom + 2 }); };
  const [tabs, setTabs] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [srSeed, setSrSeed] = useState<{ time: string; line: string } | null>(null);
  // 간호과정: EHR 화면에서 기록을 우클릭하면 사정 자료로 가져간다
  const [cm, setCm] = useState<{ x: number; y: number; text: string; src: string; inline?: boolean } | null>(null);
  const [cmMsg, setCmMsg] = useState('');
  const cellText = (el: Element) => { const inp = el.querySelector('input,textarea,select') as HTMLInputElement | null; return ((el as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim() || (inp ? inp.value.trim() : ''); };
  const onCtx = (e: React.MouseEvent) => {
    if (!procNode || data.proc?.phase === 'end') return;
    const t = e.target as HTMLElement;
    if (t.closest('input,textarea,select,.pp,.ns-ccm')) return;
    const sel = (window.getSelection()?.toString() || '').replace(/\s+/g, ' ').trim();
    let text = sel;
    if (!text) {
      const td = t.closest('td,th') as HTMLElement | null;
      const tr = t.closest('tr');
      if (!tr) return;
      if (tr.closest('.ns-fl') && td && td.tagName === 'TD') text = `${cellText(tr.querySelector('th') || td)} ${cellText(td)}`.trim();
      else text = Array.from(tr.children).map(cellText).filter(Boolean).join(' ');
    }
    if (!text) return;
    e.preventDefault();
    const dlg = t.closest('[role=dialog]');
    const wid = dlg?.getAttribute('aria-label');
    setCm({ x: Math.min(e.clientX, window.innerWidth - 190), y: Math.min(e.clientY, window.innerHeight - 160), text: text.slice(0, 300), src: wid ? winLabel(wid) || '' : '처방조회', inline: e.defaultPrevented });
  };
  const editSheet = (fn: (sh: NonNullable<typeof data.proc>['work']) => NonNullable<typeof data.proc>['work']) => setData(d => {
    const pp = d.proc; if (!pp) return d;
    return { ...d, proc: pp.phase === 'rev' && pp.rev ? { ...pp, rev: { ...pp.rev, sheet: fn(pp.rev.sheet) } } : { ...pp, work: fn(pp.work) } };
  });
  const addCite = (to: '주관적' | '객관적' | '진단' | '수행' | '평가') => {
    if (!cm) return;
    const p = data.proc;
    if (!p) return;
    const open = p.phase === 'rev' || p.phase === 'work';
    const planned = p.phase === 'rev' || p.locked;
    if (!open || (to === '주관적' || to === '객관적' || to === '진단' ? p.locked && p.phase === 'work' : !planned)) { setCmMsg(to === '수행' || to === '평가' ? '계획을 제출한 뒤에 추가할 수 있어요' : '지금은 사정을 고칠 수 없어요'); setCm(null); return; }
    const text = cm.text, src = cm.src;
    if (to === '수행') {
      const t = vnow();
      editSheet(sh => ({ ...sh, done: [...sh.done, { time: `${pad(t.getHours())}:${pad(t.getMinutes())}`, text: `${text} (${src})` }].slice(0, 20) }));
    } else if (to === '진단') {
      editSheet(sh => ({ ...sh, dx: { ...sh.dx, rel: `${sh.dx.rel}${sh.dx.rel ? ', ' : ''}${text}`.slice(0, 300) } }));
    } else if (to === '평가') {
      editSheet(sh => ({ ...sh, ev: { ...sh.ev, basis: `${sh.ev.basis}${sh.ev.basis ? '\n' : ''}${src}: ${text}` } }));
    } else {
      let h = 0; const key = src + text; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
      const cite = { id: `c${(h >>> 0).toString(36)}`, src, text, g: to };
      editSheet(sh => (sh.assess.cites.some(x => x.id === cite.id) ? sh : { ...sh, assess: { ...sh.assess, cites: [...sh.assess.cites, cite] } }));
    }
    setCmMsg(to === '수행' ? '수행 기록에 추가함' : to === '진단' ? '관련 요인에 추가함' : to === '평가' ? '평가 근거에 추가함' : '사정에 추가함');
    setCm(null);
  };
  useEffect(() => { if (!cm) return; const f = () => setCm(null); window.addEventListener('click', f); window.addEventListener('scroll', f, true); return () => { window.removeEventListener('click', f); window.removeEventListener('scroll', f, true); }; }, [cm]);
  useEffect(() => { if (!cmMsg) return; const t = setTimeout(() => setCmMsg(''), 1800); return () => clearTimeout(t); }, [cmMsg]);
  const openMenu = (id: string) => {
    if (id === 'todo') { setWin2(null); onClose(); return; } // 대시보드 = 기본창(처방조회), 열린 창은 내려 둔다
    if (id === 'handover') { router.push(`/ehr/handover?ward=${encodeURIComponent(ward)}&team=${encodeURIComponent(team)}`); return; }
    setTabs(t => (t.includes(id) ? t : [...t, id]));
    setRecent(r => [id, ...r.filter(x => x !== id)].slice(0, 8));
    if (win2 === id) setWin2(null);
    if (win !== id) onOpen(id);
  };
  const closeTab = (id: string) => {
    const rest = tabs.filter(x => x !== id);
    setTabs(rest);
    if (win2 === id) setWin2(null);
    if (win === id) { if (rest.length) onOpen(rest[rest.length - 1]); else onClose(); }
  };
  const [mf, setMf] = useState<'all' | 'base' | 'med' | 'lab'>('med');
  const [mhF, setMhF] = useState('');
  const [mhT, setMhT] = useState('');
  const [nfTab, setNfTab] = useState<'memo' | 'lab'>('memo');
  const [rt, setRt] = useState<'meal' | 'sched' | 'cons' | 'appt'>('meal');
  const [fTab, setFTab] = useState<'obs' | 'state' | 'lab' | 'io' | 'resp' | 'civ'>('obs');
  const [fColl, setFColl] = useState<string[]>([]);
  const [fHidOpen, setFHidOpen] = useState<string | null>(null);
  const [fGuide, setFGuide] = useState<string | null>(null);
  const [fHist, setFHist] = useState<string | null>(null);
  const [fScale, setFScale] = useState<{ it: string; d: string; h: string } | null>(null);
  const [fEdit, setFEdit] = useState<{ it: string; d: string; h: string } | null>(null);
  const [fVal, setFVal] = useState('');
  const [fTgt, setFTgt] = useState<{ it: string; lo: string; hi: string } | null>(null);
  const [fTgtMg, setFTgtMg] = useState(false);
  const [grpH, setGrpH] = useState('');
  const [grpI, setGrpI] = useState('');
  const [usageQ, setUsageQ] = useState('');
  const [chkMode, setChkMode] = useState<'set' | 'hist' | ''>('');
  const [fCtx, setFCtx] = useState<{ x: number; y: number; it: string; d: string; h: string } | null>(null);
  const ALLH = Array.from({ length: 24 }, (_, k) => String(k).padStart(2, '0'));
  const [fShift, setFShift] = useState<'all' | 'D' | 'E' | 'N'>('all');
  const FH = fShift === 'D' ? ALLH.slice(7, 15) : fShift === 'E' ? ALLH.slice(15, 23) : fShift === 'N' ? [...ALLH.slice(23), ...ALLH.slice(0, 7)] : ALLH;
  const todayS = (() => { const t = vnow(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; })();
  const addD = (ds: string, n: number) => { const t = new Date(`${ds}T00:00:00`); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
  const [fRange, setFRange] = useState<'all' | '1' | '3' | '7'>('all');
  const [fMet, setFMet] = useState<'bt' | 'bp' | 'hr' | 'rr' | 'spo2'>('bt');
  const [fHide, setFHide] = useState(false);
  const FDAYS = useMemo(() => {
    const a0 = (data.info.admit || '').slice(0, 10);
    let st = /^\d{4}-\d{2}-\d{2}$/.test(a0) ? a0 : addD(todayS, -6);
    if (st < addD(todayS, -13)) st = addD(todayS, -13);
    if (fRange !== 'all' && st < addD(todayS, -(Number(fRange) - 1))) st = addD(todayS, -(Number(fRange) - 1));
    const out: string[] = [];
    for (let x = st; x <= addD(todayS, 1); x = addD(x, 1)) out.push(x);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.info.admit, todayS, fRange]);
  const FCOLS = FDAYS.flatMap(d => FH.map(h => ({ d, h })));
  const flowRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; l: number } | null>(null);
  useEffect(() => {
    if (win !== 'flowsheet') return;
    const el = flowRef.current;
    if (!el) return;
    const k = FCOLS.findIndex(c => c.d === todayS && c.h >= pad(vnow().getHours()));
    el.scrollLeft = Math.max(0, (k < 0 ? FCOLS.length : k) * 52 - el.clientWidth / 2);
  }, [win, win2, fShift, FCOLS.length, todayS]);
  const IN = ['Diet (mL)', '혈액 (mL)', 'IV (mL)', '기타 섭취 (mL)'];
  const OUT = ['소변 (mL)', 'Stool (mL)', 'Hemovac (mL)', 'PCD (mL)', '신경계측정관 (mL)', '기타 배출 (mL)'];
  const CATALOG: { g: string; items: string[]; fixed?: boolean; def: boolean }[] = [
    { g: '활력징후', items: ['체온 (℃)', '수축기혈압', '이완기혈압', '맥박 (회/분)', '호흡 (회/분)', 'SpO2 (%)', 'Early Warning Score'], fixed: true, def: true },
    { g: 'Physical assessment 및 care', items: ['위장계', '비뇨기계', '신경계', 'Seizure', '피부계', '호흡계', 'Ventilator'], def: true },
    { g: '수혈', items: ['수혈 Flow', '혈액종류'], def: false },
    { g: '자세 및 활동', items: ['Activity', '운동', '수면', 'Stimulation'], def: false },
    { g: '섭취배설', items: ['Stool', 'Urine'], def: false },
    { g: '신체계측', items: ['신장 (cm)', '체중 (kg)', '복부둘레 (cm)', '메모'], def: false },
    { g: 'Intake', items: IN, def: true },
    { g: 'Output', items: OUT, def: true },
    { g: '선택 항목', items: ['통증 (NRS)', '혈당 (mg/dL)', 'O2 (L/min)', 'CVP (mmHg)'], def: false },
  ];
  const cfgRow = data.memos.find(m => m.type === 'flowcfg');
  const cfgOn: string[] = cfgRow ? (cfgRow.text || '').split('|').filter(Boolean) : CATALOG.filter(c => c.def).flatMap(c => c.items);
  const itemOn = (it: string) => CATALOG.some(c => c.fixed && c.items.includes(it)) || cfgOn.includes(it);
  const setCfg = (list: string[]) => setData(d => ({ ...d, memos: [...d.memos.filter(m => m.type !== 'flowcfg'), { type: 'flowcfg', text: list.join('|'), author: userName }] }));
  const [fCfg, setFCfg] = useState(false);
  const FG: { g: string; items: string[] }[] = [
    ...CATALOG.map(c => ({ g: c.g, items: c.items.filter(itemOn) })).filter(c => c.items.length > 0),
    ...(cfgOn.some(x => [...IN, ...OUT].includes(x)) ? [{ g: 'I/O Total', items: ['I/O Total (mL)'] }] : []),
  ];
  // IV 수액, 주사는 약마다 한 줄로 보이고, 수행한 시각 칸에 용량(mL)이 나타난다
  const ivOrd = data.orders.filter(o => o.name && o.pri !== 'D/C' && o.st !== '취소' && /^(IV|CIV|IVF|IV-?DRIP)$/i.test((o.route || '').trim()) && /^(ml|cc|l)$/i.test((o.unit || '').trim())).slice(0, 12);
  const ivAt = (name: string, h: string) => {
    const o = ivOrd.find(x => x.name === name); if (!o) return '';
    const ml = /^l$/i.test((o.unit || '').trim()) ? Number(o.dose) * 1000 : Number(o.dose);
    return Object.keys(o).some(k => /^t\d+$/.test(k) && (o[k] || '').slice(0, 2) === h) && ml ? String(ml) : '';
  };
  const IOG: { g: string; items: string[] }[] = [
    { g: 'I/O Total', items: ['Intake 전체 (mL)', 'Output 전체 (mL)', 'Net Balance (mL)'] },
    { g: '신체계측', items: ['체중 (kg)', '복부둘레 (cm)'] },
    { g: 'Output', items: OUT },
    { g: 'Intake', items: [...ivOrd.map(o => `ivd:${o.name}`), ...IN] },
  ];
  const hid = (data.memos.find(m => m.type === 'flowhide')?.text || '').split('|').filter(Boolean);
  const setHid = (list: string[]) => setData(d => ({ ...d, memos: [...d.memos.filter(m => m.type !== 'flowhide'), { type: 'flowhide', text: list.join('|'), author: userName }] }));
  const FLB: Record<string, string> = { 활력징후: 'V/S 및 event', '체온 (℃)': 'BT (℃)', 수축기혈압: 'SBP', 이완기혈압: 'DBP', '맥박 (회/분)': 'PR (/min)', '호흡 (회/분)': 'RR (/min)' };
  const VMAP: Record<string, string> = { '체온 (℃)': 'bt', '맥박 (회/분)': 'hr', '호흡 (회/분)': 'rr', 'SpO2 (%)': 'spo2' };
  const lastV = [...data.vitals].filter(r => r.time).sort((a, b) => (a.time || '').localeCompare(b.time || '')).slice(-1)[0];
  const abn: string[] = (() => {
    if (!lastV) return [];
    const out: string[] = [];
    const [sb, db] = (lastV.bp || '').split('/').map(Number);
    if (sb && (sb >= 160 || sb < 90)) out.push(`SBP ${sb}`);
    if (db && (db >= 100 || db < 50)) out.push(`DBP ${db}`);
    const hr = Number(lastV.hr), rr = Number(lastV.rr), bt = Number(lastV.bt), sp = Number(lastV.spo2);
    if (hr && (hr > 110 || hr < 50)) out.push(`HR ${hr}`);
    if (rr && (rr > 24 || rr < 10)) out.push(`RR ${rr}`);
    if (bt && (bt >= 38 || bt < 35.5)) out.push(`BT ${bt}`);
    if (sp && sp < 92) out.push(`SpO₂ ${sp}%`);
    return out;
  })();
  const vitRow = (d: string, h: string) => data.vitals.find(v => {
    const t = (v.time || '').trim();
    const hh = /(\d{2}):\d{2}$/.exec(t)?.[1];
    if (hh !== h) return false;
    if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10) === d;
    if (/^\d{2}-\d{2}\s/.test(t)) return t.slice(0, 5) === d.slice(5);
    return d === todayS;
  });
  const vitAt = (it: string, d: string, h: string) => {
    const r = vitRow(d, h);
    if (!r) return '';
    if (it === '수축기혈압') return r.sbp ?? ((r.bp || '').split('/')[0] || '');
    if (it === '이완기혈압') return r.dbp ?? ((r.bp || '').split('/')[1] || '');
    return VMAP[it] ? r[VMAP[it]] || '' : '';
  };
  const fGet = (it: string, d: string, h: string) => data.memos.find(m => m.type === 'flow' && m.date === d && m.item === it && m.hour === h);
  const isCaut = (it: string, d: string, h: string) => data.memos.some(m => m.type === 'fcaut' && m.date === d && m.item === it && m.hour === h);
  const tgtOf = (it: string) => { const m = data.memos.find(x => x.type === 'ftgt' && x.item === it); if (!m) return null; const [lo, hi] = (m.text || '').split('|'); return { lo, hi }; };
  const cellFlag = (it: string, d: string, h: string, val: string) => {
    const t = tgtOf(it); const n = Number(val);
    const out = !!t && val !== '' && !Number.isNaN(n) && ((t.lo !== '' && n < Number(t.lo)) || (t.hi !== '' && n > Number(t.hi)));
    return `${isCaut(it, d, h) ? 'ns-fl-cau' : ''} ${out ? 'ns-fl-out' : ''}`;
  };
  const setCaut = (it: string, d: string, h: string, on: boolean) => setData(dd => ({ ...dd, memos: [...dd.memos.filter(m => !(m.type === 'fcaut' && m.date === d && m.item === it && m.hour === h)), ...(on ? [{ type: 'fcaut', date: d, item: it, hour: h, author: userName } as Row] : [])] }));
  const setTgt = (it: string, lo: string, hi: string) => setData(dd => ({ ...dd, memos: [...dd.memos.filter(m => !(m.type === 'ftgt' && m.item === it)), ...(lo || hi ? [{ type: 'ftgt', item: it, text: `${lo}|${hi}`, author: userName } as Row] : [])] }));
  const fNum = (it: string, d: string, h: string) => Number(fGet(it, d, h)?.text) || 0;
  const ioTotal = (d: string, h: string) => IN.reduce((a, it) => a + fNum(it, d, h), 0) - OUT.reduce((a, it) => a + fNum(it, d, h), 0);
  const SHIFT_H: Record<'D' | 'E' | 'N', string[]> = { D: ALLH.slice(7, 15), E: ALLH.slice(15, 23), N: [ALLH[23], ...ALLH.slice(0, 7)] };
  const SUM_AT: Record<string, 'D' | 'E' | 'N'> = fShift === 'all' ? { '14': 'D', '22': 'E', '23': 'N' } : fShift === 'D' ? { '14': 'D' } : fShift === 'E' ? { '22': 'E' } : { '06': 'N' };
  type FRc = { d: string; h: string; sum?: 'D' | 'E' | 'N' };
  const hasAt = (d: string, h: string) => !!vitRow(d, h) || data.memos.some(m => (m.type === 'flow' || m.type === 'fcaut') && m.date === d && m.hour === h) || (d === todayS && Number(h) === vnow().getHours());
  const FR: FRc[] = FDAYS.flatMap(d => FH.flatMap(h => [...(!fHide || hasAt(d, h) ? [{ d, h } as FRc] : []), ...(SUM_AT[h] && (!fHide || SHIFT_H[SUM_AT[h]].some(x => hasAt(d, x))) ? [{ d, h, sum: SUM_AT[h] } as FRc] : [])]));
  const trendItems: Record<string, string[]> = { bt: ['체온 (℃)'], bp: ['수축기혈압', '이완기혈압'], hr: ['맥박 (회/분)'], rr: ['호흡 (회/분)'], spo2: ['SpO2 (%)'] };
  const trendSeries: TSeries[] = (trendItems[fMet] || []).map(it => {
    const t = tgtOf(it);
    const pts = FDAYS.flatMap((d, k) => ALLH.flatMap(h => { const v = vitAt(it, d, h); const n = Number(v); return v !== '' && !Number.isNaN(n) ? [{ x: k * 24 + Number(h), y: n, d, h }] : []; }));
    return { name: FLB[it] || it, pts, lo: t && t.lo !== '' ? Number(t.lo) : undefined, hi: t && t.hi !== '' ? Number(t.hi) : undefined };
  });
  const pickCell = (d: string, h: string) => {
    if (fShift !== 'all' && !FH.includes(h)) setFShift('all');
    if (fHide) setFHide(false);
    setTimeout(() => {
      const el = flowRef.current; if (!el) return;
      const k = FDAYS.indexOf(d); const per = 24 + 3;
      el.scrollLeft = Math.max(0, (k * per + Number(h)) * 52 - el.clientWidth / 2);
    }, 30);
  };
  const sumItem = (it: string, d: string, sh: 'D' | 'E' | 'N') => SHIFT_H[sh].reduce((a, h) => a + fNum(it, d, h), 0);
  const sumAny = (it: string, d: string, sh: 'D' | 'E' | 'N') => SHIFT_H[sh].some(h => fGet(it, d, h));
  const hdOf = (d: string) => { const a0 = (data.info.admit || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(a0) || visit || d < a0) return 0; return Math.round((new Date(`${d}T00:00:00`).getTime() - new Date(`${a0}T00:00:00`).getTime()) / 864e5) + 1; };
  // 같은 평가도구의 가장 최근 기록(이 칸 이전)을 불러온다. 저장된 답이 없으면 undefined
  const scalePrev = (it: string, d: string, h: string) => {
    const cur = `${d} ${h}`;
    const cand = data.memos.filter(m => m.type === 'scale' && m.item === it && `${m.date} ${m.hour}` !== cur).sort((a, b) => `${b.date} ${b.hour}`.localeCompare(`${a.date} ${a.hour}`));
    const own = data.memos.find(m => m.type === 'scale' && m.item === it && `${m.date} ${m.hour}` === cur);
    const m = own || cand.find(x => `${x.date} ${x.hour}` < cur) || cand[0];
    if (!m) return undefined;
    const [ans, why] = (m.text || '').split('|');
    return { ans, why: why || '', at: `${(m.date || '').slice(5)} ${m.hour}시` };
  };
  const fSet = (it: string, d: string, h: string, v: string) => setData(dd => {
    const rest = dd.memos.filter(m => !(m.type === 'flow' && m.date === d && m.item === it && m.hour === h));
    const next = { ...dd, memos: v.trim() ? [...rest, { type: 'flow', date: d, item: it, hour: h, text: v.trim(), author: userName }] : rest };
    const vk = it === '수축기혈압' || it === '이완기혈압' ? 'bp' : VMAP[it];
    if (vk && v.trim()) {
      const tm = `${d.slice(5)} ${h}:00`;
      const idx = dd.vitals.findIndex(r => (r.time || '').startsWith(d.slice(5)) && (r.time || '').slice(6, 8) === h);
      const old = idx >= 0 ? dd.vitals[idx] : ({ time: tm } as Row);
      const val = v.trim();
      let row: Row = { ...old, [vk]: val };
      if (vk === 'bp') { const k2 = it === '수축기혈압' ? 'sbp' : 'dbp'; row = withBp({ ...old, [k2]: val }); }
      next.vitals = idx >= 0 ? dd.vitals.map((r, j) => (j === idx ? row : r)) : [...dd.vitals, row];
    }
    return next;
  });
  const esc = (v: string) => v.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
  const printDoc = (title: string, body: string) => {
    const w = window.open('', '_blank', 'width=720,height=900');
    if (!w) return;
    w.document.write(`<html><head><title>${esc(title)}</title><style>body{font-family:sans-serif;padding:24px}h1{font-size:20px;border-bottom:2px solid #000;padding-bottom:6px}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border:1px solid #444;padding:5px 8px;text-align:left}.big{font-size:34px;font-weight:800;margin:10px 0}.tag{display:inline-block;border:3px solid #000;padding:6px 14px;margin:6px;font-size:26px;font-weight:800}</style></head><body>${PBAR}${body}</body></html>`);
    w.document.close();
    w.focus();
  };
  const head = () => `<h1>${esc(i.name || '')} (${esc(i.ageSex || '')}), 환자번호 ${esc(i.ptNo || '')}, ${esc([i.ward, i.bed].filter(Boolean).join(' '))}</h1>`;
  const [cmOpen, setCmOpen] = useState(false);
  const wardSchedule = async () => {
    setCmOpen(false);
    const mine = roster.filter(r => r.ward && r.ward === i.ward).slice(0, 24);
    const got: { d: ChartData; id: string }[] = [];
    for (const r of mine) {
      if (r.id === caseId) { got.push({ d: data, id: caseId }); continue; }
      try {
        const res = await fetch(`/api/ehr/${r.id}/pda`, { cache: 'no-store' });
        if (res.ok) { const j = await res.json() as { data: ChartData }; got.push({ d: j.data, id: r.id }); }
      } catch { /* 이 환자는 건너뜀 */ }
    }
    printSchedule(got.length ? got : [{ d: data, id: caseId }], date);
  };
  const CM_OPTS: [string, string[]][] = [['간호사 업무일지', ['기본처방', '간호활동', '검사', '간호메모']], ['보조원 업무일지', ['수술', '퇴원예정', '욕창', '낙상']], ['기타', ['중환자실 환자명단', '욕창 고위험 환자', '낙상 고위험 환자', '활력징후 note', '투약스케줄(병동 전체)']]];
  const [cmSel, setCmSel] = useState<Record<string, boolean>>({});
  const commonPrint = async () => {
    const mine = roster.filter(r => r.ward && r.ward === i.ward).slice(0, 30);
    const got: { d: ChartData; bed: string }[] = [];
    for (const r of mine) {
      if (r.id === caseId) { got.push({ d: data, bed: r.bed || '' }); continue; }
      try { const res = await fetch(`/api/ehr/${r.id}/pda`, { cache: 'no-store' }); if (res.ok) { const j = await res.json() as { data: ChartData }; got.push({ d: j.data, bed: r.bed || '' }); } } catch { /* 건너뜀 */ }
    }
    if (!got.length) got.push({ d: data, bed: i.bed || '' });
    const on = (k: string) => !!cmSel[k];
    const sc = (d: ChartData, f: string) => Object.keys((d.forms?.[f] || [])[0] || {}).filter(k => /^q\d+$/.test(k)).reduce((a, k) => a + Number((d.forms?.[f] || [])[0][k] || 0), 0);
    const tb = (title: string, cols: string[], rows: string[][]) => `<h2>${esc(title)}</h2><table><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c || '')}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length}">해당 없음</td></tr>`}</table>`;
    let html = `<h1>${esc(i.ward || '')} 공통출력, ${esc(date)}</h1>`;
    const mk = (title: string, sel: string[], f: (g: { d: ChartData; bed: string }) => string[]) => { if (sel.some(on)) html += tb(title, ['병상', '환자명', ...sel.filter(on)], got.map(g => [g.bed, g.d.info.name || '', ...f(g)])); };
    mk('간호사 업무일지', ['기본처방', '간호활동', '검사'], g => ['기본처방', '간호활동', '검사'].filter(x => on(x)).map(x => x === '기본처방' ? g.d.orders.filter(o => /^check/i.test(o.name || '')).map(o => o.name).join(', ') : x === '검사' ? g.d.labs.map(l => l.name).join(', ') : ''));
    if (on('간호메모')) html += `<h2>간호메모</h2>${got.map(g => { const ls = (g.d.memos.find(m => m.type === '간호메모')?.text || '').replace(/\*\*|==/g, '').split('\n').map(x => x.trim()).filter(Boolean); const rows = ls.map(x => { const m = x.match(/^\[([^\]]+)\]\s*(.*)$/); return m ? `<tr><th style="width:90px">${esc(m[1])}</th><td>${esc(m[2])}</td></tr>` : `<tr><td colspan="2">${esc(x)}</td></tr>`; }).join('') || '<tr><td colspan="2">해당 없음</td></tr>'; return `<h3>${esc(g.bed)} ${esc(g.d.info.name || '')}</h3><table>${rows}</table>`; }).join('')}`;
    if (on('수술') || on('퇴원예정')) html += tb('보조원 업무일지', ['병상', '환자명', '수술', '퇴원예정'], got.map(g => [g.bed, g.d.info.name || '', g.d.surgery[0]?.name || '', g.d.info.disDate || '']));
    if (on('중환자실 환자명단')) html += tb('중환자실 환자명단', ['병상', '환자명', '진단'], got.filter(g => /ICU|중환자/.test(`${g.d.info.ward} ${g.bed}`)).map(g => [g.bed, g.d.info.name || '', g.d.info.dx || '']));
    if (on('욕창 고위험 환자') || on('욕창')) html += tb('욕창 고위험 환자', ['병상', '환자명', 'Braden'], got.filter(g => (sc(g.d, 'braden') > 0 && sc(g.d, 'braden') <= 18) || Number(g.d.info.bedsore || 99) <= 18).map(g => [g.bed, g.d.info.name || '', String(sc(g.d, 'braden') || g.d.info.bedsore || '')]));
    if (on('낙상 고위험 환자') || on('낙상')) html += tb('낙상 고위험 환자', ['병상', '환자명', 'Morse'], got.filter(g => sc(g.d, 'morse') >= 45 || Number(g.d.info.fall || 0) >= 45).map(g => [g.bed, g.d.info.name || '', String(sc(g.d, 'morse') || g.d.info.fall || '')]));
    if (on('활력징후 note')) html += tb('활력징후 note', ['병상', '환자명', 'BP', 'HR', 'BT', 'SpO2'], got.map(g => { const v = [...g.d.vitals].filter(r => r.time).sort((a, b) => (a.time || '').localeCompare(b.time || '')).slice(-1)[0] || {}; return [g.bed, g.d.info.name || '', v.bp || '', v.hr || '', v.bt || '', v.spo2 || '']; }));
    if (on('투약스케줄(병동 전체)')) { setCmOpen(false); await wardSchedule(); if (Object.keys(cmSel).filter(k => cmSel[k]).length === 1) return; }
    printDoc('공통출력', html);
  };
  const printOrders = () => printDoc('처방출력', `${head()}<p>${date} 처방</p><table><tr><th>처방명</th><th>용량</th><th>경로</th><th>횟수</th></tr>${vo.filter(o => o.name && o.kind !== 'sec' && o.kind !== 'memo' && o.kind !== 'hid').map(o => `<tr><td>${esc(o.name || '')}</td><td>${esc(o.dose || '')}</td><td>${esc(o.route || '')}</td><td>${esc(o.cnt || o.q || '')}</td></tr>`).join('')}</table>`);
  const printBed = () => {
    const h = [...(i.attending || i.doctor || '?')].reduce((a, c) => a + c.charCodeAt(0), 0);
    const am = ['07:30', '08:00', '08:30', '09:00'][h % 4];
    const pm = ['16:00', '16:30', '17:00'][h % 3];
    const cell = (k: string, v: string) => `<tr><th style="width:110px">${k}</th><td>${esc(v)}</td></tr>`;
    const warn = [...flags, ...(i.npo === '1' ? ['금식'] : [])];
    printDoc('침상카드', `<div style="border:3px solid #000;padding:14px"><div class="big" style="margin:0">${esc(i.name || '')} <small style="font-size:18px;font-weight:600">${esc(i.ageSex || '')}</small></div><p style="margin:4px 0 10px;font-size:15px">${esc([i.ward, i.bed].filter(Boolean).join(' '))}, 환자번호 ${esc(i.ptNo || '')}</p><table>${cell('진단', dxMain ? dxMain.name || '' : i.dx || '')}${cell('주치의', i.attending || '')}${cell('지정의', i.doctor || '')}${cell('의사 회진시간', `오전 ${am} / 오후 ${pm}`)}${cell('알러지', i.allergy || '없음')}${cell('격리', i.iso || '없음')}${cell('입원일', (i.admit || '').slice(0, 10))}</table><div style="margin-top:8px">${warn.map(f => `<span class="tag">${esc(f)}</span>`).join('')}</div></div>`);
  };
  const printWarn = () => printDoc('주의라벨', `${head()}${[...flags, ...(i.npo === '1' ? ['금식'] : []), ...(i.allergy && !/^(없음|무|none|-)$/i.test(i.allergy.trim()) ? [`알러지 ${i.allergy}`] : [])].map(f => `<span class="tag">${esc(f)}</span>`).join('') || '<p>주의 항목 없음</p>'}`);

  const ordSig = (o: Row) => [o.dose, o.unit, o.cnt, o.route, o.pri].map(x => x || '').join('|');
  const ordTxt = (o: Row) => `${o.dose || ''}${o.unit || ''} ${o.route || ''} ${o.cnt || ''} ${o.pri || ''}`.replace(/\s+/g, ' ').trim() || '-';
  const ackOf = (name: string) => data.memos.find(m => m.type === 'ordack' && m.name === name);
  const isChanged = (o: Row) => { const a = ackOf(o.name || ''); return !!a && a.sig !== ordSig(o) && o.st !== '추가'; };
  const ordAck = (o: Row) => setData(d => ({ ...d, memos: [...d.memos.filter(m => !(m.type === 'ordack' && m.name === o.name)), { type: 'ordack', name: o.name || '', sig: ordSig(o), text: ordTxt(o), author: userName, time: `${date} ${hm()}` }] }));
  const chgCnt = data.orders.filter(o => o.name && isChanged(o)).length;
  const ivMl = (r: Row) => {
    if (!isMed(r) || !/^(IV|CIV|IVF|IV-?DRIP)$/i.test((r.route || '').trim())) return 0;
    const amt = parseFloat(r.dose || '');
    return Number.isNaN(amt) ? 0 : /^l$/i.test((r.unit || '').trim()) ? amt * 1000 : /^(ml|cc)$/i.test((r.unit || '').trim()) ? amt : 0;
  };
  const flowAdd = (hh: string, delta: number) => setData(d => {
    const cur = d.memos.find(m => m.type === 'flow' && m.date === date && m.item === 'IV (mL)' && m.hour === hh);
    const rest = d.memos.filter(m => m !== cur);
    const nv = Math.max(0, (Number(cur?.text) || 0) + delta);
    return { ...d, memos: nv > 0 ? [...rest, { type: 'flow', date, item: 'IV (mL)', hour: hh, text: String(nv), author: userName }] : rest };
  });
  const patch = (idx: number, p: Row) => setData(d => ({ ...d, orders: d.orders.map((o, j) => (j === idx ? { ...o, ...p } : o)), info: d.info.slotDay ? d.info : { ...d.info, slotDay: todayStr } }));
  const slots = slotsOf;
  const perform = (it: Item, at?: string) => {
    const tm = at || hm();
    const used = slots(it.r);
    const next = `t${(used.length ? Number(used[used.length - 1].slice(1)) : 0) + 1}`;
    const p: Row = { ck: '1', [next]: `${tm} ${duty}/${userName}` };
    if (HIGH.test(it.r.name || '') && dbl.trim()) p[`v${next.slice(1)}`] = dbl.trim();
    if (!isMed(it.r)) p.st = '완료';
    patch(it.i, p);
    // IV 투약량은 Flowsheet Intake(IV)에 자동 누적
    const ml = ivMl(it.r);
    if (ml > 0) flowAdd(tm.slice(0, 2), ml);
    // 검사 처방은 채혈(검체 채취) 시각을 남기고 결과를 일정 시간 뒤 자동 반영
    if (!isMed(it.r)) {
      const tests = labTestsFor(it.r.name || '');
      if (tests.length) {
        const now = vnow().getTime();
        setData(d => {
          const keep = d.labs.filter(l => l.value || !tests.some(t => t.name === l.name));
          const add = tests.map((t): Row => ({ name: t.name, value: '', unit: t.unit, min: String(t.min), max: String(t.max), sample: t.sample, time: `${date.slice(5)} ${tm}`, col: `${date} ${tm}`, due: String(now + 45 * 1000), ord: it.r.name || '' }));
          return { ...d, labs: [...keep, ...add] };
        });
      }
    }
    const used2 = matsFor(it.r);
    if (used2.length) {
      const act = isMed(it.r) ? '투약' : (it.r.name || '');
      setData(d => ({ ...d, mat: [...d.mat, ...used2.map(([item, qty]): Row => ({ time: `${date.slice(5)} ${tm}`, item, qty: String(qty), unit: MATS.find(m => m[0] === item)?.[1] || 'ea', act, by: userName }))] }));
    }
  };
  const holdDose = (it: Item, reason: string, note: string) => {
    const txt = `${hm()} ${reason}${note.trim() ? ` (${note.trim()})` : ''}/${userName}`;
    patch(it.i, { hold: [it.r.hold, txt].filter(Boolean).join(' | ') });
    setData(d => ({ ...d, notes: [...d.notes, { time: `${date} ${hm()}`, focus: '투약 보류', text: `D)\n${it.r.name} ${it.r.dose || ''}${it.r.unit || ''} ${it.r.route || ''} 투약 보류. 사유: ${reason}${note.trim() ? ` (${note.trim()})` : ''}\n\nA)\n담당의에게 보고 필요 여부 확인함.`, author: userName, shift: duty }] }));
  };
  const [ordMsg, setOrdMsg] = useState('');
  const [addAsk, setAddAsk] = useState<number | null>(null);
  // 1회추가: 같은 약을 1회만 더 주는 처방. 구분 칸에 '추가'로 나온다
  const addOnce = (idx: number) => {
    const o = data.orders[idx];
    if (!o || !(o.dose || o.route)) return;
    const n: Row = { ...o, pri: '추가', cnt: '1회', st: '', sd: todayStr, ed: '' };
    Object.keys(n).forEach(k => { if (/^t\d+$/.test(k)) delete n[k]; });
    setData(d => ({ ...d, orders: [...d.orders.slice(0, idx + 1), n, ...d.orders.slice(idx + 1)] }));
  };
  const ask = (it: Item) => {
    if (!live) { setOrdMsg('조회일이 오늘이 아니라 수행 처리할 수 없습니다'); return; }
    if (it.r.st === '추가') { setOrdMsg(`'${it.r.name}' 처방을 먼저 접수하세요`); return; }
    setOrdMsg('');
    if (isMed(it.r)) { setC5({}); setDbl(''); setPt(''); setHold(null); setHoldNote(''); setDoseAt(hm()); setChk(it); } else perform(it);
  };
  const undo = (it: Item) => {
    if (!live) { setOrdMsg('조회일이 오늘이 아니라 수행 취소할 수 없습니다'); return; }
    const used = slots(it.r);
    // 마지막 투약을 취소하면 Flowsheet Intake(IV)에서 같은 양을 뺀다
    if (used.length) { const ml = ivMl(it.r); const hh = (it.r[used[used.length - 1]] || '').slice(0, 2); if (ml > 0 && /^\d{2}$/.test(hh)) flowAdd(hh, -ml); }
    // 채혈을 취소하면 아직 결과 전인 검사는 대기 목록에서 뺀다
    if (!isMed(it.r)) setData(d => ({ ...d, labs: d.labs.filter(l => !(l.ord === it.r.name && !l.value)) }));
    if (!used.length) return patch(it.i, { ck: '', st: it.r.st === '완료' ? '' : it.r.st });
    patch(it.i, { [used[used.length - 1]]: '', ck: used.length > 1 ? '1' : '', ua: (it.r.ua || '').split(',').filter(x => x && x !== used[used.length - 1]).join(',') });
  };

  // 시간 경과 시뮬레이션: 검사 결과 자동 반영, 협진 접수 → 진행중 → 회신완료
  useEffect(() => {
    const tick = () => setData(d => {
      const now = vnow().getTime();
      const labs = resolveLabs(d.labs, now);
      let cch = false;
      const consult = d.consult.map(c => {
        if (c.st !== '접수' && c.st !== '진행중') return c;
        if (!c.rt) { cch = true; return { ...c, rt: String(now) }; }
        const el = now - Number(c.rt);
        if (el > 120000) {
          cch = true;
          return { ...c, st: '회신완료', rdoc: c.rdoc || residentName(c.rdept || ''), perf: c.perf || date, reply: c.reply || '협진 의뢰 감사드립니다. 의뢰 내용 확인하였으며, 현재 처방 유지하시며 경과 관찰 권고드립니다. 증상 악화 시 재협진 부탁드립니다. 회신드립니다.' };
        }
        if (el > 40000 && c.st === '접수') { cch = true; return { ...c, st: '진행중' }; }
        return c;
      });
      return labs === d.labs && !cch ? d : { ...d, labs, consult };
    });
    const id = setInterval(() => { if (!document.hidden) tick(); }, 10000);
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', vis);
    tick();
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);
  const memoOf = (t: string) => data.memos.filter(m => m.type === t);
  const sticky = data.memos.findIndex(m => m.type === '간호메모');
  const setSticky = (text: string) => setData(d => {
    const k = d.memos.findIndex(m => m.type === '간호메모');
    const row: Row = { type: '간호메모', text, time: `${date} ${hm()}`, author: userName, shift: duty };
    return { ...d, memos: k >= 0 ? d.memos.map((m, j) => (j === k ? { ...m, ...row } : m)) : [...d.memos, row] };
  });
  const saveSticky = () => setData(d => {
    const cur = d.memos.find(m => m.type === '간호메모');
    if (!cur || !(cur.text || '').trim()) return d;
    const last = [...d.memos].reverse().find(m => m.type === '간호메모이력');
    if (last && last.text === cur.text) return d;
    return { ...d, memos: [...d.memos, { type: '간호메모이력', text: cur.text, time: `${date} ${hm()}`, author: userName, shift: duty }] };
  });
  const [dcat, setDcat] = useState(DOC_CATS[0]);
  const [mcat, setMcat] = useState(NUR_CATS[0]);
  const addMemo = (type: string, t: string, done: () => void, cat = '') => {
    const text = t.trim();
    if (!text) return;
    setData(d => ({ ...d, memos: [...d.memos, { type, text, cat, time: `${date} ${hm()}`, author: userName, shift: duty }] }));
    done();
  };
  const sendMsg = () => addMemo('간호의사소통', msg, () => setMsg(''), mcat);
  const sendDoc = () => addMemo('진료메모', dmsg, () => setDmsg(''), dcat);
  const ck = (label: string) => (i[`ck:${label}`] === '1') || (label.endsWith('/금식') && i.npo === '1' && i[`ck:${label}`] !== '0');
  const toggle = (label: string) => setData(d => ({ ...d, info: { ...d.info, [`ck:${label}`]: ck(label) ? '0' : '1' } }));
  const find = (qq?: string, w?: string) => {
    const t = (qq ?? q).trim();
    const go = (id: string) => { if (w) { try { sessionStorage.setItem('nw.openWin', w); } catch { /* 저장 불가 */ } } router.push(`/ehr/${id}`); };
    if (!t) return;
    const hit = roster.find(r => (r.ptNo || '').includes(t)) || roster.find(r => (r.name || '').includes(t));
    if (hit) { go(hit.id); return; }
    // 병원 전체 검색: 아직 열어 본 적 없는 환자(샘플)도 찾아서 차트를 만들어 연다
    const sp = SMP.find(x => (x.data.info.ptNo || '').includes(t)) || SMP.find(x => (x.data.info.name || '').includes(t));
    if (!sp) { setQMsg('없는 환자예요'); return; }
    setQMsg(''); setOpening(true);
    fetch('/api/ehr', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: sp.title, subject: sp.subject, data: shiftChart(migrate(sp.data)) }) })
      .then(r => r.json().catch(() => ({})))
      .then((j: { id?: string }) => { if (j.id) go(j.id); else { setOpening(false); setQMsg('열 수 없어요'); } })
      .catch(() => { setOpening(false); setQMsg('열 수 없어요'); });
  };

  const isToday = date === `${vnow().getFullYear()}-${pad(vnow().getMonth() + 1)}-${pad(vnow().getDate())}`;
  const wardTodo = (() => {
    const pts: { id: string; bed: string; name: string; orders: Row[] }[] = list.map(r => ({ id: r.id, bed: r.bed || '', name: r.name || '', orders: r.ptNo === i.ptNo ? data.orders : r.orders || [] }));
    const have = new Set(roster.map(r => r.ptNo));
    SMP.forEach(sp => {
      const x = sp.data.info;
      if (x.ward !== ward || have.has(x.ptNo || '') || (team !== '전체' && teamOf(x.bed || '') !== team)) return;
      pts.push({ id: '', bed: x.bed || '', name: x.name || '', orders: sp.data.orders || [] });
    });
    return pts.flatMap(p => todoOf(group(p.orders), duty, isToday).filter(t => t.label !== '검사' && t.state !== '완료').map(t => ({ ...t, p })));
  })().sort((a, b) => a.time.localeCompare(b.time) || a.p.bed.localeCompare(b.p.bed, 'ko', { numeric: true }));

  const nowMin = Number(hm().slice(0, 2)) * 60 + Number(hm().slice(3));
  // 미인증 서명 인증: 처방 칸(ua)과 지난날 기록(mar.ua) 모두
  const certify = (idx: number, key: string) => setData(d => ({ ...d, orders: d.orders.map((o, j) => (j === idx ? { ...o, ua: (o.ua || '').split(',').filter(x => x && x !== key).join(',') } : o)) }));
  const certifyMar = (row: Row) => setData(d => ({ ...d, mar: d.mar.map(m => (m === row ? { ...m, ua: '' } : m)) }));
  const unauthOrders = data.orders.flatMap((o, i) => (o.ua || '').split(',').filter(Boolean).map(k => ({ i, k, o })));
  const unauthMar = data.mar.filter(m => m.ua === '1');
  const unSlot = async (it: Item) => { if (await confirmDialog('마지막 수행 기록을 취소할까요?')) undo(it); };
  // 처방 조회: 실제 OCS처럼 한 장의 표에 구분 띠(기본처방/투약/PRN/검사)와 1~N회 칸을 둔다
  const slotN = (it: Item, kind: 'med' | 'base' | 'prn' | 'lab') => (kind === 'prn' || kind === 'lab' ? slots(it.r).length + (kind === 'prn' ? 1 : 0) : Math.max(timesFor(it.r, kind).length, slots(it.r).length));
  const ocs = () => {
    const isMeal = (it: Item) => /^\d{4}-\d{2}-\d{2} (조식|중식|석식)/.test(it.r.name || '');
    const parts: { label: string; items: Item[]; kind: 'med' | 'base' | 'prn' | 'lab' }[] = [
      { label: '기본처방', items: g.base.filter(it => !isMeal(it)), kind: 'base' }, { label: '식사 처방', items: g.base.filter(isMeal), kind: 'base' }, { label: '투 약', items: [...g.med, ...g.prn], kind: 'med' },
      { label: '진단검사', items: g.lab, kind: 'lab' },
    ];
    const N = Math.min(7, Math.max(3, ...parts.flatMap(pp => pp.items.map(it => slotN(it, it.r.pri === 'PRN' && pp.kind === 'med' ? 'prn' : pp.kind)))));
    const COLS = 8 + N;
    let seq = 0;
    return (
      <>
      <div className="ns-otw ns-ocs">
        <table className="ns-ot">
          <thead>
            <tr>
              <th style={{ width: 34 }}>순번</th><th>처방명</th><th>용량</th><th>단위</th><th>횟수</th><th>경로</th><th>구분</th><th>진행상태</th>
              {Array.from({ length: N }, (_, k) => <th key={k} className="ns-ocn">{k + 1}회</th>)}
            </tr>
          </thead>
          <tbody>
            {parts.map(({ label, items, kind }) => (
              <Fragment key={label}>
                <tr className="ns-ocb"><td colSpan={COLS}>{label.replace(/ /g, '')}{label === '식사 처방' && <button type="button" className="ns-ocb-b" onClick={() => openMenu('dietmgt')}>식사 발행</button>}</td></tr>
                {items.length === 0 && <tr><td colSpan={COLS} className="ns-nnone">내용 없음</td></tr>}
                {(kind === 'med' ? [...items].sort((a, b) => subOf(a.r) - subOf(b.r)) : items).map((it, idx, arr) => {
                  const r = it.r;
                  const rk = kind === 'med' && r.pri === 'PRN' ? 'prn' : kind;
                  const subHead = kind === 'med' && (idx === 0 || subOf(arr[idx - 1].r) !== subOf(r)) ? <tr key={`sh${it.i}`} className="ns-subh"><td colSpan={COLS}>[{SUBS[subOf(r)]}]</td></tr> : null;
                  const wide = kind === 'base' && !r.dose && !r.unit && !r.cnt && !r.route; // 식이 같은 줄은 용량, 단위, 횟수, 경로 칸 없이 한 줄로 길게
                  const stop = r.pri === 'D/C' || r.st === '취소';
                  const done = slots(r);
                  const meal = /^\d{4}-\d{2}-\d{2} (조식|중식|석식)/.test(r.name || '');
                  const times = rk === 'prn' || rk === 'lab' || meal ? [] : timesFor(r, rk);
                  const n = Math.max(times.length, done.length);
                  const labDone = r.st === '완료' || r.st === '집계완료';
                  seq += 1;
                  const cellFor = (k: number) => {
                    if (meal) return null;
                    if (rk === 'lab') {
                      if (k !== 0) return null;
                      return labDone ? <button type="button" className="ns-sl ns-sl-done" disabled={stop || r.st === '집계완료'} onClick={() => unSlot(it)}>{r.st}</button> : !stop ? <button type="button" className="ns-sl ns-sl-next" onClick={() => ask(it)}>완료 처리</button> : null;
                    }
                    if (k < done.length) {
                      const last = k === done.length - 1;
                      if ((r.ua || '').split(',').includes(done[k])) return <button type="button" className="ns-sl ns-sl-done ns-sl-un" title="미인증 서명(PDA 액팅) — 누르면 5 rights 확인 후 인증" disabled={stop} onClick={() => { setC5({}); setCert({ idx: it.i, key: done[k] }); }}><Sig v={r[done[k]] || ''} /></button>;
                      return <button type="button" className="ns-sl ns-sl-done" title={last ? '누르면 취소' : ''} disabled={stop || !last} onClick={() => unSlot(it)}><Sig v={r[done[k]] || ''} />{r[`v${done[k].slice(1)}`] ? ` (확인 ${r[`v${done[k].slice(1)}`]})` : ''}</button>;
                    }
                    if (rk === 'prn') return k === done.length && !stop ? <button type="button" className="ns-sl ns-sl-next" onClick={() => ask(it)}>+ 투약</button> : null;
                    if (kind === 'base' && times.length === 0) return k === 0 && !stop && done.length === 0 ? <button type="button" className="ns-sl ns-sl-next" onClick={() => ask(it)}>수행 기록</button> : null;
                    const t = times[k] || '';
                    if (!t) return null;
                    const next = k === done.length;
                    const th = Number(t.slice(0, 2));
                    const from = duty === 'D' ? 6 : duty === 'E' ? 14 : 22;
                    const inDuty = duty === 'N' ? (th >= 22 || th < 6) : (th >= from && th < from + 8);
                    const late = !stop && isToday && inDuty && nowMin - (th * 60 + Number(t.slice(3))) > 60;
                    return <button type="button" className={`ns-sl ${next && !stop ? (late ? 'ns-sl-late' : 'ns-sl-next') : 'ns-sl-wait'}`} disabled={stop || !next} onClick={() => ask(it)}>{t}</button>;
                  };
                  const status = stop ? (r.pri === 'D/C' ? 'D/C' : '취소') : r.st === '추가' ? <button type="button" className="ns-sl ns-sl-next" onClick={() => { patch(it.i, { st: '접수', rcv: `${hm()} ${userName}` }); ordAck(it.r); setOrdMsg(''); }}>접수</button> : kind === 'lab' ? r.st : meal ? '' : n > 0 && done.length >= n ? '집계완료' : r.rcv ? <span title={`접수 ${r.rcv}`}>접수</span> : '';
                  return (
                    <Fragment key={it.i}>
                      {subHead}
                      <tr className={stop ? 'ns-x' : ''}>
                        <td className="ns-ocq">{seq}</td>
                        <td className={`ns-otn${/^message:/i.test((r.name || '').trim()) ? ' ns-msg' : ''}`} colSpan={wide ? 5 : 1} onContextMenu={e => { const lab = isLab(r); const oth = !lab && !((r.dose || r.route) && !/^check/i.test(r.name || '')); e.preventDefault(); setDctx({ x: Math.min(e.clientX, window.innerWidth - 150), y: e.clientY, name: r.name || '', idx: it.i, lab: lab || oth, oth }); }}><b>{r.pri === 'D/C' && <>[D/C]</>}{r.st === '추가' && <>[처음]</>}{r.urg === '1' && <>[응급] </>}{r.pri === 'D/C' ? r.name : meal ? mealShow(r.name || '') : r.name}</b>{it.notes.map((m, k) => <span key={k} className="ns-onote">※ {m.replace(/^※\s*/, '')}</span>)}{(r.hope || r.rsv) && <span className="ns-onote" style={{ color: 'var(--sub-text)' }}>{[r.hope && `희망 ${r.hope.replace('T', ' ')}`, r.rsv && `예약 ${r.rsv.replace('T', ' ')}`].filter(Boolean).join(', ')}</span>}{r.pri === '구두' && r.vdoc && <span className="ns-onote" style={{ color: 'var(--sub-text)' }}>{r.vway || '구두'}처방 {r.vdoc}{r.vat ? `, 전달 ${r.vat}` : ''}{r.vrec ? `, 기록 ${r.vrec}` : ''}, 간호입력 {r.vby}</span>}</td>
                        {!wide && <><td className={r.dchg ? 'ns-dred' : ''}>{r.dose}</td><td>{r.unit}</td><td>{r.cnt}</td><td title={USAGE_MAP.get(usageOf(r))?.text}>{usageOf(r)}</td></>}
                        <td className="ns-ocg">{r.pri && r.pri !== 'D/C' ? <i>{r.pri}</i> : null}{narcOf(r.name) && <i className="ns-nhi">[{narcOf(r.name)}]</i>}{(r.opt || '').split(' ').filter(Boolean).map(o => <i key={o} className={o === '비급여' ? 'ns-nhi' : 'ns-alone'}>[{o}]</i>)}{r.hold && <span className="ns-sl ns-hold" title={r.hold}>보류</span>}</td>
                        <td className="ns-otst">{status}{isChanged(r) && !stop && <span className="ns-chg" title={`이전 ${ackOf(r.name || '')?.text || ''}`}>변경</span>}</td>
                        {Array.from({ length: N }, (_, k) => <td key={k} className="ns-ocs-c">{cellFor(k)}</td>)}
                      </tr>
                    </Fragment>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {actOn && (() => {
        const days = (d0?: string) => { const t = Date.parse(d0 || ''); return Number.isNaN(t) ? 0 : Math.max(1, Math.floor((Date.parse(todayS) - t) / 86400000) + 1); };
        const acts = [
          ...data.lines.filter(l => l.st !== '제거' && !l.out).map(l => {
            const k = `${l.kind}|${l.site}`;
            if (/IV|정맥|catheter|PICC|CVC/i.test(l.kind || '')) return { k, n: /PICC|CVC|중심/i.test(l.kind || '') ? '중심정맥관' : '말초정맥관', c: '', w: l.site || '', d: `IV set change (${days(l.ins)}일 사용)` };
            if (/L-?tube|비위관|NG/i.test(l.kind || '')) return { k, n: l.kind, c: '', w: l.site || '', d: '삽입 길이 및 고정 상태, 흡인물 양상 관찰' };
            if (/Foley|도뇨/i.test(l.kind || '')) return { k, n: l.kind, c: '', w: l.site || '', d: '소변량 및 색 관찰, 요도 주위 피부 관찰' };
            return { k, n: l.kind, c: '', w: l.site || '', d: '배액량 및 양상 관찰, 삽입 부위 관찰' };
          }),
          ...data.wounds.map(w => ({ k: `${w.kind}|${w.site}`, n: w.kind || '드레싱', c: '', w: w.site || '', d: '상처 상태 및 삼출물 관찰, 드레싱 교환' })),
        ];
        const doneOf = (k: string) => (data.memos.find(m => m.type === 'nact' && m.key === k && m.date === todayS)?.cols || '').split(',').filter(Boolean);
        const tog = (k: string, c: number) => setData(d => {
          const j = d.memos.findIndex(m => m.type === 'nact' && m.key === k && m.date === todayS);
          const cur = j < 0 ? [] : (d.memos[j].cols || '').split(',').filter(Boolean);
          const had = cur.includes(String(c));
          const nx = (had ? cur.filter(x => x !== String(c)) : [...cur, String(c)]).join(',');
          let sg: Record<string, string> = {};
          try { sg = JSON.parse((j < 0 ? '' : d.memos[j].sigs) || '{}'); } catch { /* 서명 정보 없음 */ }
          if (had) delete sg[c]; else sg[c] = `${hm()}/${userName}`;
          const sigs = JSON.stringify(sg);
          return { ...d, memos: j < 0 ? [...d.memos, { type: 'nact', key: k, date: todayS, cols: nx, sigs }] : d.memos.map((m, q) => (q === j ? { ...m, cols: nx, sigs } : m)) };
        });
        const sigOf = (k: string, c: number) => { try { return (JSON.parse(data.memos.find(m => m.type === 'nact' && m.key === k && m.date === todayS)?.sigs || '{}') as Record<string, string>)[c] || ''; } catch { return ''; } };
        return (
          <div className="ns-act" style={actH ? { maxHeight: actH, height: actH } : undefined} onContextMenu={e => { e.preventDefault(); setActCtx({ x: Math.min(e.clientX, window.innerWidth - 150), y: Math.max(8, e.clientY - 44) }); }}>
            <div className="ns-acth" role="separator" aria-label="높이 조절" title="끌어서 높이 조절" onPointerDown={e => { e.preventDefault(); const y0 = e.clientY, h0 = (e.currentTarget.parentElement as HTMLElement).offsetHeight; const mv = (ev: PointerEvent) => setActH(Math.max(80, Math.min(window.innerHeight - 160, h0 + (y0 - ev.clientY)))); const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); }} />
            <table>
              <thead><tr><th>항목</th><th>Checklist</th><th>위치</th><th>세부활동</th>{[1, 2, 3, 4, 5, 6].map(c => <th key={c}>{c}회</th>)}</tr></thead>
              <tbody>
                {acts.map(a => <tr key={a.k}><td className="l">{a.n}</td><td>{a.c}</td><td>{a.w}</td><td className="l">{a.d}</td>{[1, 2, 3, 4, 5, 6].map(c => <td key={c} className="ns-ac" onClick={() => tog(a.k, c)}>{doneOf(a.k).includes(String(c)) ? (sigOf(a.k, c) ? <Sig v={sigOf(a.k, c)} /> : '/') : ''}</td>)}</tr>)}
                {acts.length === 0 && <tr><td colSpan={10} className="ns-nnone">내용 없음</td></tr>}
              </tbody>
            </table>
          </div>
        );
      })()}
      </>
    );
  };

  const cl = checklist(data);
  const stat = (it: Item) => (it.r.st === '추가' ? '신규' : it.r.pri === 'D/C' ? '중지' : '유지');
  const all = [...g.base, ...g.med, ...g.prn, ...g.lab];

  return (
    <div className={`ns-nu ${win ? 'ns-hasw' : ''}`} onContextMenu={onCtx}>
      {cm && !cm.inline && <div className="ns-ccm" style={{ left: cm.x, top: cm.y }} onClick={e => e.stopPropagation()}>
        <span className="ns-ccl">간호과정</span>
        <span className="ns-ccg">사정</span>
        <button type="button" className="ns-ccs" onClick={() => addCite('주관적')}>주관적 자료</button>
        <button type="button" className="ns-ccs" onClick={() => addCite('객관적')}>객관적 자료</button>
        <span className="ns-ccg">기록</span>
        <button type="button" className="ns-ccs" onClick={() => addCite('진단')}>진단 관련 요인</button>
        <button type="button" className="ns-ccs" onClick={() => addCite('수행')}>수행 기록</button>
        <button type="button" className="ns-ccs" onClick={() => addCite('평가')}>평가 근거</button>
      </div>}
      {cmMsg && <div className="ns-ccmm">{cmMsg}</div>}
      <div className="ns-nmenu">
        <b>홈</b>
        <button type="button" className={mOpen ? 'ns-on' : ''} onClick={() => { setMOpen(mOpen ? 0 : 2); setCat(''); setMq(''); }}>메뉴 ▾</button>
        <input className="ns-mq" placeholder="메뉴 검색" aria-label="메뉴 검색" value={mq} onFocus={e => place(e.currentTarget)} onChange={e => { place(e.currentTarget); setMq(e.target.value); if (mOpen !== 2) setMOpen(2); }} />
        {procNode && <button type="button" className={`ns-pwb ${win === 'proc' ? 'ns-on' : ''}`} onClick={() => (win === 'proc' ? onClose() : openMenu('proc'))}>간호과정</button>}
        {mOpen === 2 && <span className="ns-sepv" />}
        {mOpen === 2 && CATS.map((c, ci) => <Fragment key={c.name}>{ci > 0 && <span className="ns-sepv" />}<button type="button" disabled={c.name === '최근사용' ? recent.length === 0 : c.items.length === 0} className={cat === c.name ? 'ns-on' : ''} onClick={e => { place(e.currentTarget); setMq(''); setCat(cat === c.name ? '' : c.name); }}>{c.name}</button></Fragment>)}
        <div className="ns-nav">{nav}</div>
      </div>
      {mOpen === 2 && ddPos && (mq.trim() || cat) && (() => {
        // '-' 는 구분선, '|' 는 다음 열로 넘김
        const ms = (ids: string[]) => ids.map(id => (id === '-' || id === '|' ? { id, label: '' } : GROUPS[id] ? { id, label: GROUPS[id].label } : MENUS.find(m => m.id === id) || STUBS.find(m => m.id === id))).filter(m => !(m && m.id === 'proc' && !procNode)).filter((m): m is { id: string; label: string } => !!m);
        type DI = { key: string; kids?: [string, string][]; label: string; disabled?: boolean; run: () => void; sep?: boolean; col?: boolean; sub?: boolean };
        const SUBM = ['opdcal', 'unauthw', 'wl:cls', 's:subn'];
        const dis = (id: string) => id.startsWith('s:') || id === '-' || id === '|';
        const list: DI[] = mq.trim()
          ? [...MENUS].filter(m => m.label.toLowerCase().includes(mq.trim().toLowerCase())).map(m => ({ key: m.id, label: m.label, disabled: m.id.startsWith('s:'), run: () => { openMenu(m.id); setMq(''); setCat(''); } }))
          : cat === '예약'
            ? [...ms(CATS.find(c => c.name === '예약')?.items || []).map(m => ({ key: m.id, label: m.label, sep: m.id === '-', col: m.id === '|', sub: SUBM.includes(m.id), run: () => { openMenu(m.id); setCat(''); } })), ...(actions || []).filter(a => /^퇴원/.test(a.label)).map(a => ({ key: a.label, label: a.label, disabled: a.disabled, run: () => { a.run(); setCat(''); } }))]
            : (cat === '최근사용' ? ms(recent) : ms(CATS.find(c => c.name === cat)?.items || [])).map((m, k) => ({ key: m.id + k, kids: GROUPS[m.id]?.kids, label: m.label, disabled: dis(m.id), sep: m.id === '-', col: m.id === '|', sub: SUBM.includes(m.id), run: () => { openMenu(m.id); setCat(''); } }));
        const colAt = list.findIndex(x => x.col);
        const showSub = (k: string, el: HTMLElement) => { const r = el.getBoundingClientRect(); setDdSub({ key: k, x: Math.min(r.right + 2, window.innerWidth - 190), y: r.top }); };
        const one = (x: DI) => x.sep ? <div key={x.key} className="ns-ddsep" /> : x.kids ? (
          <button key={x.key} type="button" className={ddSub?.key === x.key ? 'ns-ddon' : ''} aria-haspopup="true" aria-expanded={ddSub?.key === x.key} onMouseEnter={e => showSub(x.key, e.currentTarget)} onClick={e => (ddSub?.key === x.key ? setDdSub(null) : showSub(x.key, e.currentTarget))}>{x.label}<span className="ns-ddarw">{'\u25B8'}</span></button>
        ) : <button key={x.key} type="button" disabled={x.disabled} onMouseEnter={() => ddSub && setDdSub(null)} onClick={x.run}>{x.label}{x.sub && <span className="ns-ddarw">{'\u25B8'}</span>}</button>;
        return createPortal(
          <>
            <button type="button" className="ns-ddbk" style={{ top: 0, zIndex: 9998 }} aria-label="닫기" onClick={() => { setCat(''); setMq(''); setDdSub(null); }} />
            {ddSub && (() => { const g = list.find(x => x.key === ddSub.key); return g?.kids ? <div className="ns-dd ns-ddfly" style={{ left: ddSub.x, top: ddSub.y, zIndex: 10000 }}>{g.kids.map(([id, lb]) => <button key={id} type="button" onClick={() => { openMenu(id); setCat(''); setDdSub(null); }}>{lb}</button>)}</div> : null; })()}
            {colAt >= 0 ? (
              <div className="ns-dd ns-dd3" style={{ left: Math.max(4, Math.min(ddPos.left, window.innerWidth - 640)), top: ddPos.top, zIndex: 9999 }}>
                <div className="ns-ddc">{list.slice(0, colAt).map(one)}</div>
                <div className="ns-ddc">{list.slice(colAt + 1).map(one)}</div>
              </div>
            ) : (
            <div className={`ns-dd ${list.length > 14 && !list.some(x => x.sep) ? 'ns-dd2' : ''}`} style={{ left: list.length > 14 && !list.some(x => x.sep) ? Math.max(4, Math.min(ddPos.left, window.innerWidth - 600)) : ddPos.left, top: ddPos.top, zIndex: 9999, ...(list.length > 14 && !list.some(x => x.sep) ? { gridTemplateRows: `repeat(${Math.ceil(list.length / 2)}, auto)` } : {}) }}>
              {list.map(one)}
              {list.length === 0 && <span className="ns-nnone">내용 없음</span>}
            </div>
            )}
          </>,
          document.body
        );
      })()}
      {(
        <div className="ns-ntabs">
          <span className={!win ? 'ns-on' : ''}>
            <button type="button" title="기본창" onClick={() => { if (win) { setWin2(null); onClose(); } }}>대시보드</button>
          </span>
          {tabs.filter(id => id !== 'todo' && id !== 'proc').map(id => (
            <span key={id} className={win === id || win2 === id ? 'ns-on' : ''}>
              <button type="button" title={win === id ? '누르면 최소화' : '누르면 열기'} onClick={() => { if (win === id) onClose(); else openMenu(id); }}>{winLabel(id)}</button>
              {win2 === id && <button type="button" aria-label="분할 해제" title="분할 해제" onClick={() => setWin2(null)}>▢</button>}
              {win === id && <button type="button" aria-label="최소화" title="최소화" onClick={() => onClose()}>&minus;</button>}
              <button type="button" aria-label="탭 닫기" title="닫기" onClick={() => closeTab(id)}>&times;</button>
            </span>
          ))}
        </div>
      )}

      <div className="ns-ngrid">
        <aside className="ns-nl">
          <div className="ns-qs">
            <div className="ns-nsr">
              <input value={q} onChange={e => { setQ(e.target.value); setQMsg(''); }} onKeyDown={e => e.key === 'Enter' && find()} aria-label="환자번호" placeholder="환자번호" />
              <button type="button" onClick={() => find()}>검색</button>
            </div>
            {qMsg && <p className="ns-nerr ns-qerr" role="status">{qMsg}</p>}
            {opening && <CursorLoading />}
          </div>
          <div className="ns-npt">
            <div className="ns-nph">
              <div className="ns-nh1">
                <span className="ns-nbl">{i.blood || ''}</span>
                <b>{i.name || '이름 없음'}</b>
                {i.ageSex && <span className="ns-nsx">{i.ageSex}</span>}
              </div>
              <div className="ns-nh2">
                {i.ptNo && <span className="ns-nno">{i.ptNo}<button type="button" className="ns-nsum" title="Patient Summary" aria-label="Patient Summary" onClick={() => openMenu('psum')}>&rsaquo;</button></span>}
                <span className="ns-lnk" style={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => openMenu('staff')}>{[DEPTS.find(x => x.code === i.dept)?.code || i.dept, i.ins || '본원'].filter(Boolean).join(' /')}</span>
                <span>{[i.doctor, i.attending].filter(Boolean).join('/')}</span>
              </div>
              <span className="ns-nkind">
                {(() => {
                  const cur = i.ward === '외래' ? '외래' : i.ward === '응급실' ? '응급' : '병동';
                  const lastW = (() => { try { return localStorage.getItem('ehr.lastWard') || ''; } catch { return ''; } })();
                  const wardTo = cur === '병동' ? i.ward || '41병동' : lastW || '41병동';
                  return [['외래', '외래'], ['병동', wardTo], ['응급', '응급']].map(([k, v]) => <button key={k} type="button" className={`${cur === k ? 'on' : ''} k${k}`} aria-pressed={cur === k} onClick={() => router.push(skillMode ? '/ehr/skills' : `/ehr?view=${encodeURIComponent(v)}`)}>{k}</button>);
                })()}
              </span>
              <div className="ns-nic">
                {(() => {
                  const iso = i.iso && i.iso !== '해당 없음' && i.iso !== '없음' ? i.iso : '';
                  const alg = i.allergy && !/^(없음|무|none|-)$/i.test(i.allergy.trim()) ? i.allergy : '';
                  return <>
                    <button type="button" className={`ns-ci ${iso ? 'on-g' : ''} ${chip === '감염' ? 'sel' : ''}`} disabled={!iso} title={iso ? `격리 ${iso}` : ''} onClick={() => openMenu('caution')}>감염</button>
                    <button type="button" className={`ns-ci ${alg ? 'on-o' : ''} ${chip === '알레르기' ? 'sel' : ''}`} disabled={!alg} onClick={() => openMenu('allergy')}><span className="ns-ci2">알레<br />르기</span></button>
                    <span style={{ flex: 1 }} />
                    <button type="button" className="ns-ci ns-cp" disabled title="검체 바코드" aria-label="검체 바코드">|||</button>
                    <span className="ns-cpw">
                      <button type="button" className="ns-ci ns-cp on-p" aria-label="출력" title="출력" onClick={() => setPmOpen(v => !v)}>&#9113;</button>
                      {pmOpen && (
                        <span className="ns-cmm" role="menu" onMouseLeave={() => setPmOpen(false)}>
                          <button type="button" role="menuitem" onClick={() => { setPmOpen(false); openMenu('qr'); }}>환자 QR</button>
                          <button type="button" role="menuitem" onClick={() => { setPmOpen(false); openMenu('sticker'); }}>스티커</button>
                          <button type="button" role="menuitem" onClick={() => { setPmOpen(false); printOrders(); }}>처방</button>
                          <button type="button" role="menuitem" onClick={() => { setPmOpen(false); printBed(); }}>침상카드</button>
                          <button type="button" role="menuitem" onClick={() => { setPmOpen(false); printWarn(); }}>주의라벨</button>
                          {(actions || []).filter(a => !/^퇴원/.test(a.label)).map(a => <button key={a.label} type="button" role="menuitem" disabled={a.disabled} onClick={() => { setPmOpen(false); a.run(); }}>{a.label.replace(/\s?출력$/, '')}</button>)}
                        </span>
                      )}
                    </span>
                    <button type="button" className="ns-ci ns-cp" disabled title="검사결과 보기" aria-label="검사결과 앱 1">PACS</button>
                    <button type="button" className="ns-ci ns-cp" disabled title="검사결과 보기" aria-label="검사결과 앱 2">ECG</button>
                  </>;
                })()}
              </div>
              
            </div>
            <dl className="ns-nkv">
              {i.ward && <><dt>병실</dt><dd>{[i.ward, i.bed].filter(Boolean).join(' ')}</dd></>}
              {dd(i.admit) && !visit && <><dt>입원일자</dt><dd className="ns-sp"><span>{dd(i.admit)}</span>{dayN(i.admit) && <em>HD {dayN(i.admit).replace('일째', '')}</em>}</dd></>}
              {dd(i.admit) && visit && <><dt>{i.ward === '응급실' ? '내원일' : '진료일'}</dt><dd>{dd(i.admit)}</dd></>}
              {data.surgery[0] && dd(data.surgery[0].date) && <><dt>수술일자</dt><dd className="ns-sp"><span>{dd(data.surgery[0].date)}</span>{podN(data.surgery[0].date) && <em>{podN(data.surgery[0].date).replace('POD#', 'POD ')}</em>}</dd></>}
              {dd(i.disDate) && !visit && <><dt>퇴원예정</dt><dd>{dd(i.disDate)}</dd></>}
              {(dxMain || i.dx || data.surgery[0]?.name) && <hr className="ns-dv" />}
              {(dxMain || i.dx) && <><dt>임상진단</dt><dd><button type="button" className="ns-dxb" title="상병등록" onClick={() => openMenu('dxhist')}>{dxMain ? dxMain.name : i.dx}<span aria-hidden="true"> &rsaquo;</span></button></dd></>}
              {data.surgery[0]?.name && <><dt>수술명</dt><dd>{data.surgery[0].name}</dd></>}
            </dl>
            {(() => {
              const v = [...data.vitals].filter(r => r.time).sort((x, y) => (x.at || x.time || '').localeCompare(y.at || y.time || '')).slice(-1)[0];
              const kg = (i.weight || '').replace(/[^\d.]/g, '');
              return (<>
                <div className="ns-bpx ns-pcs"><button type="button" className="ns-pcb" onClick={() => setPcDlg({ ...pcOn })}>환자정보 설정</button></div>
                {pcOn.body && <div className="ns-bpx">
                  <button type="button" className="ns-bph" onClick={() => setBodyOpen(o => !o)} aria-expanded={bodyOpen}>기본신체사항 및 활력징후<span>{bodyOpen ? '\u25B2' : '\u25BC'}</span></button>
                  {bodyOpen && (
                    <dl className="ns-bdl" title="눌러서 신체계측 입력" onClick={() => openMenu('body')}>
                      <dt>신장</dt><dd>{i.height ? `${i.height} cm` : ''}</dd><dt>체중</dt><dd>{kg ? `${kg} kg` : ''}</dd>
                      <dt>혈압</dt><dd>{v?.sbp ? `${v.sbp}/${v.dbp} mmHg` : ''}</dd><dt>맥박</dt><dd>{v?.hr ? `${v.hr} 회/분` : ''}</dd>
                      <dt>체온</dt><dd>{v?.bt ? `${v.bt} \u2103` : ''}</dd><dt>환자반응</dt><dd>{v ? (i.cons || '명료(Alert)') : ''}</dd>
                      <dt>SpO2</dt><dd>{v?.spo2 ? `${v.spo2}%` : ''}</dd>
                    </dl>
                  )}
                </div>}
                {pcOn.addr && <div className="ns-bpx">
                  <div className="ns-bph" style={{ cursor: 'default' }}>주소 및 연락처</div>
                  <dl className="ns-adl">
                    {([['주소', 'addr'], ['휴대폰', 'mobile'], ['집전화', 'tel']] as const).map(([lb, k]) => <Fragment key={k}><dt>{lb}</dt><dd><input aria-label={lb} value={i[k] || ''} onChange={e => setData(d => ({ ...d, info: { ...d.info, [k]: e.target.value } }))} /></dd></Fragment>)}
                  </dl>
                </div>}
              </>);
            })()}
            {(() => {
              const labs: { k: string; c: string; t: string }[] = [
                { k: 'CPR', c: 'red', t: data.cpr.length ? `CPR 기록 ${data.cpr.length}건` : 'CPR 기록 없음' },
                ...flags.map(f => ({ k: f, c: 'org', t: `${f} 고위험` })),
                ...(i.npo === '1' ? [{ k: '금식', c: 'org', t: '금식 중' }] : []),
                { k: '사전연명의료', c: i.advdir ? 'red' : '', t: i.advdir ? '사전연명의료 의향 있음' : '' },
                { k: '취약노인', c: i.frail ? 'red' : '', t: i.frail ? '취약노인' : '' },
                { k: '건강보험', c: 'blue', t: '' },
                { k: '희귀/난치', c: i.rare ? 'blue' : '', t: '' },
                { k: 'refer', c: i.refer ? 'blue' : '', t: '' },
                { k: 'CVR', c: i.cvr ? 'blk' : '', t: '' },
                { k: '연명의료', c: i.lst ? 'blk' : '', t: '' },
                { k: '심평원조회', c: i.hira ? 'blk' : '', t: '' },
                { k: i.other ? `타(${i.other})` : '타(구리)', c: i.other ? 'blk' : '', t: '' },
              ];
              return (
                <div className="ns-lbw">
                  <div className="ns-lbs">{labs.map(l => <button key={l.k} type="button" disabled={!l.t || !l.c || l.c === 'blue' || l.c === 'blk'} className={`ns-lb ${l.c} ${chip === l.k ? 'sel' : ''}`} onClick={() => { if (l.k === 'CPR') { openMenu('cprrec'); return; } const gw = l.k === '낙상' ? '낙상예방 및 관리' : l.k === '욕창' ? '욕창예방 및 관리' : ''; if (gw) { setGrpH(''); setGrpI(''); openMenu(`grp:${gw}`); return; } }}>{l.k}</button>)}</div>

                </div>
              );
            })()}
            {abn.length > 0 && (
              <div className="ns-abn">
                <b>⚠ 활력징후 이상 ({lastV?.time})</b>
                <span>{abn.join(', ')}</span>
                <button type="button" onClick={() => { setNotifyDraft(`활력징후 이상 보고: ${abn.join(', ')}. 확인 부탁드립니다.`); openMenu('staff'); }}>Notify 작성</button>
              </div>
            )}
          </div>
          <div className="ns-ngrp"><button type="button" className="ns-gh" onClick={() => tg('m0')}>메모<em>{fold.m0 ? '▸' : '▾'}</em></button></div>
          {!fold.m0 && <>
          {pcOn.docmemo && <div className="ns-nbox ns-mbox ns-mdoc">
            <button type="button" className="ns-gh" onClick={() => openMenu('docmemo')}>진료메모</button>
            {memoOf('진료메모').slice(-3).reverse().map((m, k) => <p key={k} style={{ cursor: 'pointer' }} onClick={() => openMenu('docmemo')}>{m.cat && <b className="ns-mc">[{catOf(m.cat, '진료메모')}] </b>}{m.title || (m.text || '').split('\n')[0]}</p>)}
            {memoOf('진료메모').length === 0 && <p className="ns-nnone">내용 없음</p>}
          </div>}
          {pcOn.nurcomm && <div className="ns-nbox ns-mbox ns-mnur">
            <button type="button" className="ns-gh" onClick={() => openMenu('comm')}>간호의사소통</button>
            {<>
              {memoOf('간호의사소통').slice(-3).reverse().map((m, k) => <p key={k} style={{ cursor: 'pointer' }} onClick={() => openMenu('comm')}><b className="ns-mc">[{catOf(m.cat)}] </b>{m.title || (m.text || '').split('\n')[0]}</p>)}
              {memoOf('간호의사소통').length === 0 && <p className="ns-nnone">내용 없음</p>}
            </>}
          </div>}
          </>}
          <div className="ns-nbox ns-duty">
            <div className="ns-nd3">
              <select value={ward} onChange={e => setWard(e.target.value)} aria-label="병동">
                {(wards.length ? wards : [i.ward || '']).map(w => <option key={w} value={w}>{w}</option>)}
              </select>
              <select value={team} onChange={e => setTeam(e.target.value)} aria-label="팀">
                {['전체', '1팀', '2팀'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={duty} onChange={e => setDuty(e.target.value)} aria-label="듀티">
                {['D', 'E', 'N'].map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <table className="ns-nlist">
              <thead><tr><th>병실</th><th>환자명</th><th>환자번호</th><th>주치의</th></tr></thead>
              <tbody>
                {panelRows.map(r => (
                  <tr key={r.key} className={r.on ? 'ns-on' : ''} onClick={() => (r.id ? router.push(`/ehr/${r.id}`) : find(r.ptNo))}>
                    <td>{r.bed}</td><td>{r.name}</td><td>{r.ptNo}</td><td>{r.doctor}</td>
                  </tr>
                ))}
                {panelRows.length === 0 && <tr><td colSpan={4} className="ns-nnone">내용 없음</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="ns-tl">
            <h4>진료이력</h4>
            {[...(i.admit ? [{ date: dd(i.admit), kind: i.ward === '외래' ? '외래' : i.ward === '응급실' ? '응급' : '입원', dept: DEPTS.find(x => x.code === i.dept)?.name || i.dept || '', dx: i.dx || '' }] : []), ...data.history.map(h => ({ date: dd(h.date), kind: h.kind || '외래', dept: DEPTS.find(x => x.code === h.dept)?.name || h.dept || '', dx: h.dx || '' }))].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((h, k) => (
              <div key={k} className="ns-tli">
                <i className={`k_${h.kind}`} />
                <div><b>{h.date.slice(5)}</b> <em className={`k_${h.kind}`}>{h.kind}</em> {h.dept}<br /><span>{h.dx}</span></div>
              </div>
            ))}
            {data.history.length === 0 && !i.admit && <p className="ns-nnone">내용 없음</p>}
          </div>
        </aside>

        <aside className={`ns-nf ${figOpen ? '' : 'ns-nfc'}`}>
          <div className="ns-fig">
            <div className="ns-fighd">
              {figOpen && <b>환자 현황</b>}
              <span>
                <button type="button" className="ns-figb" aria-expanded={figOpen} title={figOpen ? '접기' : '환자 현황 펼치기'} onClick={() => setFigOpen(v => !v)}>{figOpen ? '◀' : '▶'}</button>
              </span>
            </div>
            {figOpen && (<>
              <BodyFig dots={bodyDots(data)} width={206} sel={dotSel} onDot={(d, k) => setDotSel(v => (v === k ? -1 : k))} />
              <div className="ns-figl">{(() => { const ds = bodyDots(data); const d = ds[dotSel]; if (!d) return null; return <span><i style={{ background: d.c }} />{d.t}{d.li !== undefined && <button type="button" className="ns-fige" onClick={() => { setLf({ ins: data.lines[d.li!]?.ins || '', chg: data.lines[d.li!]?.chg || '' }); setLdlg(d.li!); }}>삽입, 교환일</button>}</span>; })()}</div>
              <div className="ns-nfs">
                <section className="ns-nfsec dx">
                  <h4>간호진단 / 문제</h4>
                  {data.care.filter(c => (c.st || '진행') === '진행').length === 0 ? <p className="ns-nnone">내용 없음</p> : <ul>{data.care.map((c, k) => ({ c, k })).filter(({ c }) => (c.st || '진행') === '진행').map(({ c, k }) => <li key={k}><button type="button" className="ns-dxl" title="간호계획 열기" onClick={() => { setCareHist(false); setCareSel(k); openMenu('care'); }}>{c.dx}</button></li>)}</ul>}
                </section>
                <section className="ns-nfsec memo">
                  <div className="ns-nftab">
                    <button type="button" className={nfTab === 'memo' ? 'on' : ''} onClick={() => setNfTab('memo')}>참고사항</button>
                    <button type="button" className={nfTab === 'lab' ? 'on' : ''} onClick={() => setNfTab('lab')}>미실시 검사</button>
                  </div>
                  {nfTab === 'memo' ? (
                  (() => { const ms = ordNotes; return ms.length ? <ul>{ms.map((o, k) => <li key={k}>{o.replace(/^※\s*/, '')}</li>)}</ul> : <p className="ns-nnone">내용 없음</p>; })()
                  ) : (
                  (() => {
                    const labs = g.lab.filter(it => it.r.st !== '완료' && it.r.st !== '집계완료' && it.r.pri !== 'D/C');
                    const ap = data.appts.filter(a2 => a2.st !== '취소' && a2.st !== '진료완료');
                    return labs.length + ap.length === 0 ? <p className="ns-nnone">내용 없음</p> : (
                      <table className="ns-rt">
                        <thead><tr><th>검사명</th><th>처방일</th><th>예약일시</th></tr></thead>
                        <tbody>
                          {labs.map((it, k) => <tr key={`l${k}`}><td>{it.r.name}</td><td>{date}</td><td>{it.r.t1 || ''}</td></tr>)}
                          {ap.map((a2, k) => <tr key={`a${k}`}><td>{a2.purpose || a2.dept}</td><td /><td>{a2.date} {a2.time}</td></tr>)}
                        </tbody>
                      </table>
                    );
                  })()
                  )}
                </section>
              </div>
            </>)}
          </div>
        </aside>

        {pcDlg && (
          <div className="ns-pcd" role="dialog" aria-label="환자정보 설정" onClick={() => setPcDlg(null)}>
            <div onClick={e => e.stopPropagation()}>
              <b>환자정보 설정</b>
              {([['환자정보 및 질환정보', ['body', 'addr']], ['메모', ['docmemo', 'nurcomm']]] as const).map(([g, ks]) => (
                <fieldset key={g}><legend>{g}</legend>
                  {ks.map(k => <label key={k}><input type="checkbox" checked={!!pcDlg[k]} onChange={e => setPcDlg({ ...pcDlg, [k]: e.target.checked })} />{PCARDS.find(x => x[0] === k)?.[1]}</label>)}
                </fieldset>
              ))}
              <div className="ns-pcf">
                <button type="button" onClick={() => setPcDlg({ body: true, addr: true, docmemo: true, nurcomm: true })}>초기화</button>
                <span />
                <button type="button" onClick={() => setPcDlg(null)}>취소</button>
                <button type="button" className="ns-pcy" onClick={() => { pcSave(pcDlg); setPcDlg(null); }}>적용</button>
              </div>
            </div>
          </div>
        )}
        <main className={`ns-nc ${actOn ? 'ns-nca' : ''}`}>
          <div className="ns-nhd">
            <span>처방조회</span>
            <button type="button" className="ns-arw" onClick={() => shift(-1)} aria-label="전날">&lt;</button>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="처방조회일" />
            <button type="button" className="ns-arw" onClick={() => shift(1)} aria-label="다음날">&gt;</button>
            <button type="button" className="ns-cmp" onClick={() => setCmp(true)}>처방비교</button>
          </div>
          {ordMsg && <p className="ns-nerr">{ordMsg}</p>}
          {ocs()}
          {dctx && (<>
                  <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setDctx(null)} onContextMenu={e => { e.preventDefault(); setDctx(null); }} />
                  <div className={`ns-fl-m ${cm?.inline ? 'ns-fl-m2' : ''}`} style={{ left: Math.min(dctx.x, (typeof window !== 'undefined' ? window.innerWidth : 1200) - (cm?.inline ? 400 : 210)), top: Math.max(4, Math.min(dctx.y, (typeof window !== 'undefined' ? window.innerHeight : 800) - (dctx.lab ? 130 : 330))), position: 'fixed', zIndex: 41 }}>
                    <div className="ns-fl-c">
                    {dctx.lab ? <>
                      {!dctx.oth && <button type="button" onClick={() => { const n = dctx.name; printDoc('병동검사 안내지', `${head()}<h2>병동검사 안내지</h2><p>검사명: ${esc(n)}</p><p>검사일: ${esc(date)}</p><p>금식, 약 복용, 이동 방법 등은 담당 간호사 안내에 따릅니다.</p>`); setDctx(null); }}>병동검사 안내지 출력</button>}
                      {!dctx.oth && <button type="button" onClick={() => { setToName(dctx.name); openMenu('timeout'); setDctx(null); }}>시술전 타임아웃 체크리스트</button>}
                      {!dctx.oth && <button type="button" onClick={() => { const o = data.orders[dctx.idx] || {}; setSf({ hope: o.hope || '', rsv: o.rsv || '', urg: o.urg === '1' }); setSdlg({ idx: dctx.idx }); setDctx(null); }}>희망, 예약일시 변경</button>}
                      <button type="button" onClick={() => { setVf({ doc: '', text: '', at: hm(), rec: hm(), way: '구두' }); setVdlg({ idx: dctx.idx }); setDctx(null); }}>구두처방 간호입력</button>
                      {data.orders[dctx.idx]?.pri === '구두' && <button type="button" onClick={() => { const at = dctx.idx; setData(d => ({ ...d, orders: d.orders.filter((_, k) => k !== at) })); setDctx(null); }}>구두처방 삭제</button>}
                    </> : <>
                    <button type="button" onClick={() => { const nm = dctx.name.replace(/\s*\d.*$/, '').trim() || dctx.name; setDrugQ(nm); openMenu('druginfo'); setDctx(null); }}>상세조회</button>
                    {data.orders[dctx.idx]?.pri === '추가' && data.orders[dctx.idx]?.st === '추가' && <button type="button" onClick={() => { const at = dctx.idx; setData(d => ({ ...d, orders: d.orders.filter((_, k) => k !== at) })); setDctx(null); }}>1회추가 취소</button>}
                    {([['1회추가', 'add1'], ['투약용량 계산', 'dose'], ['약품 반납', 'ret'], ['구두처방 입력', 'verbal'], ['수가 조회', 'fee'], ['약용법 조회', 'usage'], ['투약 라벨', 'label'], ['투약 설명서', 'guide'], ['투약 이력', 'medrec'], ['약물반응 이상보고', 'allergy']] as const).map(([k, id]) => <button key={k} type="button" onClick={() => { if (id === 'add1') setAddAsk(dctx.idx); else if (id === 'verbal') { setVf({ doc: '', text: '', at: hm(), rec: hm(), way: '구두' }); setVdlg({ idx: dctx.idx }); } else if (id === 'label') onLabel(); else { if (id === 'usage') setUsageQ(usageOf(data.orders[dctx.idx] || {})); if (id) openMenu(id); } setDctx(null); }}>{k}</button>)}
                    </>}
                    </div>
                    {cm?.inline && <div className="ns-fl-c ns-fl-cite">
                      <span className="ns-ccl">간호과정</span>
        <span className="ns-ccg">사정</span>
        <button type="button" className="ns-ccs" onClick={() => { addCite('주관적'); setDctx(null); }}>주관적 자료</button>
        <button type="button" className="ns-ccs" onClick={() => { addCite('객관적'); setDctx(null); }}>객관적 자료</button>
        <span className="ns-ccg">기록</span>
        <button type="button" className="ns-ccs" onClick={() => { addCite('진단'); setDctx(null); }}>진단 관련 요인</button>
        <button type="button" className="ns-ccs" onClick={() => { addCite('수행'); setDctx(null); }}>수행 기록</button>
        <button type="button" className="ns-ccs" onClick={() => { addCite('평가'); setDctx(null); }}>평가 근거</button>
                    </div>}
                  </div>
                </>)}
        </main>

        <aside className={`ns-nr ${rOpen ? '' : 'ns-nrc'}`}>
          <button type="button" className={`ns-figb ns-rfold ${rOpen ? '' : 'ns-rfc'}`} aria-expanded={rOpen} title={rOpen ? '접기' : '펼치기'} onClick={() => setROpen(v => !v)}>{rOpen ? '▶' : '◀'}</button>
          {rOpen && <>
          <div className="ns-nbox">
            <h4 className="ns-nch">체크리스트<span><button type="button" onClick={() => { setChkMode('set'); openMenu('chk'); }}>추가</button><button type="button" onClick={() => { setChkMode('hist'); openMenu('chk'); }}>이력</button></span></h4>
            {(data.forms?.checklist || []).length === 0 && cl.length === 0 && <p className="ns-nnone">내용 없음</p>}
            {(data.forms?.checklist || []).map((c, k) => (
              <div key={`f${c.name}${k}`} className="ns-ckg">
                <div className="ns-ckh"><span>추가</span><b>{c.name}</b></div>
                {c.note && c.note.split('\n').map((t, n) => <p key={n} className="ns-nnone" style={{ margin: '1px 0' }}>{t}</p>)}
                <label className="ns-ncb"><input type="checkbox" checked={!!c.done} onChange={() => setData(d => ({ ...d, forms: { ...d.forms, checklist: (d.forms?.checklist || []).map((x, j) => (j === k ? { ...x, done: x.done ? '' : `${hm()} ${userName}` } : x)) } }))} />{c.done ? `완료 ${c.done}` : '완료'}</label>
              </div>
            ))}
            {cl.map(g => {
              const [kind, ...rest] = g.title.split(', ');
              return (
                <div key={g.title} className="ns-ckg">
                  <div className="ns-ckh"><span>{kind}</span><b>{rest.join(', ')}</b></div>
                  {g.items.map(l => (
                    <label key={l} className="ns-ncb"><input type="checkbox" checked={ck(`${g.title}/${l}`)} onChange={() => toggle(`${g.title}/${l}`)} />{l}</label>
                  ))}
                </div>
              );
            })}
          </div>
          <div className="ns-nbox ns-nb0">
            <div className="ns-fl-b ns-one">
              {([['meal', '식사'], ['sched', '치료일정'], ['cons', '협진'], ['appt', '타과예약']] as const).map(([k, l]) => <button key={k} type="button" className={rt === k ? 'ns-on' : ''} onClick={() => setRt(k)}>{l}</button>)}
            </div>
            <table className={`ns-rt${rt === 'cons' ? ' ns-rtn' : ''}`}>
              <thead><tr>{(rt === 'meal' ? ['구분', '식이', '시작일', '종료일'] : rt === 'sched' ? ['시간', '구분', '내용'] : rt === 'cons' ? ['의뢰일자', '희망과', '희망의', '실시일자'] : ['예약일', '진료과', '의사']).map(h => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {(rt === 'meal' ? [...data.dietord.map(r => [r.kind || '환자', r.type, r.start, r.end]), ...data.memos.filter(m => m.type === '식사발행').map(m => [m.who, `${m.meal} ${m.name}`, m.date, m.end])] : rt === 'sched' ? data.sched.map(r => [r.time, r.kind, r.name]) : rt === 'cons' ? data.consult.map(r => [r.date, r.rdept, r.rdoc, r.perf]) : data.appts.map(r => [r.date, r.dept, r.doc])).map((r, k) => <tr key={k} className={rt === 'meal' ? 'ns-rclk' : ''} onClick={rt === 'meal' ? () => openMenu('dietmgt') : undefined}>{r.map((c, j) => <td key={j}>{c || ''}</td>)}</tr>)}
                {(rt === 'meal' ? [...data.dietord, ...data.memos.filter(m => m.type === '식사발행')] : rt === 'sched' ? data.sched : rt === 'cons' ? data.consult : data.appts).length === 0 && <tr><td colSpan={4} className="ns-nnone">내용 없음</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="ns-nbox ns-nmemo">
            <h4>간호메모</h4>
            <div key={i.ptNo || 'x'}><RichMemo value={sticky >= 0 ? data.memos[sticky].text || '' : ''} onChange={setSticky} /></div>
            <div className="ns-mact"><button type="button" onClick={() => openMenu('memohist')}>이력조회</button><button type="button" className="p" onClick={saveSticky}>저장</button></div>
          </div>
          </>}
        </aside>
      </div>

      <div className="ns-bbar">
        <div>
          {([['마약 처방', 'narcq'], ['약품 반납', 'ret'], ['처치 입력', 'mat'], ['퇴원 계획', 'discharge'], ['환자 분류', 'wl:cls'], ['검사 결과', 'labres'], ['마약 대장', 'narcmg'], ['업무 의뢰', 'cmnreq']] as const).map(([k, id]) => <button key={k} type="button" onClick={() => openMenu(id)}>{k}</button>)}
        </div>
        <div className="ns-bbr">
          <button type="button" className={actOn ? 'ns-bp' : ''} aria-pressed={actOn} onClick={() => setActOn(v => !v)} onContextMenu={e => { e.preventDefault(); setActCtx({ x: Math.min(e.clientX, window.innerWidth - 150), y: e.clientY - 44 }); }}>간호활동</button>
          <button type="button" onClick={printOrders}>처방 출력</button>
          <span className="ns-cm">
            <button type="button" onClick={() => setCmOpen(v => !v)} aria-expanded={cmOpen}>출력</button>
          </span>
          <button type="button" onClick={printBed}>침상카드</button>
          <button type="button" onClick={onLabel}>투약라벨</button>
        </div>
      </div>

      {cmOpen && (
        <div className="ns-nmd" role="dialog" aria-label="공통출력">
          <button type="button" className="ns-nmk" aria-label="닫기" onClick={() => setCmOpen(false)} />
          <div className="ns-nmb">
            <header><b>공통출력</b><button type="button" onClick={() => setCmOpen(false)}>닫기</button></header>
            <div className="ns-nmc">
              <div className="ns-nstep"><b>조회일자</b><span>{date}</span><b>병동</b><span>{i.ward}</span><b>Duty</b><span>{duty}</span></div>
              {CM_OPTS.map(([g, items]) => (
                <div key={g}><p style={{ margin: '8px 0 2px', fontWeight: 700 }}>{g}</p>
<div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 16px' }}>
                  {items.map(k => <label key={k} className="ns-ncb"><input type="checkbox" checked={!!cmSel[k]} onChange={e => setCmSel(c => ({ ...c, [k]: e.target.checked }))} />{k}</label>)}
</div>
                </div>
              ))}
              <div className="ns-nfa"><button type="button" onClick={() => { setCmOpen(false); printSchedule([{ d: data, id: caseId }], date); }}>투약스케줄 (이 환자)</button><button type="button" onClick={() => { setCmOpen(false); printWarn(); }}>주의라벨</button><span style={{ flex: 1 }} /><button type="button" disabled={!Object.values(cmSel).some(Boolean)} onClick={() => { void commonPrint(); }}>출력</button><button type="button" onClick={() => setCmOpen(false)}>종료</button></div>
            </div>
          </div>
        </div>
      )}

      {vdlg && (
        <div className="ns-nmd" role="dialog" aria-label="구두처방 간호입력">
          <button type="button" className="ns-nmk" aria-label="닫기" onClick={() => setVdlg(null)} />
          <div className="ns-nmb">
            <header><b>구두처방 간호입력</b><button type="button" onClick={() => setVdlg(null)}>닫기</button></header>
            <div className="ns-nmc">
              <div className="ns-vf">
                <label><span>처방의</span><input value={vf.doc} onChange={e => setVf(x => ({ ...x, doc: e.target.value }))} placeholder={data.info.doctor || ''} /></label>
                <label><span>전달방법</span><select value={vf.way} onChange={e => setVf(x => ({ ...x, way: e.target.value }))}>{['구두', '전화'].map(o => <option key={o}>{o}</option>)}</select></label>
                <label><span>전달시각</span><input type="time" value={vf.at} onChange={e => setVf(x => ({ ...x, at: e.target.value }))} /></label>
                <label><span>기록시각</span><input type="time" value={vf.rec} onChange={e => setVf(x => ({ ...x, rec: e.target.value }))} /></label>
                <label className="w"><span>처방 내용</span><textarea rows={3} value={vf.text} onChange={e => setVf(x => ({ ...x, text: e.target.value }))} aria-label="처방 내용" /></label>
              </div>
              <div className="ns-nfa"><span style={{ flex: 1 }} /><button type="button" disabled={!vf.text.trim()} onClick={() => { const n: Row = { name: vf.text.trim(), dose: '', unit: '', route: '', cnt: '', pri: '구두', st: '', sd: todayStr, ed: '', vdoc: vf.doc.trim() || data.info.doctor || '', vby: userName, vway: vf.way, vat: vf.at, vrec: vf.rec }; const at = vdlg.idx; setData(d => ({ ...d, orders: [...d.orders.slice(0, at + 1), n, ...d.orders.slice(at + 1)] })); setVdlg(null); }}>저장</button><button type="button" onClick={() => setVdlg(null)}>취소</button></div>
            </div>
          </div>
        </div>
      )}
      {addAsk !== null && data.orders[addAsk] && (
        <div className="ns-nmd" role="dialog" aria-label="1회추가 확인">
          <button type="button" className="ns-nmk" aria-label="닫기" onClick={() => setAddAsk(null)} />
          <div className="ns-nmb" style={{ maxWidth: 460 }}>
            <header><b>1회추가</b><button type="button" onClick={() => setAddAsk(null)}>닫기</button></header>
            <div className="ns-nmc">
              <p style={{ margin: '0 0 12px', lineHeight: 1.55 }}>{data.orders[addAsk].name}<br />1회 추가 처방을 내시겠어요?</p>
              <div className="ns-nfa"><span style={{ flex: 1 }} /><button type="button" onClick={() => { addOnce(addAsk); setAddAsk(null); }}>확인</button><button type="button" onClick={() => setAddAsk(null)}>취소</button></div>
            </div>
          </div>
        </div>
      )}
      {sdlg && (
        <div className="ns-nmd" role="dialog" aria-label="검사 일정">
          <button type="button" className="ns-nmk" aria-label="닫기" onClick={() => setSdlg(null)} />
          <div className="ns-nmb">
            <header><b>희망, 예약일시</b><button type="button" onClick={() => setSdlg(null)}>닫기</button></header>
            <div className="ns-nmc">
              <label className="ns-ncb">희망일시 <input type="datetime-local" value={sf.hope} onChange={e => setSf(x => ({ ...x, hope: e.target.value }))} style={{ marginLeft: 6 }} /></label>
              <label className="ns-ncb">예약일시 <input type="datetime-local" value={sf.rsv} onChange={e => setSf(x => ({ ...x, rsv: e.target.value }))} style={{ marginLeft: 6 }} /></label>
              <label className="ns-ncb"><input type="checkbox" checked={sf.urg} onChange={e => setSf(x => ({ ...x, urg: e.target.checked }))} />응급</label>
              <div className="ns-nfa"><span style={{ flex: 1 }} /><button type="button" onClick={() => { patch(sdlg.idx, { hope: sf.hope, rsv: sf.rsv, urg: sf.urg ? '1' : '' }); setSdlg(null); }}>저장</button><button type="button" onClick={() => setSdlg(null)}>취소</button></div>
            </div>
          </div>
        </div>
      )}

      {ldlg !== null && data.lines[ldlg] && (
        <div className="ns-nmd" role="dialog" aria-label="삽입물 일자">
          <button type="button" className="ns-nmk" aria-label="닫기" onClick={() => setLdlg(null)} />
          <div className="ns-nmb">
            <header><b>{data.lines[ldlg].kind} {data.lines[ldlg].site}</b><button type="button" onClick={() => setLdlg(null)}>닫기</button></header>
            <div className="ns-nmc">
              <label className="ns-ncb">삽입일 <input type="date" value={lf.ins.slice(0, 10)} onChange={e => setLf(x => ({ ...x, ins: e.target.value }))} style={{ marginLeft: 6 }} /></label>
              <label className="ns-ncb">교환일 <input type="date" value={lf.chg.slice(0, 10)} onChange={e => setLf(x => ({ ...x, chg: e.target.value }))} style={{ marginLeft: 6 }} /></label>
              <div className="ns-nfa"><span style={{ flex: 1 }} /><button type="button" onClick={() => { const at = ldlg; setData(d => ({ ...d, lines: d.lines.map((l, j) => (j === at ? { ...l, ins: lf.ins, chg: lf.chg } : l)) })); setLdlg(null); }}>저장</button><button type="button" onClick={() => setLdlg(null)}>취소</button></div>
            </div>
          </div>
        </div>
      )}

      {actCtx && (<>
        <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setActCtx(null)} onContextMenu={e => { e.preventDefault(); setActCtx(null); }} />
        <div className="ns-fl-m" style={{ left: actCtx.x, top: actCtx.y, position: 'fixed', zIndex: 41 }}>
          <button type="button" onClick={() => { setActCtx(null); openMenu('dna'); }}>간호활동 설정</button>
        </div>
      </>)}
      {cmp && <OrderCompare data={data} today={date} onClose={() => setCmp(false)} />}

      {cert && (() => {
        const r = data.orders[cert.idx] || {};
        const pdaAt = (r[cert.key] || '').split('/')[0].trim() || '-';
        const need = ['p', 'd', 'q', 'r', 't'];
        const ok = need.every(k => c5[k]);
        const row = (k: string, label: string) => <label className="ns-ncb"><input type="checkbox" checked={!!c5[k]} onChange={e => setC5(c => ({ ...c, [k]: e.target.checked }))} />{label}</label>;
        return (
          <div className="ns-nmd" role="dialog" aria-label="미인증 투약 확인">
            <button type="button" className="ns-nmk" aria-label="닫기" onClick={() => setCert(null)} />
            <div className="ns-nmb">
              <header><b>미인증 투약 확인</b><button type="button" onClick={() => setCert(null)}>닫기</button></header>
              <div className="ns-nmc">
                <div className="ns-nstep"><b>PDA 스캔 기록</b><span>{pdaAt} {data.info.name}</span></div>
                {row('p', `환자: ${data.info.name || ''}`)}
                {row('d', `약물: ${r.name || ''}`)}
                {row('q', `용량: ${r.dose || ''}${r.unit || ''}`)}
                {row('r', `경로: ${r.route || '-'}`)}
                {row('t', `시간: ${pdaAt} (PDA 스캔 기준)`)}
                <div className="ns-nfa">
                  <button type="button" onClick={() => setCert(null)}>취소</button>
                  <button type="button" className="ns-go" disabled={!ok} onClick={() => { certify(cert.idx, cert.key); setCert(null); }}>투약서명</button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {chk && (() => {
        const r = chk.r;
        const al = (i.allergy || '').replace(/\(.*\)/, '').trim();
        const warn = al && !/^(없음|무|none|-)$/i.test(al) && (r.name || '').toLowerCase().includes(al.toLowerCase());
        const high = HIGH.test(r.name || '');
        const need = ['p', 'd', 'q', 'r', ...(warn ? ['a'] : []), ...(high ? ['h'] : [])];
        const ok = need.every(k => c5[k]);
        const row = (k: string, label: string) => <label className="ns-ncb"><input type="checkbox" checked={!!c5[k]} onChange={e => setC5(c => ({ ...c, [k]: e.target.checked }))} />{label}</label>;
        const REASONS = ['환자 거부', '금식, 검사 예정', '구토, 삼킴 곤란', '활력징후 이상', '처방 확인 필요', '약 미도착', '기타'];
        return (
          <div className="ns-nmd" role="dialog" aria-label="투약 확인">
            <button type="button" className="ns-nmk" aria-label="닫기" onClick={() => setChk(null)} />
            <div className="ns-nmb">
              <header><b>투약 확인</b><button type="button" onClick={() => setChk(null)}>닫기</button></header>
              <div className="ns-nmc">
                {hold === null ? (
                  <>
                    {row('p', `환자: ${i.name || ''}`)}
                    {row('d', `약물: ${r.name}`)}
                    {row('q', `용량: ${r.dose || ''}${r.unit || ''}`)}
                    {row('r', `경로: ${r.route || '-'}`)}
                    <div className="ns-ncb">투약시각 <input type="time" value={doseAt} max={hm()} onChange={e => setDoseAt(e.target.value > hm() ? hm() : e.target.value)} style={{ marginLeft: 6, padding: '0 8px', height: 30, width: 'auto' }} /></div>
                    {warn && <div className="ns-nwarn">{row('a', `알러지 주의: ${i.allergy}. 처방의에게 확인했나요?`)}</div>}
                    {high && <div className="ns-nwarn">{row('h', '고위험 약물: 용량, 농도, 펌프 설정을 둘이서 확인')}</div>}
                    <div className="ns-nfa">
                      <button type="button" onClick={() => setHold('')}>보류</button>
                      <button type="button" onClick={() => setChk(null)}>취소</button>
                      <button type="button" className="ns-go" disabled={!ok || !doseAt || doseAt > hm()} onClick={() => { perform(chk, doseAt); setChk(null); }}>투약서명</button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="ns-nstep"><b>보류 사유</b><span>{r.name}</span></div>
                    <select className="ns-ndq" value={hold} onChange={e => setHold(e.target.value)} aria-label="사유">
                      {['', ...REASONS].map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                    <input className="ns-ndq" value={holdNote} onChange={e => setHoldNote(e.target.value)} aria-label="추가 내용" />
                    <div className="ns-nfa">
                      <button type="button" onClick={() => setHold(null)}>돌아가기</button>
                      <button type="button" className="ns-go" disabled={!hold} onClick={() => { holdDose(chk, hold, holdNote); setChk(null); }}>보류 기록</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {[win, win2 && win && win2 !== win ? win2 : null].map((w, wi) => w && (
        <div key={wi} className={`ns-nwin ${win2 && win ? (wi ? 'ns-sp-b' : 'ns-sp-a') : maxed ? 'ns-max' : ''}`} role="dialog" aria-label={w} style={(() => { const sz = !maxed && !(win2 && win) ? SMALLW[w] : undefined; const st: CSSProperties = { ...(pos && !(win2 && win) ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto', margin: 0 } : {}), ...(sz ? { width: `min(${sz[0]}px, 96vw)`, height: `min(${sz[1]}px, 92vh)` } : {}) }; return Object.keys(st).length ? st : undefined; })()}>
          <header
            onPointerDown={e => {
              if ((e.target as HTMLElement).closest('button')) return;
              const box = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
              const dx = e.clientX - box.left;
              const dy = e.clientY - box.top;
              const move = (ev: PointerEvent) => setPos({ x: Math.max(0, ev.clientX - dx), y: Math.max(0, ev.clientY - dy) });
              const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
              window.addEventListener('pointermove', move);
              window.addEventListener('pointerup', up);
            }}
          >
            <b>{winLabel(w)}</b>
            <span className="ns-wbtn">
              <button type="button" aria-label="최소화" title="최소화 (아래 탭으로)" onClick={() => (w === win ? onClose() : setWin2(null))}>&minus;</button>
              <button type="button" aria-label="최대화" title={maxed ? '이전 크기' : '최대화'} onClick={() => { setMaxed(m => !m); setPos(null); }}>{maxed ? '❐' : '□'}</button>
              <button type="button" aria-label="닫기" title="닫기" onClick={() => closeTab(w)}>&times;</button>
            </span>
          </header>
          <div className="ns-nwb">
            {w.startsWith('grp:') ? (() => {
              const cat = NFG.find(c => c.g === w.slice(4));
              return cat ? <Fragment key={cat.g + grpH + grpI}><GroupRec cat={cat} hours={ALLH} initItem={grpI} defHour={grpH || hm().slice(0, 2)} get={(it, h) => fGet(it, todayS, h)?.text || ''} onSave={(vals, h) => Object.entries(vals).forEach(([it, v]) => fSet(it, todayS, h, v))} onClose={onClose} /></Fragment> : null;
            })() : w === 'qr' ? (
              <QrView data={data} caseId={caseId} />
            ) : w === 'notes' ? (
              <NursingRecord aiId={noteAi ? caseId : undefined} onCare={h => { setCareHist(h); openMenu('care'); }} seed={srSeed} onSeed={() => setSrSeed(null)} data={data} setData={setData} userName={userName} duty={duty} today={date} grpItems={NFG.flatMap(c => c.subs.flatMap(x => x.items))} />
            ) : w === 'patinfo' ? (
              <PatInfo data={data} />
            ) : w === 'dxhist' ? (
              <DxReg data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'surghist' ? (
              <SurgHist data={data} />
            ) : w === 'vacc' ? (
              <VaccHist data={data} />
            ) : w === 'consult' ? (
              <ConsultView data={data} />
            ) : w === 'labres' ? (
              <LabResults data={data} setData={setData} userName={userName} onJump={t => find(t, 'labres')} jumpMsg={qMsg} />
            ) : w === 'medrec' ? (
              (() => {
                const rows: [string, Item][] = [
                  ...(mf === 'all' || mf === 'base' ? g.base.map(x => ['기본', x] as [string, Item]) : []),
                  ...(mf === 'all' || mf === 'med' ? [...g.med.map(x => ['투약', x] as [string, Item]), ...g.prn.map(x => ['PRN', x] as [string, Item])] : []),
                  ...(mf === 'all' || mf === 'lab' ? g.lab.map(x => ['검사', x] as [string, Item]) : []),
                ];
                const kindOf = (r: Row) => (/주사|IV|IM|SC|inj/i.test(`${r.route || ''}${r.name || ''}`) ? '주사약' : /PO|경구/i.test(r.route || '') ? '먹는약' : '');
                const tail = `출력일시 ${date} ${hm()}, 출력자 ${userName}`;
                return (
                  <div className="ns-mr">
                    <div className="ns-fl-b">
                      {([['all', '전체'], ['base', '기본'], ['med', '투약'], ['lab', '검사']] as const).map(([k, l]) => <button key={k} type="button" className={mf === k ? 'ns-on' : ''} onClick={() => setMf(k)}>{l}</button>)}
                      <span style={{ marginLeft: 'auto', fontSize: 13 }}>처방일자 {date}</span>
                    </div>
                    <h4 style={{ textAlign: 'center', margin: '10px 0' }}>투약기록</h4>
                    <table className="ns-rt">
                      <thead><tr>{['병실', '환자번호', '환자명', '종류', '투약구분', '처방명', '용량', '용법'].map(h => <th key={h}>{h}</th>)}</tr></thead>
                      <tbody>
                        {rows.map(([k, it], n) => <tr key={n}><td>{[i.ward, i.bed].filter(Boolean).join(' ')}</td><td>{i.ptNo}</td><td>{i.name}</td><td>{k}</td><td>{kindOf(it.r)}</td><td>{it.r.name}</td><td>{it.r.dose}{it.r.unit}</td><td>{[it.r.route, it.r.cnt || it.r.q].filter(Boolean).join(' ')}</td></tr>)}
                        {rows.length === 0 && <tr><td colSpan={8} className="ns-nnone">내용 없음</td></tr>}
                      </tbody>
                    </table>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 12.5 }}>
                      <span>{tail}</span>
                      <button type="button" className="ns-fl-pb" onClick={() => printDoc('투약기록', `${head()}<table><tr>${['종류', '투약구분', '처방명', '용량', '용법'].map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(([k, it]) => `<tr><td>${k}</td><td>${kindOf(it.r)}</td><td>${esc(it.r.name || '')}</td><td>${esc(`${it.r.dose || ''}${it.r.unit || ''}`)}</td><td>${esc([it.r.route, it.r.cnt || it.r.q].filter(Boolean).join(' '))}</td></tr>`).join('')}</table><p>${esc(tail)}</p>`)}>인쇄</button>
                    </div>
                  </div>
                );
              })()
            ) : w === 'flowsheet' ? (
              <div className="ns-fl" onClick={() => setFCtx(null)}>
                <div className="ns-fl-bar">
                  <b>기간</b><span className="ns-fl-gr">&laquo; &lsaquo;</span>
                  <input value={FDAYS[0] || ''} readOnly aria-label="시작일" /><span>~</span><input value={FDAYS[FDAYS.length - 1] || ''} readOnly aria-label="종료일" />
                  <span className="ns-fl-gr">&rsaquo; &raquo;</span>
                  <i />
                  <input value={i.ptNo || ''} readOnly style={{ width: 90 }} aria-label="환자번호" /><input value={i.name || ''} readOnly style={{ width: 70 }} aria-label="환자명" />
                  <i />
                  <span className="ns-fl-rg">
                    {([['1', '오늘'], ['3', '3일'], ['7', '7일'], ['all', '전체']] as const).map(([k, l]) => <button key={k} type="button" className={fRange === k ? 'ns-on' : ''} onClick={() => setFRange(k)}>{l}</button>)}
                    <button type="button" className={fHide ? 'ns-on' : ''} onClick={() => setFHide(v => !v)}>빈 시간 접기</button>
                  </span>
                  <button type="button" className="ns-fl-ic" aria-label="설정" onClick={() => setFCfg(v => !v)}>&#9881;</button>
                </div>
                {fTab === 'obs' && (
                  <div className="ns-ftr">
                    <div className="ns-fl-b">
                      {([['bt', '체온'], ['bp', '혈압'], ['hr', '맥박'], ['rr', '호흡'], ['spo2', 'SpO2']] as const).map(([k, l]) => <button key={k} type="button" className={fMet === k ? 'ns-on' : ''} onClick={() => setFMet(k)}>{l}</button>)}
                    </div>
                    <FlowTrend series={trendSeries} days={FDAYS} onPick={pickCell} />
                  </div>
                )}
                {fTab === 'obs' && <NurseForm kind="vitals" compact data={data} setData={setData} userName={userName} />}
                <div className="ns-fl-t" ref={flowRef} hidden={fTab === 'lab' || fTab === 'resp' || fTab === 'civ'}
                  onMouseDown={e => { if ((e.target as HTMLElement).closest('input,button')) return; drag.current = { x: e.clientX, l: e.currentTarget.scrollLeft }; }}
                  onMouseMove={e => { if (drag.current && e.buttons === 1) e.currentTarget.scrollLeft = drag.current.l - (e.clientX - drag.current.x); }}
                  onMouseUp={() => { drag.current = null; }} onMouseLeave={() => { drag.current = null; }}>
                  <table>
                    <thead>
                      <tr><th rowSpan={2} colSpan={2} className="ns-fl-c"><div className="ns-fl-s">{([['all', '24H'], ['D', 'D'], ['E', 'E'], ['N', 'N']] as const).map(([k, l]) => <button key={k} type="button" className={fShift === k ? 'ns-on' : ''} onClick={() => setFShift(k)}>{l}</button>)}</div></th>{FDAYS.map(d => <th key={d} colSpan={FR.filter(c => c.d === d).length} className={d === todayS ? 'ns-fl-today' : 'ns-fl-day'}>{d.slice(5).replace('-', '/')} ({'일월화수목금토'[new Date(`${d}T00:00:00`).getDay()]}){d === todayS ? ', 오늘' : ''}{hdOf(d) > 0 && <span className="ns-hd">HD#{hdOf(d)}</span>}</th>)}</tr>
                      <tr>{FR.map(c => c.sum ? <th key={c.d + c.h + 's'} className="ns-fl-sum">{{ D: 'Day', E: 'Eve', N: 'Night' }[c.sum]}<br />합계</th> : <th key={c.d + c.h} className={c.d === todayS && Number(c.h) === vnow().getHours() ? 'ns-fl-nowh' : ''}>{c.h}시</th>)}</tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const isNow = (d: string, h: string) => d === todayS && Number(h) === vnow().getHours();
                        const cellOf = (it: string, c0: FRc, isIO: boolean) => {
                          const { d, h, sum } = c0;
                          const key = d + h + (sum || '');
                          if (sum) {
                            let v = '';
                            if (it === 'I/O Total (mL)' || it === 'Net Balance (mL)') v = [...IN, ...OUT].some(x => sumAny(x, d, sum)) ? String(IN.reduce((a, x) => a + sumItem(x, d, sum), 0) - OUT.reduce((a, x) => a + sumItem(x, d, sum), 0)) : '';
                            else if (it === 'Intake 전체 (mL)') v = IN.some(x => sumAny(x, d, sum)) ? String(IN.reduce((a, x) => a + sumItem(x, d, sum), 0)) : '';
                            else if (it === 'Output 전체 (mL)') v = OUT.some(x => sumAny(x, d, sum)) ? String(OUT.reduce((a, x) => a + sumItem(x, d, sum), 0)) : '';
                            else if (it.startsWith('ivd:')) v = '';
                            else if (IN.includes(it) || OUT.includes(it)) v = sumAny(it, d, sum) ? String(sumItem(it, d, sum)) : '';
                            return <td key={key} className={isIO ? 'ns-fl-sumc' : 'ns-fl-sumg'} style={{ cursor: 'default' }}>{v}</td>;
                          }
                          const c = fGet(it, d, h);
                          const on = fEdit?.it === it && fEdit.h === h && fEdit.d === d;
                          if (it.startsWith('ivd:')) {
                            return <td key={key} style={{ cursor: 'default' }} className={d === todayS && ivAt(it.slice(4), h) ? 'ns-fl-a' : ''}>{d === todayS ? ivAt(it.slice(4), h) : ''}</td>;
                          }
                          if (it === 'Intake 전체 (mL)' || it === 'Output 전체 (mL)') {
                            const L = it.startsWith('Intake') ? IN : OUT;
                            return <td key={key} style={{ cursor: 'default', background: '#faeeb4', fontWeight: 700 }}>{L.some(x => fGet(x, d, h)) ? L.reduce((a, x) => a + fNum(x, d, h), 0) : ''}</td>;
                          }
                          if (it === 'I/O Total (mL)' || it === 'Net Balance (mL)') {
                            const anyIO = [...IN, ...OUT].some(x => fGet(x, d, h));
                            return <td key={key} style={{ cursor: 'default', background: '#f6f8fb', fontWeight: 700 }}>{anyIO ? ioTotal(d, h) : ''}</td>;
                          }
                          const auto = !c ? vitAt(it, d, h) : '';
                          return (
                            <td key={key} className={`${c ? 'ns-fl-v' : auto ? 'ns-fl-a' : ''} ${cellFlag(it, d, h, c ? c.text || '' : auto)} ${isNow(d, h) ? 'ns-fl-now' : ''} ${!c && auto && vitRow(d, h)?.auth === '미인증' ? 'ns-fl-un' : ''}`} title={!c && auto && vitRow(d, h)?.auth === '미인증' ? '미인증 기록 (PDA) — 우클릭 → 인증저장' : undefined} onDoubleClick={() => { if (SCALE_ITEMS[it]) { setFScale({ it, d, h }); return; } setFEdit({ it, d, h }); setFVal(c?.text || auto); }} onContextMenu={e => { e.preventDefault(); e.stopPropagation(); setFCtx({ x: Math.min(e.clientX, window.innerWidth - 260), y: Math.max(4, Math.min(e.clientY, window.innerHeight - 470)), it, d, h }); }}>
                              {on ? <input autoFocus value={fVal} onChange={e => setFVal(e.target.value)} onBlur={() => { fSet(it, d, h, fVal); setFEdit(null); }} onKeyDown={e => { if (e.key === 'Enter') { fSet(it, d, h, fVal); setFEdit(null); } if (e.key === 'Escape') setFEdit(null); }} /> : <>{c?.text || auto}{c?.memo && <sup title={c.memo}>●</sup>}</>}
                            </td>
                          );
                        };
                        if (fTab === 'state') {
                          return NFG.map(cat => {
                            const closed = fColl.includes(cat.g);
                            const hiddenHere = cat.subs.flatMap(x => x.items).filter(x => hid.includes(x));
                            return (
                              <Fragment key={cat.g}>
                                <tr className="ns-fl-g">
                                  <td colSpan={FR.length + 2}>
                                    <span className="ns-fl-gl">
                                      <button type="button" className="ns-fl-tg" onClick={() => setFColl(c => (c.includes(cat.g) ? c.filter(x => x !== cat.g) : [...c, cat.g]))}>{closed ? '⊕' : '⊖'} {FLB[cat.g] || cat.g}</button>
                                      <button type="button" className="ns-fl-bb" onClick={() => setFHidOpen(fHidOpen === cat.g ? null : cat.g)}>숨김항목{hiddenHere.length ? ` (${hiddenHere.length})` : ''}</button>
                                      <button type="button" className="ns-fl-bb" onClick={() => setFGuide(fGuide === cat.g ? null : cat.g)}>기록지침</button>
                                      <button type="button" className="ns-fl-bb" onClick={() => { setGrpH(''); setGrpI(''); openMenu(`grp:${cat.g}`); }}>그룹기록</button>
                                      {cat.g === '욕창예방 및 관리' && ['자세변경', '보고체계', '사정방법', '욕창관리', '상처부위관찰'].map(x => <button key={x} type="button" className="ns-fl-bb" disabled>{x}</button>)}
                                    </span>
                                    {fHidOpen === cat.g && <span className="ns-fl-pop">{hiddenHere.length ? hiddenHere.map(x => <button key={x} type="button" onClick={() => setHid(hid.filter(y => y !== x))}>↩ {x}</button>) : '숨긴 항목이 없습니다. 항목을 우클릭해 "항목숨기기"를 고르세요.'}</span>}
                                    {fGuide === cat.g && <span className="ns-fl-pop">{cat.guide}</span>}
                                  </td>
                                </tr>
                                {!closed && cat.subs.map(sb => {
                                  const its = sb.items.filter(x => !hid.includes(x));
                                  return its.map((it, ix) => (
                                    <tr key={it}>
                                      {ix === 0 && <th className="ns-fl-g1 ns-fl-sub" rowSpan={its.length}>{sb.s}</th>}
                                      <th className="ns-fl-c ns-fl-c2">{FLB[it] || it}{tgtOf(it) && <i className="ns-fl-tgv">목표 {tgtOf(it)!.lo}~{tgtOf(it)!.hi}</i>}</th>
                                      {FR.map(c0 => cellOf(it, c0, false))}
                                    </tr>
                                  ));
                                })}
                              </Fragment>
                            );
                          });
                        }
                        return (fTab === 'io' ? IOG.map(x => ({ ...x, items: x.items.filter(it => (it.startsWith('ivd:') ? itemOn('IV (mL)') : CATALOG.some(c => c.items.includes(it)) ? itemOn(it) : true)) })).filter(x => x.items.length) : FG.filter(x => !['Intake', 'Output', 'I/O Total'].includes(x.g))).map(g => {
                          const closed = fColl.includes(g.g);
                          const isIO = g.g === 'I/O Total' || g.items.some(x => IN.includes(x) || OUT.includes(x));
                          const tog = <><button type="button" className="ns-fl-tg" onClick={() => setFColl(c => (c.includes(g.g) ? c.filter(x => x !== g.g) : [...c, g.g]))}>{closed ? '⊕' : '⊖'} {FLB[g.g] || g.g}</button>{NFG.some(c => c.g === g.g) && <button type="button" className="ns-fl-bb" onClick={() => { setGrpH(''); openMenu(`grp:${g.g}`); }}>그룹기록</button>}</>;
                          if (closed) {
                            return (
                              <tr key={g.g}>
                                <th className="ns-fl-g1">{tog}</th>
                                <th className="ns-fl-c ns-fl-c2">(접힘)</th>
                                <td colSpan={FR.length} style={{ cursor: 'default' }} />
                              </tr>
                            );
                          }
                          return (
                            <Fragment key={g.g}>
                              {g.items.map((it, ix) => (
                                <tr key={it}>
                                  {ix === 0 && <th className="ns-fl-g1" rowSpan={g.items.length}>{tog}</th>}
                                  <th className="ns-fl-c ns-fl-c2">{it.startsWith('ivd:') ? it.slice(4) : FLB[it] || it}{tgtOf(it) && <i className="ns-fl-tgv">목표 {tgtOf(it)!.lo}~{tgtOf(it)!.hi}</i>}</th>
                                  {FR.map(c0 => cellOf(it, c0, isIO))}
                                </tr>
                              ))}
                            </Fragment>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
                {fCfg && (
                  <div className="ns-fl-cfg" style={{ left: 12, top: 56 }} onClick={e => e.stopPropagation()}>
                    <b>이 환자의 Flowsheet 항목</b>
                    {CATALOG.map(c => (
                      <div key={c.g}>
                        <h5>{c.g}{c.fixed ? ' (필수)' : ''}</h5>
                        {c.items.map(it => <label key={it}><input type="checkbox" checked={itemOn(it)} disabled={c.fixed} onChange={() => setCfg(cfgOn.includes(it) ? cfgOn.filter(x => x !== it) : [...cfgOn, it])} />{it}</label>)}
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}><button type="button" className="ns-fl-cl" onClick={() => setFCfg(false)}>닫기</button></div>
                  </div>
                )}
                {fScale && SCALE_ITEMS[fScale.it] && <ScalePick kind={SCALE_ITEMS[fScale.it]} prev={scalePrev(fScale.it, fScale.d, fScale.h)} onClose={() => setFScale(null)} onPick={(t, ans, why) => {
                  const f = fScale;
                  const reasonIt = SCALE_ITEMS[f.it] === 'morse' ? '낙상 평가 사유' : '욕창 평가 사유';
                  fSet(f.it, f.d, f.h, t);
                  fSet(reasonIt, f.d, f.h, why);
                  setData(dd => ({ ...dd, memos: [...dd.memos.filter(m => !(m.type === 'scale' && m.item === f.it && m.date === f.d && m.hour === f.h)), { type: 'scale', date: f.d, item: f.it, hour: f.h, text: `${ans}|${why}`, author: userName }] }));
                  setFScale(null);
                }} />}
                {fCtx && (
                  <div className="ns-fl-m" style={{ left: fCtx.x, top: fCtx.y }} onClick={e => e.stopPropagation()}>
                    <button type="button" onClick={() => { const c = fGet(fCtx.it, fCtx.d, fCtx.h); if (!c) { setFCtx(null); return; } const m = window.prompt('메모', c.memo || ''); if (m !== null) setData(d => ({ ...d, memos: d.memos.map(x => (x === c ? { ...x, memo: m } : x)) })); setFCtx(null); }}>메모(O)</button>
                    <button type="button" onClick={() => { fSet(fCtx.it, fCtx.d, fCtx.h, ''); setFCtx(null); }}>입력값 삭제(P)</button>
                    <button type="button" onClick={() => { setFHist(fCtx.it); setFCtx(null); }}>이력조회(Q)</button>
                    <hr />
                    <button type="button" disabled={isCaut(fCtx.it, fCtx.d, fCtx.h)} onClick={() => { setCaut(fCtx.it, fCtx.d, fCtx.h, true); setFCtx(null); }}>주의설정(Y)</button>
                    <button type="button" disabled={!isCaut(fCtx.it, fCtx.d, fCtx.h)} onClick={() => { setCaut(fCtx.it, fCtx.d, fCtx.h, false); setFCtx(null); }}>주의설정해제(Z)</button>
                    <hr />
                    <button type="button" onClick={() => { const t = tgtOf(fCtx.it); setFTgt({ it: fCtx.it, lo: t?.lo || '', hi: t?.hi || '' }); setFCtx(null); }}>Target 설정(A)</button>
                    <button type="button" disabled={!tgtOf(fCtx.it)} onClick={() => { setTgt(fCtx.it, '', ''); setFCtx(null); }}>Target 설정취소(G)</button>
                    <button type="button" onClick={() => { setFTgtMg(true); setFCtx(null); }}>Target 설정관리(E)</button>
                    <button type="button" onClick={() => { const c = fGet(fCtx.it, fCtx.d, fCtx.h); if (c) { setSrSeed({ time: `${fCtx.d} ${fCtx.h}:00`, line: `${fCtx.h}시 ${fCtx.it} ${c.text}${c.memo ? ` (${c.memo})` : ''}` }); openMenu('notes'); } setFCtx(null); }}>SR(간호기록)보내기(S)</button>
                    <button type="button" disabled>SR(간호기록)보내기[다건](R)</button>
                    <hr />
                    {NFG.some(c => c.subs.some(x => x.items.includes(fCtx.it))) && <button type="button" onClick={() => { setHid([...hid, fCtx.it]); setFCtx(null); }}>항목숨기기(U)</button>}
                    <hr />
                    {NFG.find(c => c.subs.some(x => x.items.includes(fCtx.it))) && <button type="button" onClick={() => { const cg = NFG.find(c => c.subs.some(x => x.items.includes(fCtx.it)))!; setGrpH(fCtx.h); setGrpI(fCtx.it); openMenu(`grp:${cg.g}`); setFCtx(null); }}>그룹기록(W)</button>}
                    <button type="button" disabled>통증관리 기록시간 일괄 수정(X)</button>
                    <hr />
                    {vitRow(fCtx.d, fCtx.h)?.auth === '미인증' && <button type="button" onClick={() => { const vr = vitRow(fCtx.d, fCtx.h); setData(dd => ({ ...dd, vitals: dd.vitals.map(x => (x === vr ? { ...x, auth: '' } : x)) })); setFCtx(null); }}>인증저장 (PDA 입력값)</button>}
                  </div>
                )}
                {fTgt && (
                  <div className="ns-fl-cfg" style={{ left: 40, top: 80 }} onClick={e => e.stopPropagation()}>
                    <b>Target 설정, {FLB[fTgt.it] || fTgt.it}</b>
                    <div className="ns-fl-tgf">
                      <label>하한<input inputMode="decimal" value={fTgt.lo} onChange={e => setFTgt({ ...fTgt, lo: e.target.value.replace(/[^0-9.]/g, '') })} /></label>
                      <label>상한<input inputMode="decimal" value={fTgt.hi} onChange={e => setFTgt({ ...fTgt, hi: e.target.value.replace(/[^0-9.]/g, '') })} /></label>
                    </div>
                    <p style={{ margin: '6px 0 0', color: 'var(--sub-text)', fontSize: 12 }}>범위를 벗어난 값은 빨간색으로 표시해요.</p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 8 }}>
                      <button type="button" onClick={() => setFTgt(null)}>취소</button>
                      <button type="button" className="ns-fl-cl" disabled={!fTgt.lo && !fTgt.hi} onClick={() => { setTgt(fTgt.it, fTgt.lo, fTgt.hi); setFTgt(null); }}>저장</button>
                    </div>
                  </div>
                )}
                {fTgtMg && (
                  <div className="ns-fl-cfg" style={{ left: 40, top: 80 }} onClick={e => e.stopPropagation()}>
                    <b>Target 설정관리</b>
                    {data.memos.filter(m => m.type === 'ftgt').length === 0 ? <p>내용 없음</p> : (
                      <table style={{ minWidth: 0, marginTop: 6 }}><tbody>{data.memos.filter(m => m.type === 'ftgt').map((m, k) => { const [lo, hi] = (m.text || '').split('|'); return <tr key={k}><td>{FLB[m.item || ''] || m.item}</td><td>{lo}~{hi}</td><td><button type="button" onClick={() => setTgt(m.item || '', '', '')}>삭제</button></td></tr>; })}</tbody></table>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}><button type="button" className="ns-fl-cl" onClick={() => setFTgtMg(false)}>닫기</button></div>
                  </div>
                )}
                {fHist && (
                  <div className="ns-fl-cfg" style={{ left: 40, top: 80 }} onClick={e => e.stopPropagation()}>
                    <b>이력조회, {fHist}</b>
                    {(() => {
                      const rows = data.memos.filter(m => m.type === 'flow' && m.item === fHist).sort((a, b) => `${b.date} ${b.hour}`.localeCompare(`${a.date} ${a.hour}`)).slice(0, 14);
                      return rows.length ? <table style={{ minWidth: 0, marginTop: 6 }}><tbody>{rows.map((r, k) => <tr key={k}><td>{(r.date || '').slice(5)} {r.hour}시</td><td>{r.text}</td><td>{r.author}</td></tr>)}</tbody></table> : <p>내용 없음</p>;
                    })()}
                    <button type="button" style={{ marginTop: 6 }} onClick={() => setFHist(null)}>닫기</button>
                  </div>
                )}
                <div className="ns-fl-bt">
                <div className="ns-fl-tabs">
                  {([['obs', '임상관찰'], ['io', 'I/O'], ['state', '간호사정'], ['lab', 'Lab'], ['resp', '호흡치료'], ['civ', 'CIV Medication']] as const).map(([k, l]) => <button key={k} type="button" className={fTab === k ? 'on' : ''} onClick={() => setFTab(k)}>{l}</button>)}
                </div>
                {fTab === 'lab' && <div className="ns-fl-x">{data.labs.filter(l => l.value).length ? (
                  <table style={{ minWidth: 0, width: '100%' }}><thead><tr><th>검사명</th><th>결과</th><th>단위</th><th>일시</th></tr></thead><tbody>{data.labs.filter(l => l.value).map((l, k) => <tr key={k}><td>{l.name}</td><td>{l.value}</td><td>{l.unit}</td><td>{l.time}</td></tr>)}</tbody></table>
                ) : <p className="ns-nnone">내용 없음</p>}</div>}
                {fTab === 'resp' && <div className="ns-fl-x">{(() => {
                  const rr = data.orders.filter(o => o.pri !== 'D/C' && o.st !== '취소' && /O2|산소|nebul|네뷸|흡입|inhal|suction|석션/i.test(o.name || ''));
                  return rr.length ? <table style={{ minWidth: 0, width: '100%' }}><thead><tr><th>처방명</th><th>용량</th><th>경로</th><th>횟수</th></tr></thead><tbody>{rr.map((o, k) => <tr key={k}><td>{o.name}</td><td>{o.dose}{o.unit}</td><td>{o.route}</td><td>{o.cnt}</td></tr>)}</tbody></table> : <p className="ns-nnone">내용 없음</p>;
                })()}</div>}
                {fTab === 'civ' && <div className="ns-fl-x">{(() => {
                  const cv = data.orders.filter(o => o.pri !== 'D/C' && o.st !== '취소' && /^(CIV|IVF)$/i.test((o.route || '').trim()));
                  return cv.length ? <table style={{ minWidth: 0, width: '100%' }}><thead><tr><th>약명</th><th>용량</th><th>경로</th><th>횟수</th></tr></thead><tbody>{cv.map((o, k) => <tr key={k}><td>{o.name}</td><td>{o.dose}{o.unit}</td><td>{o.route}</td><td>{o.cnt}</td></tr>)}</tbody></table> : <p className="ns-nnone">내용 없음</p>;
                })()}</div>}
                <div className="ns-fl-sc">
                  <button type="button" onClick={() => setFCfg(v => !v)}>환자별 항목설정 &rsaquo;</button>
                  <button type="button" onClick={() => openMenu('cprrec')}>CPR &rsaquo;</button>
                  <button type="button" onClick={() => openMenu('vitals')}>V/S 참조 &rsaquo;</button>
                  <button type="button" onClick={() => setFTab('io')}>I/O 참조 &rsaquo;</button>
                  <button type="button" onClick={() => openMenu('labres')}>검사결과 &rsaquo;</button>
                  <button type="button" className="ns-fl-end" onClick={() => onClose()}>종료</button>
                </div>
                </div>
              </div>
            ) : w === 'overview' ? (
              (() => {
                const dots = bodyDots(data);
                return (
                  <div className="ns-ovw">
                  <div className="ns-ov">
                    <BodyFig dots={dots} width={300} onDot={d => { if (d.li !== undefined) { setLf({ ins: data.lines[d.li]?.ins || '', chg: data.lines[d.li]?.chg || '' }); setLdlg(d.li); } }} />
                    <div>
                      <div className="ns-nflags">{flags.length ? flags.map(f => <em key={f}>{f}</em>) : <em>No flags</em>}</div>
                      <h4>간호진단, {data.care.filter(c => (c.st || '진행') === '진행').length}문제</h4>
                      {data.care.filter(c => (c.st || '진행') === '진행').map((c, k) => <p key={k}>{c.dx}</p>)}
                      <h4>삽입물, 라인</h4>
                      {data.lines.map((l, li) => l.st === '제거' ? null : <p key={li} style={{ cursor: 'pointer' }} onClick={() => { setLf({ ins: l.ins || '', chg: l.chg || '' }); setLdlg(li); }}>{l.kind} {l.site} {l.ins && `(삽입 ${l.ins}${l.chg ? `, 교환 ${l.chg}` : ''})`}</p>)}
                      {data.lines.filter(l => l.st !== '제거').length === 0 && <p className="ns-nnone">내용 없음</p>}
                      <h4>상처, 욕창</h4>
                      {data.wounds.map((w, k) => <p key={k}>{w.kind} {w.site}</p>)}
                      {data.wounds.length === 0 && <p className="ns-nnone">내용 없음</p>}
                    </div>
                  </div>
                  <div className="ns-ovd">
                    <h4>간호진단 / 문제</h4>
                    {data.care.filter(c => (c.st || '진행') === '진행').length === 0 ? <p className="ns-nnone">내용 없음</p> : <ul>{data.care.map((c, k) => ({ c, k })).filter(({ c }) => (c.st || '진행') === '진행').map(({ c, k }) => <li key={k}><button type="button" className="ns-dxl" title="간호계획 열기" onClick={() => { setCareHist(false); setCareSel(k); openMenu('care'); }}>{c.dx}</button></li>)}</ul>}
                    <h4>처방 메모</h4>
                    {(() => { const ms = ordNotes; return ms.length ? <ul>{ms.map((o, k) => <li key={k}>{o}</li>)}</ul> : <p className="ns-nnone">내용 없음</p>; })()}
                    <h4>7일 내 미실시 검사</h4>
                    <table className="ns-rt">
                      <thead><tr><th>검사명</th><th>처방일</th><th>예약일시</th></tr></thead>
                      <tbody>
                        {g.lab.filter(it => it.r.st !== '완료' && it.r.st !== '집계완료' && it.r.pri !== 'D/C').map((it, k) => <tr key={`l${k}`}><td>{it.r.name}</td><td>{date}</td><td>{it.r.t1 || ''}</td></tr>)}
                        {data.appts.filter(a2 => a2.st !== '취소' && a2.st !== '진료완료').map((a2, k) => <tr key={`a${k}`}><td>{a2.purpose || a2.dept}</td><td /><td>{a2.date} {a2.time}</td></tr>)}
                        {g.lab.filter(it => it.r.st !== '완료' && it.r.st !== '집계완료').length === 0 && data.appts.length === 0 && <tr><td colSpan={3} className="ns-nnone">내용 없음</td></tr>}
                      </tbody>
                    </table>
                  </div>
                  </div>
                );
              })()
            ) : w === 'adm' ? (
              <>
                <div className="ns-nhd">
                  <button type="button" className="ns-arw" onClick={() => shiftA(-1)} aria-label="전날">&lt;</button>
                  <input type="date" value={adate} onChange={e => setAdate(e.target.value)} aria-label="조회일" />
                  <button type="button" className="ns-arw" onClick={() => shiftA(1)} aria-label="다음날">&gt;</button>
                </div>
                <label className="ns-admw">병동
                  <select value={admW} onChange={e => setAdmW(e.target.value)}>
                    <option value="">전체</option>
                    {Array.from(new Set(admRows(true).concat(admRows(false)).map(r => r.ward).filter((w): w is string => !!w))).sort().map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </label>
                {([['입원', admRows(true).filter(r => !admW || r.ward === admW)], ['퇴원예정', admRows(false).filter(r => !admW || r.ward === admW)]] as const).map(([t, rows]) => (
                  <div key={t}>
                    <h4>{t} ({rows.length})</h4>
                    <table className="ns-nlist">
                      <thead><tr><th>병동</th><th>병상</th><th>환자명</th><th>환자번호</th><th>주치의</th></tr></thead>
                      <tbody>
                        {rows.slice().sort((a, b) => `${a.ward || ''}${a.bed || ''}`.localeCompare(`${b.ward || ''}${b.bed || ''}`, 'ko', { numeric: true })).map(r => <tr key={r.ptNo + t} style={{ cursor: r.id ? 'pointer' : 'default' }} onClick={() => r.id && router.push(`/ehr/${r.id}`)}><td>{r.ward}</td><td>{r.bed}</td><td>{r.name}</td><td>{r.ptNo}</td><td>{r.doctor}</td></tr>)}
                        {rows.length === 0 && <tr><td colSpan={5} className="ns-nnone">내용 없음</td></tr>}
                      </tbody>
                    </table>
                  </div>
                ))}
                <BedTransfer data={data} setData={setData} roster={roster} caseId={caseId} userName={userName} />
              </>
            ) : w === 'dir' ? (
              <div className="ns-org">
                <aside>
                  <input value={dq} onChange={e => setDq(e.target.value)} placeholder="이름, 부서, 내선 검색" aria-label="부서 검색" />
                  {!dq.trim() && ORG.map(g => (
                    <div key={g.name}>
                      <h5>{g.name}</h5>
                      {g.units.map(u => <button key={u.name} type="button" className={orgSel === u.name ? 'ns-on' : ''} onClick={() => setOrgSel(u.name)}>{u.name}<i>{u.ext}</i></button>)}
                    </div>
                  ))}
                </aside>
                <section>
                  {dq.trim() ? (
                    <table className="ns-nlist">
                      <thead><tr><th>부서</th><th>직급</th><th>이름</th><th>내선</th></tr></thead>
                      <tbody>
                        {ORG.flatMap(g => g.units.flatMap(u => [{ u, p: { rank: '대표', name: u.name, ext: u.ext } as { rank: string; name: string; ext: string; role?: string } }, ...u.people.map(p => ({ u, p }))])).filter(({ u, p }) => `${u.name}${p.name}${p.ext}${u.ext}${p.rank}`.includes(dq.trim())).slice(0, 60).map(({ u, p }, k) => <tr key={k}><td>{u.name}</td><td>{p.rank}</td><td>{p.name}</td><td>{p.ext}</td></tr>)}
                      </tbody>
                    </table>
                  ) : (() => {
                    const u = ORG.flatMap(g => g.units).find(x => x.name === orgSel) || ORG[0].units[0];
                    const g = ORG.find(x => x.units.includes(u));
                    return (
                      <>
                        <p className="ns-org-p">{g?.name} › <b>{u.name}</b>, 대표 {u.ext} {u.loc}</p>
                        <table className="ns-nlist">
                          <thead><tr><th>직급</th><th>이름</th><th>내선</th><th>비고</th></tr></thead>
                          <tbody>{u.people.map((p, k) => <tr key={k}><td>{p.rank}</td><td>{p.name}</td><td>{p.ext}</td><td>{p.role || ''}</td></tr>)}</tbody>
                        </table>
                      </>
                    );
                  })()}
                </section>
              </div>
            ) : w === 'bulk' ? (
              <WardBulk head={<><label>병동 <select value={ward} onChange={e => setWard(e.target.value)}>{(wards.length ? wards : [i.ward || '']).map(w => <option key={w} value={w}>{w}</option>)}</select></label><label>팀 <select value={team} onChange={e => setTeam(e.target.value)}>{['전체', '1팀', '2팀'].map(t => <option key={t} value={t}>{t}</option>)}</select></label><label>duty <select value={duty} onChange={e => setDuty(e.target.value)}>{['D', 'E', 'N'].map(d => <option key={d} value={d}>{d}</option>)}</select></label></>} pts={bulkPts} lastWt={p => { const d0 = p.self ? data : ((p.make().data || {}) as Partial<ChartData>); const b = (d0.forms?.body || []).find(r => r.weight); return b?.weight || d0.info?.weight || ''; }} onClose={onClose} onSelf={row => setData(d => ({ ...d, vitals: [...d.vitals, row] }))} />
            ) : w === 'staff' ? (
              <Fragment key={notifyDraft}><StaffWin data={data} setData={setData} userName={userName} duty={duty} draft={notifyDraft} /></Fragment>
            ) : w === 'docreq' ? (
              <DocReqWin data={data} setData={setData} userName={userName} duty={duty} />
            ) : w.startsWith('wl:') ? (
              <WardLists kind={w.slice(3) as 'round' | 'cls' | 'ulcer' | 'proc' | 'work'} roster={roster} ward={i.ward || ''} caseId={caseId} data={data} onClose={onClose} />
            ) : w === 'handoff' ? (
              <Handoff data={data} setData={setData} memo={sticky >= 0 ? data.memos[sticky].text || '' : ''} onMemo={setSticky} />
            ) : w === 'memohist' ? (
              <div className="ns-mh" style={{ padding: 12 }}>
                <div className="q"><b>조회기간</b><input type="date" value={mhF} onChange={e => setMhF(e.target.value)} />~<input type="date" value={mhT} onChange={e => setMhT(e.target.value)} /></div>
                <table>
                  <thead><tr><th style={{ width: 50 }}>No.</th><th style={{ width: 90 }}>입원일자</th><th>메모내용</th><th style={{ width: 80 }}>등록자</th><th style={{ width: 100 }}>등록IP</th><th style={{ width: 130 }}>등록일시</th></tr></thead>
                  <tbody>
                    {(() => { const all = data.memos.filter(m => m.type === '간호메모이력'); return all.map((m, k) => ({ m, n: k + 1 })).filter(({ m }) => (!mhF || (m.time || '').slice(0, 10) >= mhF) && (!mhT || (m.time || '').slice(0, 10) <= mhT)).reverse().map(({ m, n }) => <tr key={n}><td>{n}</td><td>{(data.info.admit || '').slice(0, 10)}</td><td className="t">{(m.text || '').replace(/\*\*|==/g, '')}</td><td>{m.author}</td><td>{m.ip || '10.21.' + (30 + (n % 9)) + '.' + (100 + ((n * 7) % 90))}</td><td>{m.time}</td></tr>); })()}
                    {data.memos.every(m => m.type !== '간호메모이력') && <tr><td colSpan={6} className="ns-nnone">내용 없음</td></tr>}
                  </tbody>
                </table>
              </div>
            ) : w === 'proc' ? (
              <>{procNode}</>
            ) : w === 'rules' ? (
              <Rules />
            ) : w === 'mealq' ? (
              <MealQuery data={data} />
            ) : w === 'bloodmg' ? (
              <BloodMgmt data={data} setData={setData} userName={userName} />
            ) : w === 'dietmgt' ? (
              <DietWin data={data} setData={setData} userName={userName} />
            ) : w === 'unauth' ? (
              <div className="rw-un">
                <table className="ns-nlist">
                  <thead><tr><th>일시</th><th>기록종류</th><th>처방명</th><th>용량</th><th>수행자</th><th /></tr></thead>
                  <tbody>
                    {unauthOrders.map(({ i: oi, k, o }) => <tr key={`${oi}${k}`}><td>{todayStr} {(o[k] || '').slice(0, 5)}</td><td>병동 처방액팅(모바일)</td><td>{o.name}</td><td>{o.dose}{o.unit}</td><td>{(o[k] || '').split('/')[1] || ''}</td><td><button type="button" onClick={() => certify(oi, k)}>인증</button></td></tr>)}
                    {unauthMar.map((m, k) => <tr key={`m${k}`}><td>{m.time}</td><td>병동 처방액팅(모바일)</td><td>{m.name}</td><td>{m.dose}</td><td>{m.by}</td><td><button type="button" onClick={() => certifyMar(m)}>인증</button></td></tr>)}
                    {unauthOrders.length + unauthMar.length === 0 && <tr><td colSpan={6} className="ns-nnone">내용 없음</td></tr>}
                  </tbody>
                </table>
                {unauthOrders.length + unauthMar.length > 0 && <button type="button" className="ns-fl-pb" style={{ marginTop: 8 }} onClick={() => { unauthOrders.forEach(u => certify(u.i, u.k)); unauthMar.forEach(certifyMar); }}>전체 인증</button>}
              </div>
            ) : w === 'usage' ? (
              <UsageWin key={usageQ} initQ={usageQ} onClose={onClose} />
            ) : w === 'caution' ? (
              <CautionWin data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'allergy' ? (
              <AllergyWin data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'nurseinfo' ? (
              <NurseInitWin data={data} setData={setData} />
            ) : w === 'body' ? (
              <BodyWin data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'timeout' ? (
              <TimeoutWin key={toName} data={data} setData={setData} userName={userName} proc={toName} onClose={onClose} />
            ) : w === 'cprrec' ? (
              <CprWin data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'psum' ? (
              <PatientSummary data={data} />
            ) : w === 'dna' ? (
              <DnaWin data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'care' ? (
              <CarePlanWin key={`${careHist}-${careSel}`} initHist={careHist} initCur={careSel} data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'chk' ? (
              <ChecklistWin key={chkMode} initMode={chkMode} data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'dose' ? (
              <DoseCalc data={data} onClose={onClose} />
            ) : w === 'fee' ? (
              <FeeWin onClose={onClose} />
            ) : w === 'narcq' ? (
              <NarcQuery data={data} onClose={onClose} />
            ) : w === 'guide' ? (
              <MedGuide data={data} onClose={onClose} />
            ) : w === 'rxcmp' ? (
              <RxCompare data={data} onClose={onClose} />
            ) : w === 'futsch' ? (
              <FutureSched data={data} onClose={onClose} />
            ) : w === 'sticker' ? (
              <Sticker data={data} onClose={onClose} />
            ) : w === 'wardpt' ? ((wpRows => (
              <div className="wp">
                <div className="wp-f">
                  <label>병동 <select value={wpWard || ward} onChange={e => setWpWard(e.target.value)}>{[...(wards.length ? wards : [i.ward || '']), '응급실'].map(x => <option key={x}>{x}</option>)}</select></label>
                  <label>진료과 <select value={wpDept} onChange={e => setWpDept(e.target.value)}><option value="">전체</option>{DEPTS.map(d => <option key={d.code} value={d.code}>{d.name}</option>)}</select></label>
                  <label>보기 <select value={wpFlt} onChange={e => setWpFlt(e.target.value as '' | 'star' | 'op' | 'iso')}><option value="">전체</option><option value="star">관심환자</option><option value="op">수술환자</option><option value="iso">격리환자</option></select></label>
                  <span>{wpRows.length}명</span>
                  <span className="wp-lg"><i className="wp-c wp-c-iso" />격리 <i className="wp-c wp-c-op" />수술 3일 이내 <i className="wp-c wp-c-st" />관심</span>
                </div>
                <div className="wp-t">
                  <table className="ns-nlist">
                    <thead><tr><th>★</th><th>No</th><th>병동</th><th>환자번호</th><th>R</th><th>환자명</th><th>S/A</th><th>입원/수술</th><th>HD</th><th>POD</th><th>진료과</th><th>지정의</th><th>주치의</th><th>임상진단명</th><th>진료메모</th></tr></thead>
                    <tbody>
                      {wpRows.map((r, k) => {
                        const hd = r.admit ? Math.round((new Date(vToday).getTime() - new Date(r.admit).getTime()) / 86400000) + 1 : '';
                        const pod = r.op ? Math.round((new Date(vToday).getTime() - new Date(r.op).getTime()) / 86400000) : '';
                        return (
                          <tr key={r.ptNo + k} onClick={() => find(r.ptNo)} className={[r.iso ? 'wp-iso' : '', typeof pod === 'number' && pod >= 0 && pod <= 3 ? 'wp-op' : '', wpStar.includes(r.ptNo) ? 'wp-st' : ''].join(' ')} style={{ cursor: 'pointer' }}>
                            <td><button type="button" className={'wp-star' + (wpStar.includes(r.ptNo) ? ' on' : '')} onClick={e => { e.stopPropagation(); toggleStar(r.ptNo); }}>{wpStar.includes(r.ptNo) ? '★' : '☆'}</button></td><td>{k + 1}</td><td>{r.bed}</td><td>{r.ptNo}</td><td>{r.iso ? 'R' : ''}</td><td>{r.name}</td><td>{r.sa}</td>
                            <td>{r.admit}{r.op && <><br />{r.op}</>}</td><td>{hd}</td><td>{typeof pod === 'number' && pod > 0 ? pod : ''}</td>
                            <td>{r.dept}</td><td>{r.doctor}</td><td>{r.att}</td><td className="wp-l">{r.dx}</td><td className="wp-l">{r.memo}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <style>{`.wp-f { display: flex; gap: 14px; align-items: center; margin-bottom: 8px; font-size: 13px; } .wp-t { overflow: auto; max-height: 72vh; } .wp .ns-nlist td, .wp .ns-nlist th { white-space: nowrap; text-align: center; } .wp .ns-nlist td.wp-l { text-align: left; max-width: 260px; overflow: hidden; text-overflow: ellipsis; } .wp tbody tr.wp-op td { background: #eaf2ff; } .wp tbody tr.wp-iso td { background: #fdecec; } .wp tbody tr.wp-st td { background: #fff6d6; } .wp tbody tr:hover td { background: rgba(37,99,235,.14); } .wp-star { border: 0; background: none; cursor: pointer; font-size: 16px; color: #aaa; padding: 0 4px; } .wp-star.on { color: #e6a700; } .wp-lg { margin-left: auto; font-size: 12px; color: #555; display: flex; gap: 8px; align-items: center; } .wp-c { display: inline-block; width: 12px; height: 12px; border: 1px solid #ccc; margin-right: 3px; } .wp-c-iso { background: #fdecec; } .wp-c-op { background: #eaf2ff; } .wp-c-st { background: #fff6d6; }`}</style>
              </div>
            ))(wpRowsF())
            ) : w === 'druginfo' ? (
              <Fragment key={drugQ}><DrugInfo data={data} initial={drugQ} /></Fragment>
            ) : w === 'docmemo' ? (
              <DocMemo data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'comm' ? (
              <CommBoard data={data} setData={setData} userName={userName} duty={duty} onJump={t => find(t, 'comm')} jumpMsg={qMsg} />
            ) : w === 'cmnreq' ? (
              <CommonReq data={data} setData={setData} userName={userName} onMat={() => openMenu('mat')} onClose={onClose} />
            ) : w === 'dcplan' ? (
              <DcPlan data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'matret' ? (
              <MatReturn data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'asmt' ? (
              <AsmtTool roster={roster} ward={i.ward || ''} caseId={caseId} data={data} onClose={onClose} />
            ) : w === 'narcmg' ? (
              <NarcMgmt data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : w === 'lnq' ? (
              <LineTubeView data={data} onClose={onClose} />
            ) : w === 'emracc' ? (
              <EmrAccess userName={userName} ward={i.ward || ''} onClose={onClose} />
            ) : w === 'edu' ? (
              <EduMgr onClose={onClose} />
            ) : w === 'mat' ? (
              <ProcInput data={data} setData={setData} userName={userName} onClose={onClose} />
            ) : (w === 'hist' || w === 'cert' || w === 'cmnstat' || w === 'opdrsv' || w === 'opdcal' || w === 'unauthw') ? (
              <OpdWins kind={w} data={data} setData={setData} roster={roster} ward={i.ward || ''} caseId={caseId} userName={userName} onClose={onClose} />
            ) : (w === 'prn' || w === 'imgrsv') ? (
              <RefLists kind={w} data={data} roster={roster} ward={i.ward || ''} caseId={caseId} onClose={onClose} />
            ) : (w === 'bst' || w === 'bstw' || w === 'miss' || w === 'tfn') ? (
              <WardWins kind={w} roster={roster} ward={i.ward || ''} caseId={caseId} data={data} setData={setData} userName={userName} duty={duty} onClose={onClose} />
            ) : (w === 'vitals' || w === 'nact') ? (
              <NurseForm kind={w} data={data} setData={setData} userName={userName} />
            ) : drawer}
          </div>
        </div>
      ))}

      {isoOpen && <InfectionNotice name={i.name || ''} iso={isoName} onOk={isoOk} />}
      <style>{`
        .ns-nstep { display: flex; align-items: baseline; gap: 8px; margin-top: 6px; }
        .ns-nstep span { color: var(--sub-text); font-size: 12px; }
        .ns-hold { background: rgba(245,158,11,.18); color: #b9770e; }
        .ns-arw.ns-sel { background: var(--primary); color: #fff; }
        .ns-nav { margin-left: auto; display: flex; gap: 8px; align-items: center; padding: 4px 0; flex: none; }
        .ns-nav .back { border: 0; background: #fff; color: #333d4b; border-radius: 999px; padding: 7px 13px; font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; white-space: nowrap; } .ns-nav .back:hover { background: color-mix(in srgb, var(--primary) 14%, #fff); }
        .ns-nmenu .ns-tools { margin-left: auto; display: flex; align-items: center; gap: 8px; padding: 4px 0; }
        .ns-tools .back { border: 1px solid rgba(255,255,255,.35); background: transparent; color: #fff; border-radius: 4px; padding: 5px 10px; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
        .ns-tools .st { color: #cbd5e1; font-size: 12px; }
        .ns-tools .subm { border-radius: 4px; padding: 5px 12px; }
        .ns-tools .mbtn { color: #fff; }
        .ns-nu { border: 1px solid #94a3b8; background: var(--background, #fff); color: var(--text); border-radius: 6px; overflow: clip; font-size: 13px; position: relative; }
        .ns-nmenu { display: flex; flex-wrap: nowrap; overflow-x: auto; align-items: center; gap: 2px; padding: 0 12px; background: color-mix(in srgb, var(--primary) 9%, #fff); border-bottom: 1px solid color-mix(in srgb, var(--primary) 16%, #fff); }
        .ns-nmenu b { color: var(--primary); padding: 0 14px 0 6px; font-weight: 800; }
        .ns-nmenu button { border: 0; background: transparent; color: #333d4b; padding: 13px 12px; font: inherit; font-weight: 600; cursor: pointer; } .ns-nmenu button:hover { color: #191f28; }
        .ns-mq { width: 160px; flex: none; box-sizing: border-box; padding: 8px 14px 8px 34px; border: 0; border-radius: 999px; background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238b95a1' stroke-width='2.4' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='M20 20l-3.5-3.5'/%3E%3C/svg%3E") no-repeat 12px center; font: inherit; font-size: 13px; margin-left: 6px; outline: none; } .ns-mq:focus { box-shadow: 0 0 0 2px var(--primary); }
        .ns-nmenu button:disabled { opacity: .45; cursor: default; }
        .ns-nmenu button { border-radius: 999px; margin: 6px 0; padding: 7px 13px; } .ns-nmenu button.ns-on { background: var(--primary); color: #fff; } .ns-nmenu button:hover:not(.ns-on):not(:disabled) { background: color-mix(in srgb, var(--primary) 14%, #fff); }
        .ns-nsub { display: flex; flex-wrap: wrap; gap: 4px; padding: 6px 10px; background: #eaf0f7; border-bottom: 1px solid var(--border); }
        .ns-nsub button { border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 5px 12px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
        .ns-ntabs { display: flex; align-items: flex-end; gap: 2px; padding: 4px 8px 0; background: #dfe6ee; border-bottom: 1px solid var(--border); position: relative; z-index: 41; height: 34px; box-sizing: border-box; margin-left: 240px; margin-bottom: -34px; overflow-x: auto; }
        .ns-ntabs-e { align-self: center; font-style: normal; font-size: 12px; color: var(--sub-text); }
        .ns-ngrid > *:not(.ns-nl) { padding-top: 46px; box-sizing: border-box; }
        .ns-ntabs { align-items: center; background: #f2f4f6; gap: 6px; padding: 4px 10px; }
        .ns-ntabs span { display: inline-flex; align-items: center; background: #fff; border: 0; border-radius: 999px; padding: 0 4px 0 6px; }
        .ns-ntabs span.ns-on { background: var(--primary); color: #fff; font-weight: 700; }
        .ns-ntabs span:not(.ns-on) { opacity: .9; }
        .ns-ddbk { position: fixed; inset: 0; z-index: 40; border: 0; background: transparent; cursor: default; }
        .ns-dd { position: fixed; z-index: 41; min-width: 170px; max-height: 70vh; overflow-y: auto; display: flex; flex-direction: column; background: #fff; border: 1px solid var(--border); border-radius: 8px; box-shadow: 0 8px 24px rgba(0,0,0,.2); padding: 4px; }
        .ns-dd.ns-dd2 { display: grid; grid-auto-flow: column; grid-template-columns: repeat(2, minmax(260px, auto)); max-height: none; overflow: visible; column-gap: 4px; }
        .ns-dd3 { flex-direction: row; max-height: 80vh; overflow: auto; } .ns-ddc { display: flex; flex-direction: column; min-width: 270px; } .ns-ddc + .ns-ddc { border-left: 1px solid var(--border); }
        .ns-ddsep { height: 1px; background: var(--border); margin: 4px 6px; flex: none; } .ns-dd button { position: relative; } .ns-dd button.ns-ddon { background: #eaf0f7; } .ns-ddfly { min-width: 150px; } .ns-ddarw { position: absolute; right: 10px; font-size: 10px; color: var(--sub-text); }
        .ns-dd button { border: 0; background: transparent; text-align: left; font: inherit; font-size: 13.5px; font-weight: 600; padding: 8px 12px; border-radius: 6px; cursor: pointer; color: var(--text); }
        .ns-dd button:hover:not(:disabled) { background: #eaf0f7; }
        .ns-dd button:disabled { opacity: .4; cursor: default; }
        .ns-ntabs button { border: 0; background: none; font: inherit; font-size: 12.5px; padding: 5px 8px; cursor: pointer; color: inherit; }
        .ns-nmenu .ns-ch { margin-left: auto; color: #e8c97a; }
        .ns-nu { display: flex; flex-direction: column; height: calc(100dvh - var(--ns-top, 64px) - 10px); min-height: 460px; }
        .ns-nu > * { flex: none; }
        .ns-ngrid { display: grid; grid-template-columns: 240px auto minmax(0, 1fr) auto; grid-template-rows: minmax(0, 1fr); flex: 1 1 auto !important; min-height: 0; }
        .ns-ngrid > * { min-height: 0; overflow-y: auto; overflow-x: hidden; }
        .ns-ngrid > .ns-nc { overflow-x: auto; }
        .ns-figl .ns-fige { margin-left: 6px; font: inherit; font-size: 11px; padding: 0 6px; border: 1px solid var(--border); background: #fff; border-radius: 3px; cursor: pointer; }
        .ns-ngrid > .ns-nc.ns-nca { overflow: hidden; } .ns-nca > .ns-otw { flex: 1 1 0; min-height: 0; overflow-y: auto; overflow-anchor: none; } .ns-nca > .ns-act { position: static; flex: none; margin: 0 -12px -10px; }
        .ns-nkv .ns-dxb { all: unset; cursor: pointer; text-align: left; font-weight: inherit; }
        .ns-ci .ns-ci2 { font-size: 8.5px; line-height: 1.05; letter-spacing: -0.05em; }
        .ns-nl, .ns-nf, .ns-nr { scrollbar-width: none; } .ns-nl::-webkit-scrollbar, .ns-nf::-webkit-scrollbar, .ns-nr::-webkit-scrollbar { display: none; }
        .ns-nf { border-right: 1px solid var(--border); padding: 22px 10px 10px; width: 226px; box-sizing: border-box; }
        .ns-nf.ns-nfc { width: 40px; padding: 46px 4px 10px; }
        .ns-fighd { display: flex; justify-content: space-between; align-items: center; gap: 4px; margin-bottom: 6px; font-size: 13px; color: var(--primary); }
        .ns-fighd span { display: inline-flex; gap: 4px; }
        .ns-nfc .ns-fighd { justify-content: center; }
        .ns-nfs { margin-top: 14px; display: flex; flex-direction: column; gap: 8px; }
.ns-mact { display: flex; justify-content: space-between; margin-top: 6px; }
        .ns-mact button { border: 1px solid var(--border); background: #fff; border-radius: 4px; padding: 3px 14px; font: inherit; font-size: 12.5px; cursor: pointer; }
        .ns-mact button.p { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
        .ns-mh table { width: 100%; border-collapse: collapse; min-width: 0 !important; } .ns-mh th, .ns-mh td { border: 1px solid var(--border); padding: 5px 8px; vertical-align: top; } .ns-mh td.t { white-space: pre-wrap; line-height: 1.5; } .ns-mh .q { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; }
        .ns-nftab { display: flex; gap: 4px; margin-bottom: 6px; }
        .ns-nftab { display: inline-flex; gap: 2px; padding: 3px; border-radius: 10px; background: #f2f4f6; margin-bottom: 10px; } .ns-nftab button { border: 0; background: transparent; border-radius: 8px; padding: 5px 12px; font: inherit; font-size: 12.5px; font-weight: 600; color: #6b7684; cursor: pointer; white-space: nowrap; }
        .ns-nftab button.on { background: #fff; color: var(--primary); box-shadow: 0 1px 2px rgba(0,0,0,.08); }
        .ns-nfsec { border: 1px solid #e5e8eb; border-radius: 16px; background: #fff; padding: 14px 16px 14px; font-size: 13px; }
        
        .ns-nfsec h4 { margin: 0 0 5px !important; font-size: 12px !important; font-weight: 800; color: var(--text) !important; display: flex; justify-content: space-between; align-items: center; }
        .ns-nfsec h4 b { font-size: 11px; color: var(--primary); }
        .ns-nfsec ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
        .ns-nfsec li { line-height: 1.45; display: flex; justify-content: space-between; gap: 8px; padding: 3px 0; border-top: 1px solid #eef2f6; }
        .ns-nfsec li:first-child { border-top: 0; padding-top: 0; }
        .ns-nfsec li i { font-style: normal; color: var(--sub-text); font-size: 11.5px; white-space: nowrap; }
        .ns-nfsec li span { min-width: 0; }
        .ns-nl { border-right: 1px solid var(--border); padding: 10px; display: flex; flex-direction: column; gap: 10px; }
        .ns-nr { border-left: 1px solid var(--border); padding: 10px; display: flex; flex-direction: column; gap: 10px; }
        .ns-nc { padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
        .ns-nsr { display: flex; gap: 4px; }
        .ns-nsr input { flex: 1; min-width: 0; border: 1px solid var(--border); border-radius: 6px; padding: 7px 8px; font: inherit; background: var(--background); color: var(--text); }
        .ns-nsr button, .ns-nd3 + * button { border: 1px solid var(--primary); background: var(--primary); color: #fff; border-radius: 6px; padding: 6px 10px; font: inherit; font-weight: 700; cursor: pointer; white-space: nowrap; }
        .ns-nsr button:disabled { opacity: .4; }
        .ns-qs { position: relative; }
        .ns-qerr { position: absolute; left: 0; top: calc(100% + 2px); z-index: 7; background: #fff; border: 1px solid #fca5a5; border-radius: 4px; padding: 3px 10px; white-space: nowrap; font-size: 12px; box-shadow: 0 2px 8px rgba(0,0,0,.12); }
        .ns-qerr.ns-qok { color: var(--primary); border-color: #bcd3ec; }
        .ns-nerr { margin: 0; color: #dc2626; font-size: 12px; }
        .ns-npt { background: var(--muted-background); border: 1px solid var(--border); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 3px; }
        .ns-arw { padding: 4px 10px; border: 1px solid var(--border); background: var(--background); color: var(--primary); font-weight: 700; border-radius: 4px; }
        .ns-npt b { font-size: 20px; }
        .ns-npt span { color: var(--sub-text); }
        .ns-npt { display: block !important; padding: 0 !important; overflow: visible; } .ns-npt .ns-nph { border-radius: 8px 8px 0 0; } .ns-npt .ns-nkv { border-radius: 0 0 8px 8px; padding: 12px 14px; gap: 6px 14px; }
        .ns-nph { display: grid !important; grid-template-columns: 1fr auto; gap: 2px 8px; align-items: center; background: var(--primary) !important; }
        .ns-nph .ns-nh1 { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; } .ns-nph .ns-nh1 b { font-size: 20px; } .ns-nph .ns-nbl { font-weight: 700; color: #fff; font-size: 12px; width: 100%; }
        .ns-nph .ns-nh2 { grid-column: 1; display: flex; flex-wrap: wrap; gap: 2px 8px; color: #fff; font-size: 12.5px; font-weight: 700; } .ns-nph .ns-nh2 span { color: #fff; }
        .ns-nph .ns-nh2 .ns-nno { margin-left: 0; font-size: 14px; border: 0; padding: 0; color: #fff; }
        .ns-nph .ns-nkind { grid-column: 2; grid-row: 1 / span 2; flex-direction: column; margin-top: 0 !important; }
        .ns-nph .ns-nic { grid-column: 1 / -1; display: flex; align-items: center; gap: 6px; background: #fff; margin: 8px -12px 0; padding: 8px 12px; border-bottom: 1px solid #cfdbec; }
        .ns-npt .ns-nph { padding: 10px 12px 0 !important; row-gap: 3px; }
        .ns-nph .ns-nkind button { width: 54px; padding: 2px 0 !important; text-align: center; }
        .ns-nph .ns-nic { justify-content: flex-start; flex-wrap: nowrap; gap: 4px; } .ns-nph .ns-nic > span[style] { flex: 1 1 0; min-width: 0; }
        .ns-ci { width: 28px; height: 28px; flex: 0 1 28px; min-width: 22px; border-radius: 50%; border: 1px solid #cbd5e1; background: #e5e7eb; color: #6b7280; font: inherit; font-size: 10px; font-weight: 700; padding: 0; cursor: pointer; white-space: nowrap; }
        .ns-ci:disabled { cursor: default; } .ns-ci.on-g { background: #6b7280; color: #fff; } .ns-ci.on-o { background: #ea580c; color: #fff; } .ns-ci.on-p, .ns-ci.ns-cp { background: var(--primary); color: #fff; border-color: var(--primary); font-size: 14px; }
        .ns-ci.ns-cp:disabled { background: #cfd6df; border-color: #cfd6df; color: #fff; font-size: 8px; letter-spacing: -0.05em; overflow: hidden; } .ns-ci.sel { box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--primary); }
        .ns-cpw { position: relative; display: inline-block; } .ns-cpw .ns-cmm { right: 0; left: auto; top: 34px; bottom: auto; }
        .ns-nicp { grid-column: 1 / -1; margin: 8px 0 10px; padding: 6px 8px; background: #fff7ed; color: #9a3412; border-radius: 4px; font-size: 12.5px; font-weight: 600; }
        .ns-nph-old { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; padding: 10px 12px; background: linear-gradient(var(--bar-1), var(--bar-2)); }
        .ns-nph b { font-size: 18px; color: #fff; }
        .ns-nph .ns-nsx { color: #cbd5e1; font-size: 12px; }
        .ns-nph .ns-nno .ns-nsum { margin-left: 5px; padding: 0 4px; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 800; cursor: pointer; }
        .ns-nph .ns-nno { margin-left: auto; font-size: 12px; font-weight: 700; color: #e8c97a; border: 1px solid rgba(232,201,122,.5); border-radius: 4px; padding: 1px 7px; }
        .ns-pcs { padding: 6px 12px; text-align: right; } .ns-pcb { border: 0; background: none; color: var(--sub-text); font-size: 12px; cursor: pointer; padding: 0; text-decoration: underline; }
        .ns-adl { display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; margin: 0; padding: 0 12px 10px; font-size: 12.5px; } .ns-adl dt { color: var(--sub-text); align-self: center; } .ns-adl dd { margin: 0; } .ns-adl input { width: 100%; box-sizing: border-box; border: 0; border-bottom: 1px solid var(--border); padding: 2px 0; font-size: 12.5px; background: transparent; }
        .ns-pcd { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.25); display: flex; align-items: center; justify-content: center; } .ns-pcd > div { background: #fff; border: 1px solid var(--border); border-radius: 6px; padding: 14px 16px; width: 320px; max-width: 92vw; display: flex; flex-direction: column; gap: 8px; } .ns-pcd fieldset { border: 1px solid var(--border); border-radius: 4px; margin: 0; padding: 6px 10px 8px; display: flex; flex-direction: column; gap: 4px; font-size: 13px; } .ns-pcd legend { font-size: 12px; color: var(--sub-text); padding: 0 4px; } .ns-pcd label { display: flex; gap: 6px; align-items: center; } .ns-pcf { display: flex; gap: 6px; margin-top: 4px; } .ns-pcf span { flex: 1; } .ns-pcf button { padding: 4px 12px; border: 1px solid var(--border); background: #fff; border-radius: 4px; cursor: pointer; } .ns-pcf .ns-pcy { background: var(--primary); color: #fff; border-color: var(--primary); }
        .ns-bdl { cursor: pointer; } .ns-bdl:hover { background: var(--muted-background, #f2f4f6); }
        .ns-bpx { border-top: 1px solid var(--border); } .ns-bph { all: unset; box-sizing: border-box; width: 100%; display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; font-weight: 700; color: var(--primary); cursor: pointer; font-size: 13px; } .ns-bph span { font-size: 10px; }
        .ns-bpx dl { display: grid; grid-template-columns: auto 1fr auto 1fr; gap: 4px 10px; margin: 0; padding: 0 12px 10px; font-size: 12.5px; } .ns-bpx dt { color: var(--sub-text); } .ns-bpx dd { margin: 0; font-weight: 600; min-height: 1em; }
        .ns-nkv { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; margin: 0; padding: 10px 12px; font-size: 13px; }
        .ns-nkv dt { color: var(--sub-text); font-size: 12px; white-space: nowrap; }
        .ns-nkv dd { margin: 0; font-weight: 600; }
        .ns-nkv dd em { font-style: normal; margin-left: 6px; font-size: 11px; font-weight: 700; color: var(--primary); }
        .ns-nkv { background: #eef3fa; }
        .ns-nkv .ns-two { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 2px 14px; }
        .ns-nkv .ns-two span { display: inline-flex; align-items: baseline; gap: 6px; white-space: nowrap; }
        .ns-nkv .ns-two i { font-style: normal; color: var(--sub-text); font-size: 12px; }
        .ns-nkv .ns-two b { font-size: 13px; font-weight: 600; color: var(--text); }
        .ns-nkv .ns-dv { grid-column: 1 / -1; width: 100%; margin: 3px 0; border: 0; border-top: 1px solid #cfdbec; }
        .ns-nkv dd.ns-sp { display: flex; justify-content: space-between; gap: 8px; }
        .ns-nkv dd.ns-sp em { margin-left: 0; white-space: nowrap; }
        .ns-ot td.ns-dred { color: #dc2626; font-weight: 700; }
        .ns-nph .ns-nkind { flex-basis: 100%; display: flex; gap: 4px; margin-top: 4px; }
        .ns-nph .ns-nkind button { font: inherit; font-size: 11.5px; font-weight: 700; padding: 1px 10px; border-radius: 4px; border: 1px solid rgba(255,255,255,.35); background: transparent; color: #cbd5e1; cursor: pointer; }
        .ns-nph .ns-nkind button.on { color: #fff; border-color: transparent; background: #6b7280; }
        .ns-nph .ns-nkind button.on.k병동 { background: #16a34a; } .ns-nph .ns-nkind button.on.k응급 { background: #dc2626; }
        .ns-ckg { margin-top: 8px; }
        .ns-ckh { display: flex; gap: 8px; align-items: baseline; margin-bottom: 2px; }
        .ns-ckh span { color: var(--sub-text); font-size: 12px; font-weight: 700; white-space: nowrap; }
        .ns-nch { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
        .ns-nch span { display: inline-flex; gap: 3px; }
        .ns-nch button { font: inherit; font-size: 11px; font-weight: 700; padding: 1px 7px; border: 1px solid var(--border); border-radius: 4px; background: #fff; color: var(--text); cursor: pointer; }
        .ns-lbw { padding: 0 12px 10px; }
        .ns-lbs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; }
        .ns-lbs .ns-lb { padding: 3px 0; font-size: 10.5px; letter-spacing: -0.04em; line-height: 1.2; min-height: 26px; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: clip; min-width: 0; }
        .ns-lb:disabled { cursor: default; }
        .ns-lb { font: inherit; font-size: 12px; font-weight: 700; padding: 3px 11px; border-radius: 4px; border: 1px solid var(--border); background: #fff; color: var(--text); cursor: pointer; }
        .ns-lb.red { background: #dc2626; border-color: #dc2626; color: #fff; }
        .ns-lb.org { background: #f97316; border-color: #f97316; color: #fff; }
        .ns-lb.blue { background: #2563eb; border-color: #2563eb; color: #fff; }
        .ns-lb.blk { background: #374151; border-color: #374151; color: #fff; }
        .ns-lb:disabled:not(.red):not(.org):not(.blue):not(.blk) { color: #9aa3b0; background: #f3f5f8; }
        .ns-lb.sel { outline: 2px solid color-mix(in srgb, var(--primary) 45%, transparent); outline-offset: 1px; }
        .ns-lbw p { margin: 6px 0 0; font-size: 12px; color: var(--sub-text); }
        .ns-lnk { border: 0; background: transparent; color: var(--primary); font: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; padding: 0; text-align: left; }
        .ns-npt .ns-nflags { padding: 0 12px 10px; margin-top: 0; }
        .ns-mr { padding: 10px 12px; }
        .ns-fl-pb { font: inherit; font-size: 12.5px; font-weight: 700; padding: 4px 14px; border: 1px solid var(--border); border-radius: 4px; background: #fff; cursor: pointer; }
        .ns-subh td { background: #f3f6fa; font-weight: 700; font-size: 12.5px; color: var(--primary); }
        .ns-nhi { color: #b91c1c !important; }
        .ns-alone { color: #1d4ed8 !important; }
        .ns-fl { position: relative; padding: 10px 12px; position: relative; }
        :where(.ns-nwin, .ns-nr, .ns-nu, .ns-nmenu, .ns-otw, .ns-nbox) select, :where(.ns-nwin, .ns-nr, .ns-nu, .ns-nmenu, .ns-otw, .ns-nbox) input:where(:not([type=checkbox], [type=radio])) { padding: 3px 8px; }
        .ns-nbox button, .ns-nmenu button, .ns-fl-b button, .ns-nwin button, .ns-ntabs button, .ns-ngrp button, .ns-nf button, .ns-dd button { white-space: nowrap; word-break: keep-all; }
        .ns-fl-b { display: flex; flex-wrap: wrap; gap: 4px; }
        .ns-fl-bar { display: flex; align-items: center; gap: 6px; padding: 5px 8px; border-bottom: 1px solid var(--border); background: #f6f8fb; flex-wrap: wrap; font-size: 12.5px; }
        .ns-fl-bar input, .ns-fl-bar select { padding: 2px 6px; border: 1px solid var(--border); border-radius: 3px; background: #fff; font: inherit; width: 100px; }
        .ns-fl-bar select { width: auto; } .ns-fl-bar i { width: 1px; height: 20px; background: var(--border); margin: 0 4px; }
        .ns-fl-gr { color: var(--sub-text); letter-spacing: 2px; }
        .ns-fl-ic { border: 1px solid var(--border); background: #fff; border-radius: 4px; width: 26px; height: 24px; cursor: pointer; padding: 0; }
        .ns-fl-ic:disabled { background: #eceff3; color: #94a3b8; cursor: default; }
        .ns-fl-tabs { display: flex; border-top: 1px solid var(--border); background: #f6f8fb; }
        .ns-fl-tabs button { border: 0; background: transparent; padding: 7px 16px; font: inherit; font-size: 12.5px; cursor: pointer; border-top: 2px solid transparent; white-space: nowrap; }
        .ns-fl-tabs button.on { background: #fff; color: var(--primary); font-weight: 700; border-top-color: var(--primary); }
        .ns-fl-sc .ns-fl-end { margin-left: auto; }
        .ns-fl-sc button:disabled { background: #eceff3; color: #94a3b8; border-color: #dde2e8; cursor: default; }
        .ns-fl-b button { flex: 0 0 auto; }
        .ns-rt th, .ns-nwin th { white-space: nowrap; }
        .ns-nbox h4, .ns-nf h4, .ns-nwin header { word-break: keep-all; }
        .ns-rt { min-width: 0 !important; width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 6px; }
        .ns-rt th, .ns-rt td { border: 1px solid var(--border); padding: 3px 5px; text-align: left; }
        .ns-rt th { background: #f6f8fb; }
        .ns-rtn th, .ns-rtn td { white-space: nowrap; padding: 3px 3px; font-size: 11.5px; }
        .ns-nfsec .ns-rt { margin-top: 0; } .ns-nfsec .ns-rt th, .ns-nfsec .ns-rt td { border: 0; border-top: 1px solid #eef2f6; padding: 3px 4px; } .ns-nfsec .ns-rt th { background: none; border-top: 0; border-bottom: 1px solid var(--border); }
        .ns-ftr { padding: 6px 8px 0; display: flex; flex-direction: column; gap: 6px; } .ns-fl-rg { display: inline-flex; gap: 4px; margin-left: 8px; } .ns-fl-rg button { padding: 2px 9px; border: 1px solid var(--border); background: #fff; border-radius: 4px; cursor: pointer; font-size: 12.5px; } .ns-fl-rg button.ns-on { background: var(--primary); border-color: var(--primary); color: #fff; }
        .ns-fl-t { overflow: auto; cursor: grab; user-select: none; max-height: 70vh; }
        .ns-fl-t:active { cursor: grabbing; }
        .ns-fl .ns-fl-c { position: sticky; left: 0; z-index: 2; background: #f6f8fb; min-width: 150px; text-align: left; }
        .ns-fl thead th { position: sticky; top: 0; background: #eaf0f7; z-index: 4; background-clip: padding-box; box-shadow: inset 0 -1px 0 var(--border), inset -1px 0 0 var(--border); }
        .ns-fl thead th.ns-fl-c { z-index: 6; }
        .ns-fl thead tr:first-child th:not(.ns-fl-c) { height: 28px; box-sizing: border-box; }
        .ns-fl thead tr:nth-child(2) th { top: 28px; }
        .ns-fl-day { background: #dfe6ee !important; border-left: 2px solid #94a3b8 !important; }
        .ns-one { flex-wrap: nowrap !important; gap: 4px; }
        .ns-one button { flex: 1 1 0 !important; min-width: 0; padding-left: 4px !important; padding-right: 4px !important; font-size: 12px !important; }
        .ns-fl thead th.ns-fl-nowh { background: #f59e0b !important; color: #fff; }
        .ns-fl td.ns-fl-now { background-color: #fff6dc; box-shadow: inset 2px 0 0 #f59e0b, inset -2px 0 0 #f59e0b; }
        .ns-fl { display: flex; flex-direction: column; }
        .ns-fl > .ns-fl-b { order: -1; margin: 0 0 8px; }
        .ns-fl-today { background: var(--primary) !important; color: #fff; border-left: 2px solid #94a3b8 !important; }
        .ns-ngrp { display: block; border-top: 1px solid var(--border); padding: 9px 12px 10px; }
        .ns-ngrp > span { display: block; padding: 0 0 5px; font-size: 11.5px; font-weight: 800; color: var(--sub-text); letter-spacing: .02em; }
        .ns-ngrp .ns-nlinks { margin: 0; padding: 0; }
        .ns-nu .ns-gh { display: flex; align-items: center; gap: 6px; width: 100%; padding: 0; border: 0; background: transparent; font: inherit; font-size: 12px; font-weight: 800; color: var(--sub-text); cursor: pointer; text-align: left; }
        .ns-nu .ns-gh em { margin-left: auto; font-style: normal; font-size: 10px; }
        .ns-nu .ns-gh small { font-size: 10.5px; font-weight: 700; background: #e5ebf3; color: #475569; border-radius: 8px; padding: 0 6px; }
        .ns-nu .ns-ngrp { padding: 6px 12px 6px; }
        .ns-nu .ns-ngrp .ns-nlinks { gap: 3px; padding-top: 5px; }
        .ns-nu .ns-ngrp .ns-nlinks button { padding: 1px 7px; font-size: 11.5px; line-height: 1.5; }
        .ns-ngrp .ns-nlinks { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3px; }
        .ns-ngrp .ns-nlinks button { padding: 2px 0; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
        .ns-nu .ns-mbox { margin: 8px 0 0; padding: 7px 10px 4px; border: 1px solid var(--border); border-radius: 8px; background: #fff; }
        .ns-nu .ns-mdoc .ns-gh, .ns-nu .ns-mnur .ns-gh { color: var(--primary); }
        .ns-nu .ns-mbox p { margin: 6px 0 0; font-size: 12.5px; padding-bottom: 5px; border-bottom: 1px dashed var(--border); }
        .ns-nu .ns-mbox p:last-child { border-bottom: 0; padding-bottom: 0; margin-bottom: 4px; }
        .ns-nu .ns-mbox .ns-nsr { margin-top: 6px; }
        .ns-nu .ns-mbox .ns-nsr input { padding: 4px 8px; }
        .ns-nu .ns-mbox .ns-nsr button { padding: 3px 10px; }
        .ns-admw { display: inline-flex; align-items: center; gap: 6px; margin: 6px 0; font-size: 13px; font-weight: 700; }
        .ns-sepv { width: 1px; height: 14px; background: #c5ccd3; margin: 0 4px; flex: none; }
        .ns-fig { display: block; }
        .ns-figb { border: 1px solid var(--border); background: #fff; border-radius: 4px; font: inherit; font-size: 11.5px; padding: 0 7px; cursor: pointer; }
        .ns-figl { display: flex; flex-direction: column; gap: 2px; font-size: 12px; align-self: stretch; }
        .ns-figl i { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }
        .ns-pn { border: 1px solid rgba(255,255,255,.4); background: transparent; color: #fff; border-radius: 4px; font-size: 11px; padding: 1px 6px; cursor: pointer; }
        .ns-pn:disabled { opacity: .3; cursor: default; }
        .ns-abn { margin: 0 12px 8px; padding: 6px 8px; border: 1px solid #ef4444; background: rgba(239,68,68,.08); border-radius: 6px; font-size: 12px; display: flex; flex-direction: column; gap: 4px; }
        .ns-abn b { color: #dc2626; }
        .ns-abn button { align-self: flex-start; border: 1px solid #dc2626; background: #fff; color: #dc2626; border-radius: 4px; padding: 2px 10px; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
        .ns-tl h4 { margin: 4px 0 6px; font-size: 13px; }
        .ns-tli { display: flex; gap: 8px; padding: 6px 0; border-top: 1px solid var(--border); font-size: 12.5px; }
        .ns-tli > i { flex: none; width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; background: #3b82f6; }
        .ns-tli > i.k_입원 { background: #10b981; } .ns-tli > i.k_응급 { background: #ef4444; }
        .ns-tli em { font-style: normal; font-weight: 700; color: #3b82f6; } .ns-tli em.k_입원 { color: #10b981; } .ns-tli em.k_응급 { color: #ef4444; }
        .ns-tli span { color: var(--sub-text); font-size: 12px; }
        .ns-org { display: grid; grid-template-columns: 220px 1fr; gap: 12px; padding: 10px 12px; }
        .ns-org aside { max-height: 70vh; overflow: auto; border: 1px solid var(--border); border-radius: 6px; padding: 6px; }
        .ns-org aside input { width: 100%; margin-bottom: 6px; padding: 6px 8px; font-size: 13px; }
        .ns-org aside h5 { margin: 8px 0 2px; font-size: 12px; color: var(--primary); }
        .ns-org aside button { display: flex; justify-content: space-between; width: 100%; border: 0; background: none; padding: 5px 8px; border-radius: 4px; font: inherit; font-size: 13px; cursor: pointer; text-align: left; }
        .ns-org aside button i { font-style: normal; color: var(--sub-text); font-size: 12px; }
        .ns-org aside button.ns-on { background: var(--primary); color: #fff; }
        .ns-org aside button.ns-on i { color: #dbe7f5; }
        .ns-org-p { margin: 0 0 8px; font-size: 13px; }
        @media (max-width: 700px) { .ns-org { grid-template-columns: 1fr; } }
        .ns-fl-a { color: #2563eb; }
        .ns-fl td.ns-fl-cau { box-shadow: inset 0 0 0 2px #dc2626; } .ns-fl td.ns-fl-out { color: #c62828; font-weight: 700; }
        .ns-fl-tgv { display: block; font-style: normal; font-weight: 400; font-size: 10.5px; color: var(--sub-text); }
        .ns-fl-tgf { display: flex; gap: 10px; margin-top: 8px; } .ns-fl-tgf label { display: flex; flex-direction: column; gap: 3px; font-size: 12px; } .ns-fl-tgf input { width: 80px; padding: 3px 6px; border: 1px solid var(--border); border-radius: 3px; }
        .ns-fl table { min-width: 0; border-collapse: collapse; font-size: 12.5px; width: 100%; }
        .ns-fl th, .ns-fl td { border: 1px solid var(--border); padding: 4px 6px; text-align: center; height: 28px; white-space: nowrap; }
        .ns-fl tbody th { text-align: left; background: #f6f8fb; font-weight: 600; }
        .ns-fl td { min-width: 52px; cursor: cell; }
        .ns-fl td input { width: 48px; padding: 2px 4px; font-size: 12.5px; }
        .ns-fl-s { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 3px; max-width: 170px; white-space: normal; }
        .ns-fl-s button { font: inherit; font-size: 11px; padding: 1px 6px; border: 1px solid var(--border); border-radius: 3px; background: #fff; cursor: pointer; }
        .ns-fl-s button.ns-on { background: var(--primary); color: #fff; border-color: var(--primary); }
        .ns-hd { display: inline-block; margin-left: 6px; padding: 0 6px; border-radius: 8px; background: #fde68a; color: #7c4a03; font-size: 11px; font-weight: 800; }
        .ns-fl-sum { background: #fff2a8 !important; font-size: 11px; line-height: 1.2; }
        .ns-fl-sumc { background: #fff7c2; font-weight: 700; }
        .ns-fl-sumg { background: #f3f4f6; }
        .ns-fl-g1 { position: sticky; left: 0; z-index: 2; background: #c9d9ee !important; min-width: 96px; vertical-align: top; text-align: left !important; }
        .ns-fl-tg { border: 0; background: transparent; font: inherit; font-weight: 800; color: #17324f; cursor: pointer; padding: 0; }
        .ns-fl .ns-fl-c2 { left: 96px; }
        .ns-mc { color: var(--primary); font-weight: 700; }
        .ns-mcs { font: inherit; font-size: 11.5px; max-width: 86px; padding: 2px 2px; }
        .ns-fl-un { font-style: italic; text-decoration: underline dotted; }
        .ns-fl-bb { margin-left: 8px; border: 1px solid #5b6f8a; background: #fff; border-radius: 3px; font: inherit; font-size: 11.5px; padding: 1px 8px; cursor: pointer; }
        .ns-fl-pop { display: inline-block; margin-left: 12px; font-weight: 500; font-size: 12px; position: sticky; left: 260px; }
        .ns-fl-pop button { margin-right: 6px; border: 1px solid var(--border); background: #fff; border-radius: 3px; font: inherit; font-size: 11.5px; cursor: pointer; }
        .ns-fl-sub { font-weight: 600; font-size: 12px; white-space: normal !important; max-width: 110px; }
        .ns-fl-m hr { border: 0; border-top: 1px solid var(--border); margin: 3px 0; }
        .ns-fl-m button:disabled { color: #94a3b8; cursor: default; background: transparent; }
        .ns-fl-bt { position: sticky; bottom: 0; z-index: 5; background: #fff; display: flex; flex-direction: column; max-height: 45vh; box-shadow: 0 -2px 6px rgba(0,0,0,.06); }
        .ns-fl-bt .ns-fl-x { overflow: auto; flex: 1 1 auto; min-height: 0; }
        .ns-fl-sc { display: flex; gap: 6px; margin-top: 0; background: #fff; border-top: 1px solid var(--border); padding: 6px 0; flex: none; }
        .ns-fl-sc button { font: inherit; font-size: 12px; padding: 3px 10px; border: 1px solid var(--border); border-radius: 4px; background: #f6f8fb; cursor: pointer; }
        .ns-fl-x table { border-collapse: collapse; } .ns-fl-x th, .ns-fl-x td { border: 1px solid var(--border); padding: 3px 10px; }
        .ns-fl-v { background: #eef6ff; font-weight: 700; }
        .ns-fl-g td { background: #c9d9ee; color: #17324f; text-align: left; font-weight: 800; cursor: default; border-top: 2px solid #8fa9c9; padding: 0; }
        .ns-fl-gl { position: sticky; left: 0; display: inline-block; padding: 5px 10px; }
        .ns-fl-cfg { position: absolute; z-index: 7; background: #fff; border: 1px solid var(--border); border-radius: 16px; box-shadow: 0 12px 32px rgba(0,0,0,.18); padding: 18px 20px 16px; width: 440px; max-width: calc(100% - 24px); max-height: 70vh; overflow: auto; font-size: 13px; }
        .ns-fl-cfg > b { display: block; font-size: 16px; font-weight: 800; color: #191f28; margin-bottom: 4px; }
        .ns-fl-cfg h5 { margin: 16px 0 8px; font-size: 12.5px; font-weight: 700; color: #6b7684; }
        .ns-fl-cfg label { display: inline-flex; align-items: center; margin: 0 6px 6px 0; padding: 6px 12px; border: 1px solid var(--border); border-radius: 999px; background: #fff; color: #4e5968; cursor: pointer; font-size: 13px; line-height: 1.2; }
        .ns-fl-cfg label input { position: absolute; opacity: 0; pointer-events: none; width: 0; height: 0; margin: 0; }
        .ns-fl-cfg label:has(input:checked) { border-color: var(--primary); color: var(--primary); font-weight: 700; background: #fff; box-shadow: inset 0 0 0 1px var(--primary); }
        .ns-fl-cfg label:has(input:disabled) { opacity: .55; cursor: default; }
        .ns-fl-cfg .ns-fl-cl { background: var(--primary); color: #fff; border: 0; border-radius: 12px; padding: 10px 22px; font: inherit; font-weight: 700; cursor: pointer; }
        .ns-fl-h { font-size: 12px; color: var(--sub-text); margin: 6px 0; }
        .ns-fl-m { position: fixed; z-index: 90; background: #fff; border: 1px solid var(--border); border-radius: 6px; box-shadow: 0 6px 20px rgba(0,0,0,.18); display: flex; flex-direction: column; min-width: 190px; }
        .ns-fl-m button { text-align: left; border: 0; background: none; padding: 5px 14px; font: inherit; font-size: 13px; cursor: pointer; }
        .ns-fl-m button:hover { background: #eef2f7; }
        .ns-fl-c { display: flex; flex-direction: column; min-width: 190px; } .ns-fl-m2 { flex-direction: row; } .ns-fl-cite { border-left: 1px solid #e5e8eb; padding-left: 4px; min-width: 170px; }
        .ns-fl-m button { padding: 7px 14px; }
        .ns-fl-b { display: flex; gap: 6px; margin-top: 8px; }
        .ns-fl-b button { font: inherit; font-size: 12.5px; font-weight: 700; padding: 4px 12px; border: 1px solid var(--border); border-radius: 4px; background: #fff; cursor: pointer; }
        .ns-fl-b button.ns-on { background: var(--primary); color: #fff; border-color: var(--primary); }
        .ns-fl-x p { margin: 3px 0; font-size: 13px; }
        .ns-ovw { padding-bottom: 12px; }
        .ns-ovd { padding: 0 14px; border-top: 1px solid var(--border); margin-top: 6px; }
        .ns-ovd h4 { margin: 12px 0 4px; font-size: 13px; }
        .ns-ovd ul { margin: 0; padding-left: 18px; font-size: 13px; }
        .ns-ov { display: flex; gap: 20px; padding: 14px; align-items: flex-start; }
        .ns-ov h4 { margin: 12px 0 4px; font-size: 13px; }
        .ns-ov p { margin: 2px 0; font-size: 13px; }
        .ns-nlinks { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 12px 8px; }
        .ns-nlinks button { font: inherit; font-size: 12px; font-weight: 700; padding: 3px 9px; border: 1px solid var(--border); border-radius: 4px; background: #fff; cursor: pointer; }
        .ns-nlinks button.ns-on { background: var(--primary); color: #fff; border-color: var(--primary); }
        .ns-nlinks p { flex-basis: 100%; margin: 2px 0 0; font-size: 12px; color: var(--sub-text); }
        .ns-nprt button { background: #f3f6fa; }
        .ns-nflags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
        .ns-nflags em { font-style: normal; font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: rgba(245,158,11,.18); color: #b9770e; }
        .ns-nflags em.ns-al { background: rgba(239,68,68,.14); color: #dc2626; }
        .ns-nbox h4 { margin: 0 0 6px; font-size: 13px; color: var(--sub-text); }
        .ns-nbox p { margin: 0 0 6px; line-height: 1.4; white-space: pre-wrap; }
        .ns-nbox p i { display: block; font-size: 11px; color: var(--sub-text); font-style: normal; }
        .ns-nnone { color: var(--sub-text); margin: 4px 0; font-size: 12.5px; }
        .ns-nd3 { display: flex; gap: 4px; margin-bottom: 6px; }
        .ns-nd3 select, .ns-nd3 input { min-width: 0; border: 1px solid var(--border); border-radius: 6px; padding: 6px; font: inherit; background: var(--background); color: var(--text); }
        .ns-nd3 select { flex: 1; } .ns-nd3 select:last-child { flex: 0 0 56px; }
        .ns-nlist { width: 100%; min-width: 0; table-layout: fixed; border-collapse: collapse; font-size: 12.5px; }
        .ns-nlist td, .ns-nlist th { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ns-nlist th { text-align: left; color: var(--sub-text); font-weight: 600; padding: 4px; border-bottom: 1px solid var(--border); }
        .ns-nlist td { padding: 5px 4px; border-bottom: 1px solid var(--border); }
        .ns-nlist tbody tr { cursor: pointer; }
        .ns-nlist tr.ns-on { background: color-mix(in srgb, var(--primary) 12%, transparent); font-weight: 700; }
        .ns-nhd { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
        .ns-nhd span { font-weight: 700; }
        .ns-nhd input { border: 1px solid var(--border); border-radius: 6px; padding: 5px 8px; font: inherit; background: var(--background); color: var(--text); }
        .ns-nhd .ns-cmp { margin-left: auto; border: 1px solid var(--border); background: transparent; color: inherit; border-radius: 6px; padding: 6px 12px; font: inherit; cursor: pointer; }
        .ns-otw { overflow-x: auto; }
        .ns-ocs .ns-ot { min-width: 760px; }
        .ns-ocb td { background: #eef1f6; color: var(--text); text-align: left; font-weight: 700; padding: 5px 10px; border-left: 4px solid var(--primary) !important; }
        .ns-ocb td .ns-ocb-b { float: right; border: 1px solid var(--border); background: #fff; border-radius: 8px; padding: 2px 12px; font: inherit; font-size: 12px; font-weight: 600; color: var(--primary); cursor: pointer; }
        .ns-ocb td em { font-style: normal; font-weight: 400; color: var(--sub-text); margin-left: 8px; font-size: 12px; }
        .ns-ocq { text-align: center; color: var(--sub-text); width: 34px; }
        .ns-ocn { min-width: 74px; }
        .ns-nr .ns-nbox.ns-nb0 { border: 0; box-shadow: none; padding: 0; background: transparent; }
        .ns-rclk { cursor: pointer; }
        .ns-rclk:hover td { background: color-mix(in srgb, var(--primary) 6%, transparent); }
        .ns-ocs-c { text-align: center; white-space: nowrap; padding: 0 !important; position: relative; height: 30px; }
        .ns-ocs-c > .ns-sl { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; width: auto; height: auto; margin: 0; border: 0; border-radius: 0; box-sizing: border-box; }
        .ns-ocs-c > .ns-sl-wait { opacity: 1; color: var(--muted, #94a3b8); background: transparent; }
        .ns-ocs-c > .ns-sl-next { background: color-mix(in srgb, var(--primary) 8%, transparent); }
        .ns-ocg i { display: block; font-style: normal; font-size: 11px; font-weight: 700; }
        .ns-ot td.ns-otn .ns-onote { display: block; margin-top: 2px; color: #c0267c; font-size: 12.5px; font-weight: 400; }
        .ns-ocm td { border-top: 0 !important; color: #c0267c; font-size: 12.5px; padding-top: 0 !important; }
        .ns-ocs .ns-subh td { background: #f2f6f8; font-weight: 700; color: var(--primary); }
        .ns-ot { width: 100%; min-width: 560px; table-layout: auto; border-collapse: collapse; font-size: 13px; }
        .ns-ot thead th { position: sticky; top: 0; z-index: 6; height: 28px; box-sizing: border-box; background-clip: padding-box; box-shadow: inset 0 1px 0 var(--border), inset 0 -1px 0 var(--border); }
        .ns-ocs-c { z-index: 0; }
        .ns-ocs .ns-ot { border-collapse: separate; border-spacing: 0; border-top: 1px solid var(--border); border-left: 1px solid var(--border); }
        .ns-ocs .ns-ot th, .ns-ocs .ns-ot td { border-width: 0 1px 1px 0; }
        .ns-ocs .ns-ot thead th { box-shadow: none; line-height: 18px; padding-top: 0; padding-bottom: 0; }
        .ns-dxl { border: 0; background: none; padding: 0; font: inherit; color: inherit; text-align: left; cursor: pointer; } .ns-dxl:hover { color: var(--primary); text-decoration: underline; text-underline-offset: 3px; }
        .ns-ot th { background: var(--muted-background); border: 1px solid var(--border); padding: 5px 8px; font-size: 12px; white-space: nowrap; }
        .ns-ot td { border: 1px solid var(--border); padding: 6px 8px; vertical-align: top; }
        .ns-ot td.ns-otn { min-width: 180px; }
        .ns-ot td:not(.ns-otn) { white-space: nowrap; word-break: keep-all; }
        .ns-ot td.ns-otn b { display: block; }
        .ns-ot td.ns-msg b { font-weight: 400; }
        .ns-ot td.ns-otn i { font-style: normal; font-size: 11px; font-weight: 700; color: var(--primary); }
        .ns-ot td.ns-otn em { display: block; font-style: normal; font-size: 12px; color: #b9770e; }
        .ns-ot td.ns-ots { min-width: 130px; }
        .ns-chg { display: block; color: #dc2626; font-size: 11.5px; }
        .ns-ot td.ns-otst .ns-sl { display: block; margin: 2px auto; }
        .ns-ot td.ns-otst { text-align: center; white-space: normal; font-weight: 700; color: var(--sub-text); }
        .ns-ot tr.ns-x b { text-decoration: line-through; opacity: .6; }
        .ns-sl { display: inline-block; margin: 0 4px 4px 0; padding: 3px 9px; border-radius: 4px; border: 1px solid var(--border); background: transparent; color: var(--text); font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
        .ns-sl:disabled { cursor: default; }
        .ns-sl-un { outline: 2px solid #dc2626; outline-offset: -1px; background: #fff0f0 !important; color: #b91c1c !important; }
        .ns-sl-done { background: rgba(16,185,129,.14); border-color: rgba(16,185,129,.4); color: #047857; }
        .ns-sl-next { border-color: var(--primary); color: var(--primary); }
        .ns-sl-late { border-color: #dc2626; color: #dc2626; background: rgba(239,68,68,.1); }
        .ns-sl-wait { opacity: .5; }
        .ns-nsec h3 { margin: 0; padding: 6px 10px; background: #ececec; color: #111; text-align: center; font-size: 14px; border: 1px solid #aaa; }
        .ns-nrow { display: flex; gap: 10px; justify-content: space-between; align-items: flex-start; padding: 8px 6px; border-bottom: 1px solid var(--border); }
        .ns-nrow.ns-x .ns-nm b { text-decoration: line-through; opacity: .6; }
        .ns-nm { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding-top: 12px; }
        .ns-nr { padding-top: 12px; width: 240px; box-sizing: border-box; }
        .ns-nr { position: relative; }
        .ns-nr .ns-nbox.ns-nmemo { position: sticky; bottom: 0; margin-top: auto; z-index: 3; background: #fff; border: 0; border-top: 2px solid var(--primary); border-radius: 0; box-shadow: 0 -3px 8px rgba(0,0,0,.08); padding: 8px 10px; flex: none; }
        .ns-nr .ns-nbox.ns-nmemo { flex: none; display: flex; flex-direction: column; height: 33vh; min-height: 190px; box-sizing: border-box; }
        .ns-nmemo > div:not(.ns-mact) { flex: 1; display: flex; flex-direction: column; min-height: 0; }
        .ns-nmemo > div:not(.ns-mact) > * { flex: 1; min-height: 0; display: flex; flex-direction: column; }
        .ns-nmemo .rm-ed { flex: 1; min-height: 90px; max-height: none; overflow-y: auto; }
        .ns-nr .ns-nbox.ns-nmemo { padding: 6px 3px; }
        .ns-nmemo h4 { padding-left: 4px; }
        .ns-nmemo .rm-ed { padding: 12px 14px; border-radius: 14px; scrollbar-width: none; -ms-overflow-style: none; }
        .ns-nmemo .ns-mact { display: flex; justify-content: space-between; margin-top: 8px; padding: 0 4px; } .ns-nmemo .ns-mact button { border: 0; border-radius: 999px; padding: 8px 16px; background: #f2f4f6; color: #4e5968; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; } .ns-nmemo .ns-mact button.p { background: var(--primary); color: #fff; }
        .ns-nmemo .rm-ed::-webkit-scrollbar { display: none; }
        .ns-nr .ns-nbox { background: #fff; border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; box-shadow: 0 1px 2px rgba(15,23,42,.06); }
        .ns-nr .ns-nbox h4 { color: var(--primary); }
        .ns-nr .ns-nbox:first-of-type h4 { padding-right: 30px; }
        .ns-nr .ns-rfold { position: absolute; top: 18px; right: 18px; z-index: 1; line-height: 18px; }
        .ns-nr .ns-rfold.ns-rfc { position: static; align-self: center; }
        .ns-nr.ns-nrc { width: 40px; padding: 12px 4px; }
        .ns-nm span { color: var(--sub-text); font-size: 12px; }
        .ns-nm em { font-style: normal; font-size: 12px; color: #b9770e; }
        .ns-nd { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 4px; max-width: 55%; }
        .ns-nd button { border: 1px solid var(--border); background: transparent; color: inherit; border-radius: 6px; padding: 5px 10px; font: inherit; font-size: 12.5px; cursor: pointer; }
        .ns-nd .ns-go { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
        .ns-chip { font-size: 12px; padding: 3px 8px; border-radius: 999px; background: rgba(16,185,129,.14); color: #047857; font-weight: 700; white-space: nowrap; }
        .ns-chip.ns-x { background: rgba(100,116,139,.2); color: #475569; }
        .ns-nft { display: flex; justify-content: flex-end; border-top: 1px solid var(--border); padding-top: 8px; margin-top: auto; }
        .ns-nft button { border: 1px solid #aaa; background: #ececec; color: #111; border-radius: 6px; padding: 8px 16px; font: inherit; font-weight: 600; cursor: pointer; }
        .ns-vf { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 12px; }
        .ns-vf label { display: flex; flex-direction: column; gap: 4px; min-width: 0; } .ns-vf label.w { grid-column: 1 / -1; }
        .ns-vf span { font-size: 12px; color: var(--sub-text); font-weight: 600; }
        .ns-vf input, .ns-vf select, .ns-vf textarea { width: 100%; box-sizing: border-box; height: 34px; padding: 0 10px; font: inherit; font-size: 14px; border: 1px solid var(--border); border-radius: 4px; background: #fff; }
        .ns-vf textarea { height: auto; min-height: 80px; padding: 8px 10px; resize: vertical; }
        .ns-ncb { display: flex; align-items: center; gap: 8px; padding: 5px 2px; cursor: pointer; }
        .ns-ncb input { width: 16px; height: 16px; }
        .ns-nsticky { width: 100%; box-sizing: border-box; border: 1px solid #e6d9a3; border-radius: 6px; padding: 10px; font: inherit; background: #fcf1d0; color: #3b3320; resize: vertical; }
        .ns-nmd { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 12px; }
        .ns-nmk { position: absolute; inset: 0; border: 0; background: rgba(15,23,42,.45); }
        .ns-nmb { position: relative; width: min(460px, 100%); max-height: 80vh; overflow: auto; background: var(--background, #fff); color: var(--text); border-radius: 12px; }
        .ns-nwin header { background: #fff; color: #191f28; cursor: move; touch-action: none; padding: 10px 14px 10px 20px; border-bottom: 1px solid #e5e8eb; } .ns-nwin header b { font-size: 15px; font-weight: 800; }
        .ns-nmb header, .ns-nwin header { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-bottom: 1px solid var(--border); }
        .ns-nmb header button, .ns-nwin header button { border: 0; background: transparent; color: var(--sub-text); font: inherit; cursor: pointer; }
        .ns-nmc { padding: 12px 16px 16px; } .ns-nmc h4 { margin: 10px 0 4px; } .ns-nmc p { margin: 0 0 4px; }
        .ns-nwarn { background: rgba(239,68,68,.1); border-radius: 8px; padding: 6px 10px; margin-top: 6px; }
        .ns-nwarn p { margin: 4px 0; font-size: 12.5px; color: #dc2626; font-weight: 700; }
        .ns-nfa { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
        .ns-nfa button { border: 1px solid var(--border); background: transparent; color: inherit; border-radius: 8px; padding: 8px 18px; font: inherit; font-weight: 600; cursor: pointer; }
        .ns-nfa .ns-go { background: var(--primary); border-color: var(--primary); color: #fff; }
        .ns-nfa .ns-go:disabled { opacity: .4; }
        .ns-nwin { position: fixed; z-index: 55; inset: 0; margin: auto; width: min(1320px, 96vw); height: min(880px, 92vh); min-width: 320px; min-height: 240px; resize: both; overflow: hidden; background: var(--background, #fff); color: var(--text); border: 1px solid #1c2f4b; box-shadow: 0 12px 40px rgba(0,0,0,.35); display: flex; flex-direction: column; border-radius: 6px; }
        .ns-nwin.ns-max { width: 100vw; height: 100vh; resize: none; border-radius: 0; }
        .ns-nwin { display: flex; flex-direction: column; }
        .ns-nwin .ns-nwb { flex: 1; min-height: 0; }
        .ns-wst { display: flex; gap: 16px; align-items: center; padding: 3px 12px; font-size: 11.5px; background: #eef2f7; border-top: 1px solid var(--border); color: var(--sub-text); }
        .ns-wst .ok { color: #1a7f4b; font-weight: 700; flex: 1; }
        .ns-nwin.ns-sp-a { inset: auto; left: 0; top: 96px; width: 50vw; height: calc(100vh - 96px); margin: 0; resize: none; }
        .ns-nwin.ns-sp-b { inset: auto; left: 50vw; top: 96px; width: 50vw; height: calc(100vh - 96px); margin: 0; resize: none; }
        .ns-wbtn { display: inline-flex; gap: 2px; }
        .ns-nwin header button { color: #8b95a1; font-size: 20px; line-height: 1; padding: 4px 9px; border-radius: 8px; } .ns-nwin header button:hover { background: #f2f4f6; color: #191f28; }
        .ns-nwb .wbk { border: 0; padding: 0; margin: 0; }
        .ns-nwb { padding: 12px 14px 24px; overflow: auto; flex: 1; }
        .ns-ccl, .ns-ccg { display: block; } .ns-ccl { padding: 6px 12px 4px; font-size: 12px; font-weight: 800; color: var(--primary); border-bottom: 1px solid #e5e8eb; margin-bottom: 2px; } .ns-ccg { padding: 8px 12px 2px; font-size: 12px; font-weight: 700; color: #8b95a1; } .ns-ccm button.ns-ccs, .ns-fl-m button.ns-ccs { padding-left: 20px; } .ns-ccm { position: fixed; z-index: 9000; background: #fff; border: 1px solid var(--border); border-radius: 10px; padding: 4px; min-width: 170px; box-shadow: none; } .ns-ccm button { display: block; width: 100%; text-align: left; border: 0; background: none; padding: 8px 12px; border-radius: 8px; cursor: pointer; font: inherit; font-size: 13px; } .ns-ccm button:hover { background: #f2f4f6; } .ns-ccmm { position: fixed; z-index: 9000; left: 50%; bottom: 40px; transform: translateX(-50%); background: #191f28; color: #fff; padding: 9px 16px; border-radius: 10px; font-size: 13px; }
        .ns-nwb:has(> .pp-win) { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
        .ns-nmenu .ns-pwb { margin-left: 8px; background: var(--primary); color: #fff; font-weight: 700; cursor: pointer; } .ns-nmenu .ns-pwb.ns-on { box-shadow: inset 0 0 0 2px rgba(255,255,255,.7); }
        .ns-nwb:has(> .ns-fl) { display: flex; flex-direction: column; overflow: hidden; }
        .ns-nwb > .ns-fl { flex: 1 1 auto; min-height: 0; padding-bottom: 0; }
        .ns-nwb > .ns-fl > .ns-fl-t { flex: 1 1 auto; max-height: none; min-height: 0; }
        .ns-nwb > .ns-fl > .ns-fl-t[hidden] { display: none; }
        .ns-nwb > .ns-fl > .ns-fl-bt { position: static; margin-top: auto; flex: none; margin-left: -12px; margin-right: -12px; }
        .ns-nwb:has(.dw-f, .dm-b, .wl-foot, .gr-ft, .nf-act, .rw .bar, .ns-fl-sc) { padding-bottom: 0; } .ns-nwb:has(.dw-f, .dm-b, .wl-foot) > div { padding-bottom: 0 !important; }
        .ns-ndq { width: 100%; box-sizing: border-box; border: 1px solid var(--border); border-radius: 6px; padding: 8px; font: inherit; margin-bottom: 8px; background: var(--background); color: var(--text); }
        .ns-bbar { position: sticky; bottom: 0; z-index: 40; margin-left: 240px; display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 12px; background: #fff; border-top: 1px solid #e5e8eb; }
        .ns-bbar > div { display: flex; flex-wrap: wrap; gap: 6px; }
        .ns-bbar button { font: inherit; font-size: 13px; font-weight: 600; padding: 7px 13px; border: 0; border-radius: 999px; background: #f2f4f6; color: #333d4b; cursor: pointer; white-space: nowrap; }
        .ns-bbar button:hover { background: #e8ebef; } .ns-bbar button.ns-bp { background: var(--primary); color: #fff; }
        .ns-bbar .ns-cm { position: relative; display: inline-block; } .ns-cmm { position: absolute; bottom: calc(100% + 4px); right: 0; z-index: 40; background: #fff; border: 1px solid var(--border); border-radius: 6px; box-shadow: 0 6px 18px rgba(15,23,42,.18); display: flex; flex-direction: column; min-width: 150px; padding: 4px; } .ns-cmm button { text-align: left; border: 0; background: none; padding: 7px 10px; font: inherit; cursor: pointer; border-radius: 4px; white-space: nowrap; } .ns-cmm button:hover { background: #eaf0f7; }
        .ns-act { position: sticky; bottom: 0; z-index: 4; max-height: 34vh; overflow: auto; border-top: 2px solid var(--primary); background: #fff; box-shadow: 0 -3px 8px rgba(0,0,0,.1); margin: 8px -12px -10px; }
        .ns-act table { width: 100%; border-collapse: collapse; font-size: 12.5px; min-width: 560px !important; }
        .ns-act th { position: sticky; top: 0; background: var(--muted-background); border: 1px solid var(--border); padding: 4px 8px; white-space: nowrap; font-weight: 600; }
        .ns-act td { border: 1px solid var(--border); padding: 4px 8px; text-align: center; height: 26px; } .ns-act td.l { text-align: left; } .ns-act td.ns-ac { cursor: pointer; width: 60px; }
        .ns-bbar button.ns-bp { background: #0a3560; border-color: #0a3560; color: #fff; }
        .ns-acth { position: sticky; top: 0; z-index: 5; height: 7px; margin-bottom: -7px; cursor: ns-resize; background: transparent; touch-action: none; }
        .ns-acth:hover { background: rgba(10,53,96,.25); }
        .ns-bp.ns-bon { background: #0a3560; border-color: #0a3560; box-shadow: inset 0 0 0 2px rgba(255,255,255,.35); }
        .ns-bp { background: var(--primary); color: #fff; border-color: var(--primary); }
        @media (max-width: 980px) {
          .ns-ngrid { grid-template-columns: 1fr; }
          .ns-bbar { margin-left: 0; }
          .ns-nu { height: auto; } .ns-ngrid { grid-template-rows: none; } .ns-ngrid > * { overflow: visible; } .ns-nr .ns-nbox.ns-nmemo { position: static; box-shadow: none; }
          .ns-ntabs { margin-left: 0; margin-bottom: 0; position: static; }
          .ns-ngrid > *:not(.ns-nl) { padding-top: 0; }
          .ns-nf, .ns-nf.ns-nfc { width: auto; border: 0; border-bottom: 1px solid var(--border); }
          .ns-nl, .ns-nr, .ns-nr.ns-nrc { border: 0; border-bottom: 1px solid var(--border); width: auto; }
        }
      `}</style>
    </div>
  );
}
