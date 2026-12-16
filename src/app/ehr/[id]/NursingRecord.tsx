'use client';

import { vnow } from '../vclock';
import { useEffect, useMemo, useState } from 'react';
import type { ChartData, Row } from '../types';
import { PHRASES } from '../phrases';

// 실제 EMR 스타일 간호기록: 일시, 구분(Focus), 내용(여러 줄), 작성자. 야간/특이는 빨간 글씨.
const CSS = `
  .nr { display: flex; flex-direction: column; height: 100%; font-size: 13px; }
  .nr-bar { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; padding: 8px 12px; border-bottom: 1px solid var(--border); background: #f3f6fa; }
  .nr-bar button, .nr-bar input, .nr-bar select { padding: 3px 9px !important; font-size: 12.5px; border: 1px solid var(--border); border-radius: 4px; background: #fff; width: auto; }
  .nr-bar button.on { background: var(--primary); color: #fff; border-color: var(--primary); }
  .nr-bar .sp { flex: 1; }
  .nr-tb { flex: 1; overflow: auto; min-height: 160px; }
  .nr table { width: 100%; min-width: 0 !important; border-collapse: collapse; table-layout: fixed; }
  .nr th { position: sticky; top: 0; background: #dfe7f1; padding: 5px 8px; border: 1px solid var(--border); text-align: left; font-size: 12.5px; z-index: 1; }
  .nr td { padding: 5px 8px; border: 1px solid var(--border); vertical-align: top; }
  .nr td.c { white-space: pre-wrap; line-height: 1.5; word-break: break-all; }
  .nr tr.red td { color: #c0152a; }
  .nr tr.red td:nth-child(2) { font-weight: 700; }
  .nr tr.day td:first-child { background: #eef3f9; font-weight: 700; }
  .nr .none { text-align: center; color: var(--sub-text); padding: 24px; }
  .nr-w { border-top: 2px solid var(--primary); padding: 8px 12px; background: #fafcff; }
  .nr-w .r1 { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 6px; }
  .nr-w input { padding: 4px 8px !important; font-size: 13px; border: 1px solid var(--border); border-radius: 4px; width: auto; }
  .nr-w textarea { width: 100%; min-height: 96px; padding: 8px !important; font-size: 13px; line-height: 1.5; border: 1px solid var(--border); border-radius: 4px; box-sizing: border-box; }
  .nr-w .chips { display: flex; flex-wrap: wrap; gap: 4px; margin: 4px 0; }
  .nr-w .chips button { font-size: 12px; padding: 1px 8px; border: 1px solid var(--border); border-radius: 999px; background: #fff; cursor: pointer; }
  .nr-w .chips button.k { background: #eaf0f7; font-weight: 700; }
  .nr-w .btns { display: flex; gap: 6px; justify-content: flex-end; margin-top: 6px; }
  .nr-w .btns button { padding: 5px 14px; border-radius: 4px; border: 1px solid var(--border); background: #fff; cursor: pointer; }
  .nr-w .btns button.p { background: var(--primary); color: #fff; border-color: var(--primary); }
  .nr-pop { border: 1px solid var(--border); border-radius: 6px; background: #fff; margin: 4px 0 6px; box-shadow: 0 4px 14px rgba(0,0,0,.12); }
  .nr-pop-h { display: flex; align-items: center; gap: 10px; padding: 6px 10px; background: #eaf0f7; border-bottom: 1px solid var(--border); }
  .nr-pop-h span { color: var(--sub-text); font-size: 12px; flex: 1; }
  .nr-pop button { font: inherit; font-size: 12.5px; padding: 3px 10px; border: 1px solid var(--border); border-radius: 4px; background: #fff; cursor: pointer; }
  .nr-pop button.p { background: var(--primary); color: #fff; border-color: var(--primary); }
  .nr-pop button:disabled { opacity: .45; cursor: default; }
  .nr-pop-g { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 4px; padding: 8px 10px; max-height: 210px; overflow: auto; }
  .nr-pop-g button.on { background: var(--primary); color: #fff; border-color: var(--primary); }
  .nr-pop-g button { text-align: left; }
  .nr-pop-l { display: flex; flex-direction: column; gap: 2px; padding: 6px 10px; max-height: 210px; overflow: auto; }
  .nr-pop-l label { display: flex; gap: 8px; align-items: flex-start; padding: 3px 0; border-bottom: 1px dashed #e3e8ef; cursor: pointer; }
  .nr-pop-l input { width: auto !important; flex: none; margin-top: 3px; }
  .nr-pop-f { display: flex; gap: 6px; justify-content: flex-end; padding: 6px 10px; border-top: 1px solid var(--border); }
  .nr-pop-n { color: var(--sub-text); padding: 6px; }
  .nr-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 12px; border-bottom: 1px solid var(--border); background: #f3f6fa; }
  .nr-top .pt1 { margin-right: 6px; color: var(--sub-text); } .nr-top .pt1 b { color: var(--text); }
  .nr-top .pt span { color: var(--sub-text); font-weight: 400; margin-right: 6px; }
  .nr-top button, .nr-top input { font: inherit; font-size: 12.5px; padding: 3px 9px; border: 1px solid var(--border); border-radius: 4px; background: #fff; }
  .nr-top button.on { background: var(--primary); color: #fff; border-color: var(--primary); }
  .nr-sr { display: inline-flex; gap: 4px; align-items: center; }
  .nr-3 { display: grid; grid-template-columns: 170px 260px minmax(0, 1fr); flex: 1; min-height: 190px; border-bottom: 1px solid var(--border); }
  .nr-dh { display: flex; align-items: center; gap: 6px; } .nr-dh span { margin-left: auto; display: inline-flex; gap: 3px; } .nr-dh button { font: inherit; font-size: 11.5px; padding: 1px 6px; border: 1px solid var(--border); background: #fff; border-radius: 3px; cursor: pointer; }
  .nr-plan { border: 1px solid var(--border); border-radius: 4px; background: #f8fafc; padding: 4px 8px; margin-bottom: 6px; font-size: 12.5px; }
  .nr-plan > div { display: flex; flex-wrap: wrap; gap: 4px 6px; align-items: center; padding: 2px 0; } .nr-plan b { width: 34px; flex: none; }
  .nr-plan .g { padding: 1px 0; } .nr-plan .n { color: var(--sub-text); }
  .nr-plan button { font: inherit; font-size: 12px; padding: 1px 8px; border: 1px solid var(--border); background: #fff; border-radius: 3px; cursor: pointer; text-align: left; }
  .nr-plan button.p { background: var(--primary); color: #fff; border-color: var(--primary); }
  .nr-plan input, .nr-plan select { font: inherit; font-size: 12px; padding: 1px 6px; border: 1px solid var(--border); border-radius: 3px; } .nr-plan input { flex: 1; min-width: 120px; }
  .nr-dh button.on { background: var(--primary); color: #fff; border-color: var(--primary); }
  .nr-3 > div { overflow: auto; border-right: 1px solid var(--border); }
  .nr-3 > div:last-child { border-right: 0; }
  .nr-3 h4 { margin: 0; padding: 5px 8px; background: #dfe7f1; border-bottom: 1px solid var(--border); font-size: 12.5px; position: sticky; top: 0; z-index: 2; }
  .nr-3 li { list-style: none; padding: 6px 10px; cursor: pointer; border-bottom: 1px solid #eef1f5; }
  .nr-3 li.on { background: var(--primary); color: #fff; }
  .nr-3 li.tp { font-size: 12.5px; line-height: 1.45; } .nr-3 li.tp:hover { background: #eaf0f7; } .nr-3 li.tp b { color: var(--primary); margin-right: 4px; }
  .nr-3 ul { margin: 0; padding: 0; }
  .nr-3 li.hd { cursor: default; background: #f1f4f8; font-size: 11.5px; font-weight: 700; color: var(--sub-text); padding: 4px 10px; }
  .nr-3 li.tp em { display: block; font-style: normal; font-size: 11px; color: var(--sub-text); }
  .nr-ts { position: sticky; top: 27px; z-index: 2; display: flex; background: #fff; border-bottom: 1px solid var(--border); }
  .nr-ts input { flex: 1; min-width: 0; border: 0; padding: 6px 10px; font: inherit; font-size: 12.5px; outline: 0; }
  .nr-ts button { border: 0; background: none; padding: 0 10px; cursor: pointer; font-size: 16px; color: var(--sub-text); }
  .nr-3 .tb th { top: 27px; }
  .nr-m { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
  .nr-m b { margin-right: auto; }
  .nr-m button { padding: 4px 12px; border: 1px solid var(--border); border-radius: 999px; background: #fff; cursor: pointer; font: inherit; font-size: 12.5px; }
  .nr-m button.p { background: var(--primary); color: #fff; border-color: var(--primary); }
  .nr-m button.d { color: #c0152a; border-color: #c0152a; }
  .nr-ctx { position: fixed; z-index: 91; background: #fff; border: 1px solid var(--border); border-radius: 6px; box-shadow: 0 6px 18px rgba(15,23,42,.2); padding: 4px; min-width: 110px; } .nr-ctx button { display: block; width: 100%; text-align: left; border: 0; background: none; padding: 7px 12px; font: inherit; cursor: pointer; border-radius: 4px; } .nr-ctx button:hover { background: #eaf0f7; }
  .nr-fb { display: block; margin-top: 2px; font-size: 11px; color: var(--primary); font-weight: 600; }
  .nr-err { color: #c0152a; font-size: 12px; }
  /* 보기 정리: 격자선 대신 가로 구분선, 연한 면, 둥근 모서리 */
  .nr { font-size: 13.5px; color: #333d4b; }
  .nr-top, .nr-bar { background: #fff; border-bottom: 1px solid #eceff3; padding: 12px 16px; gap: 8px; }
  .nr-top .pt1 { font-size: 13.5px; } .nr-top .pt1 b { font-size: 15px; font-weight: 800; color: #191f28; }
  .nr-top button, .nr-top input, .nr-bar button, .nr-bar input, .nr-bar select { border: 1px solid #e0e4e9; border-radius: 10px; padding: 6px 12px; background: #fff; }
  .nr-top button.on, .nr-bar button.on { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
  .nr-3 { border-bottom: 0; background: #f7f8fa; gap: 10px; padding: 10px 12px; grid-template-columns: 170px 270px minmax(0, 1fr); }
  .nr-3 > div { background: #fff; border: 0; border-radius: 14px; }
  .nr-3 h4 { background: #fff; border-bottom: 1px solid #eceff3; padding: 11px 12px; font-size: 13px; font-weight: 800; color: #191f28; border-radius: 14px 14px 0 0; height: 40px; box-sizing: border-box; }
  .nr-3 li { border-bottom: 0; padding: 9px 12px; margin: 1px 6px; border-radius: 8px; }
  .nr-3 li.on { background: color-mix(in srgb, var(--primary) 12%, white); color: var(--primary); font-weight: 700; }
  .nr-3 li.tp:hover { background: #f2f4f6; }
  .nr-3 li.hd { background: none; margin: 8px 6px 2px; padding: 2px 6px; text-transform: none; }
  .nr-ts { background: #fff; border-bottom: 1px solid #eceff3; top: 40px; }
  .nr-ts input { padding: 9px 12px; }
  .nr-3 .tb th { top: 40px; }
  .nr th { background: #f7f8fa; border: 0; border-bottom: 1px solid #eceff3; padding: 9px 10px; font-weight: 700; color: #6b7684; }
  .nr td { border: 0; border-bottom: 1px solid #f0f2f5; padding: 12px 10px; }
  .nr td.c { line-height: 1.65; }
  .nr tr.day td { background: #f7f8fa !important; color: #191f28; font-weight: 800; padding: 8px 10px; border-bottom: 1px solid #eceff3; }
  .nr tr.red td { color: #d6283a; } .nr tr.red td:nth-child(2) { font-weight: 700; }
  .nr-w { border-top: 1px solid #eceff3; background: #fff; padding: 14px 16px 16px; }
  .nr-w textarea { border: 1px solid #e0e4e9; border-radius: 12px; padding: 12px !important; min-height: 110px; }
  .nr-w textarea:focus { outline: 2px solid color-mix(in srgb, var(--primary) 30%, white); border-color: var(--primary); }
  .nr-w input, .nr-w select { border-radius: 10px; border: 1px solid #e0e4e9; padding: 6px 10px !important; }
  .nr-w .chips button { border-radius: 999px; padding: 4px 11px; font-size: 12.5px; }
  .nr-w .btns button, .nr-w button { border-radius: 10px; }
  .nr-w .btns button { padding: 8px 18px; border-color: #e0e4e9; font-weight: 600; }
  .nr-w .btns button.p { font-weight: 700; }
  .nr-pop { border-radius: 14px; border: 1px solid #e0e4e9; box-shadow: 0 10px 28px rgba(0,0,0,.14); overflow: hidden; }
  .nr-pop-h { background: #f7f8fa; border-bottom: 1px solid #eceff3; padding: 10px 14px; }
  .nr-pop button { border-radius: 8px; border-color: #e0e4e9; }
  .nr-plan { border: 0; background: #f7f8fa; border-radius: 12px; padding: 8px 12px; }
  .nr-cv { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 6px; } .nr-cv em { font-style: normal; font-size: 12px; font-weight: 700; color: #6b7684; margin-right: 2px; }
  .nr-cv button { border: 1px solid #e0e4e9; background: #fff; border-radius: 999px; padding: 3px 11px; font: inherit; font-size: 12.5px; color: #4e5968; cursor: pointer; } .nr-cv button:hover { border-color: var(--primary); color: var(--primary); }
  .nr-bh { display: flex; align-items: center; justify-content: space-between; } .nr-bh button { border: 1px solid #e0e4e9; background: #fff; border-radius: 8px; padding: 3px 10px; font: inherit; font-size: 12px; font-weight: 600; color: #4e5968; cursor: pointer; } .nr-bh button.on { border-color: var(--primary); color: var(--primary); }
  tr.grp td { background: #f7f8fa !important; font-weight: 800; color: #191f28; cursor: pointer; padding: 9px 10px; border-bottom: 1px solid #eceff3; }
  .nr-m button.ai { border-color: var(--primary); color: var(--primary); font-weight: 700; }
  .nr-ai { position: relative; background: #f7f8fa; border-radius: 12px; padding: 12px 40px 12px 14px; margin: 6px 0 8px; font-size: 13px; line-height: 1.6; color: #333d4b; }
  .nr-ai p { margin: 0 0 4px; } .nr-ai p:last-of-type { margin: 0; } .nr-ai b { display: block; color: #191f28; } .nr-ai .g { color: var(--primary); font-weight: 600; } .nr-ai .e { color: #d6283a; }
  .nr-ai .x { position: absolute; top: 8px; right: 10px; border: 0; background: none; color: #8b95a1; cursor: pointer; font: inherit; font-size: 12px; }
`;
const p2 = (n: number) => String(n).padStart(2, '0');
const stamp = () => { const t = vnow(); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())} ${p2(t.getHours())}:${p2(t.getMinutes())}`; };
const full = (s: string) => (/^\d{2}-\d{2} /.test(s) ? `${vnow().getFullYear()}-${s}` : s);
const hourOf = (s: string) => Number((s.split(' ')[1] || '').slice(0, 2));
const SPECIAL = /(낙상|출혈|notify|Notify|보고|보류|호흡곤란|발열|응급|rapid|CPR|억제|욕창|투약 보류|통증)/;
const isRed = (r: Row) => { const h = hourOf(full(r.time || '')); return r.shift === 'N' || h >= 22 || (h >= 0 && h < 6) || SPECIAL.test(`${r.focus || ''} ${r.text || ''}`.slice(0, 120)); };
const dutyOf = () => { const h = vnow().getHours(); return h >= 6 && h < 14 ? 'D' : h >= 14 && h < 22 ? 'E' : 'N'; };

// 진단과 무관하게 늘 쓰는 기본 간호 항목
const GEN: Record<string, string[]> = {
  '활력징후': ['V/S 측정함. 안정적임.', 'V/S 측정함. BP /  mmHg, PR  회/분, RR  회/분, BT  ℃, SpO2  %.', '혈압 높아 15분 후 재측정함. Dr.__ notify함.', '체온 상승하여 해열제 투약 후 1시간 뒤 재측정함.', 'SpO2 저하되어 산소 적용함. 의사에게 notify함.', '통증 사정함. NRS  점.'],
  '섭취/배설': ['I/O 확인함. 섭취  cc, 배설  cc.', '식사 80% 이상 섭취함.', '식사 거부함. 의사에게 notify함.', '소변 정상 배뇨함. 대변 양상 정상임.', '금식 유지중임. 금식 필요성 설명함.', '구토  회 있어 의사에게 notify함.'],
  '활동/체위': ['체위 변경함. 압박 부위 발적 없음.', '침상안정 유지중임.', '보행 보조하며 산책 시행함. 어지러움 호소 없음.', 'side rail kept 상태이며 낙상 예방 교육함.', '호출벨 위치 확인시키고 사용법 설명함.'],
  '위생/피부': ['침상 목욕 시행함. 피부 상태 양호함.', '구강 간호 시행함.', '욕창 호발 부위 피부 사정함. 발적 없음.', '침구 교환함.'],
  '투약': ['처방 약 투약함. 부작용 호소 없음.', '투약 전 환자 확인 및 알러지 확인함.', '투약 후 반응 관찰함.', 'PRN 약 투약함. 1시간 후 효과 확인 예정.', '인슐린 주사 전 BST 확인함.'],
  '입원/전동/퇴원': ['입원 오리엔테이션 시행함. 병실, 호출벨, 병동 규칙 안내함.', '환자 팔찌 확인하고 병동 안내함.', '타 병동에서 침대채로 전입함. 활력징후 측정함.', '퇴원 교육 시행함. 이해하였다고 함.', '퇴원 처방 확인하고 퇴원약 설명함.'],
  'DSA 전후': ['검사 전날 환자팔찌, permission 확인함. both inguinal shaving 시행했으며, MN NPO와 보조기, 속옷 제거 설명함. 매니큐어 확인함.', 'Full voiding 후 속옷, 보조기 제거 후 Prep 물품 챙겨 기능원과 인터벤션실로 bed채 내려감.', '침대채로 DSA 후 촬영실에서 옴. Rt.femoral DSA site sheath / sand bag 유지중임. bleeding sign 없으며, headache 없음. Dr.___ notify함.', 'Rt.femoral DSA site bleeding sign 있거나 headache 증가시 알리도록 함. Rt. leg elevation과 flexion 금지임을 설명함.', '6시간 동안 ABR해야 함을 설명함. oral hydration 격려하고, self voiding 시 알리도록 함.', 'Dr.___ femoral DSA site sheath remove한 후 manual compression  분간 시행함. gauze dressing시행한 후 지혈대와 sand bag apply함.', 'Dr.___ sand bag remove한 후 medix dressing 시행함.'],
  'Spinal tapping': ['Spinal tapping 시행 예정임. 환자와 보호자에게 검사 설명함. 검사 후 6시간동안 Flat position 유지해야 함을 설명함. Dr.___ 동의서 받음.', 'Dr.___ spinal tapping 시행함. medix dressing 유지중임. Dressing site oozing이나 bleeding sign 없음. 검사 후 headache, nausea 호소없음.', 'CSF 무색, 무취이며 pressure ___mmH2O checked. gluco checked. V/S ___ checked.', '6시간 ABR과 Flat position해야 함을 설명함. headache, nausea, vomiting 있을 시 알리도록 함.', '소변 6시간동안 못보면 CIC, 머리 많이 아프면 말해달라고 하기, 물 많이 먹게 하기.'],
  '수술 전': ['익일 수술 예정임. Dr.___ 수술 설명 후 보호자에게 동의서를 받음. 환자 팔찌 확인함. MN NPO 설명함.', '수술 후 폐 합병증을 예방하기 위해서 EDBC 교육함. 속옷, 양말 탈의하고 보조기구 제거와 귀중품 보관 설명함.', 'G-enema 시행함. (R : )', 'Hair shampoo 시행함.', 'Full voiding 후 prep 물품 챙겨 눕는 차 타고 기능원과 OR방으로 감.'],
  '수술 후': ['OP 후 눕는차타고 올라옴. imp)  , op name)  , anesthesia) General. mental___, motor___, dorsiflexion___함.', 'op site dressing 유지중이며 oozing 없음.', 'Hemovac negative pressure로 bloody하게 drainage중임. positive pressure되거나, 양이 갑자기 많아질 시 알리도록 함. 배액관 꼬이지 않도록 교육함.', 'PCA 유지중으로 PCA 사용방법 교육하고 nausea, vomiting 있을 시 알리도록 함.', 'nasal O2 2L/min apply함.', 'NPO, ABR 설명함. EDBC함.', '추가약  추가됨. 복약 안내문 제공하고 약효와 부작용 설명함.'],
  '전입(ICU)': ['SICU에서 침대채로 전동옴. Dr.___에게 환자옴을 알림. 환자 상태 사정하고 활력징후 측정함. V/S)', '집중치료실에서 close observation중임.', 'Mental)   , all motor)   , seizure like motion 관찰되지않음.', 'Air mattress kept. Both leg DVT apply함.', '16Fr foley catheter 유지하고옴. Urine bag 비우는 법 설명함. 소변백 요도구 아래로 위치하도록 설명함.', 'Levin tube 18Fr 유지중임.', '전신피부상태 이상없음. Back massage 및 position change 시행함.'],
  'IV site/카테터': ['Rt.arm IV site 부종, 발적, 통증 없음. 부작용 시 알리도록 함.', 'Lt.arm IV site 부종, 발적, 통증 없음. 부작용 시 알리도록 함.', 'Rt Jugular Catheter Site Oozing, 발적 없이 소독 유지중임.', 'Rt.arm PICC site Oozing, 발적 없이 소독 유지중임.', 'PICC insertion하고 옴.', 'Lt arm PICC site film dressing 유지중이며 oozing 없음.'],
  '드레싱/배액관': ['Head OP site dressing 시행함. by Dr.', 'Back OP site dressing 시행함. by Dr.', 'Cervical OP site dressing 시행함. by Dr.', 'op site clear함. oozing, bleeding sign 없음.', 'T-tube site foam/gauze dressing 시행함. by Dr.', 'Coccyx site foam dressing 시행함. by Dr.', 'Coccyx sore site 폼 dressing 유지중임. Both heel redness 알레빈 힐 apply함.'],
  'Foley/배뇨': ['Foley catheter 16Fr로 유지중이며, yellowish하게 urination중임. 소변 비우는 방법과 소변주머니 관리방법 설명함.', 'Dr.___ foley remove 하자 함.', 'foley remove함. 6시간 이내에 소변 볼 것과 볼 시에 바로 알리도록 설명함.', '복부불편감 있거나 소변 보기 어려울 시 알리도록 설명함.', 'Self voiding ___cc 봄. Probe 측정함(R=___cc checked).', 'Self voiding 못 봄. Probe 측정함(R=___cc).', 'Dr.___ Nelaton 하자 함. CIC 시행함. ___cc 나옴.'],
  'I/O, 수액펌프': ['Day+Evening I/O checked. Dr.___ observation하자 함.', 'Day I/O ___/___cc checked. Dr.___ notify함.', 'Lasix 0.5 ample(1 ample) IV 하자 함.', 'Nimodipine  cc/hr로 syringe pump 이용하여 IV중임.', 'Nimodipine  cc/hr로 infusion pump 이용하여 IV중임.'],
  '코로나/감염': ['발열, 미각/후각 저하, 호흡기 증상 등 코로나 증상 보이지 않음.', '보호자 이름(    )(관계:  ) 월 일 (     )에서 실시한 코로나19 음성결과 문자를 확인함.', '마스크 착용 교육하고 병실 창문 환기함. 손씻기 및 개인위생 교육 실시함.', '면회 제한 및 코로나 19 감염 예방에 관해 설명함. 2시간마다 병실 창문 열어 병실환기시킴.'],
  '억제대/수면': ['Rt.arm restraint site circulation 양호함.', 'both arm restraint 유지중이며, 피부 상태 및 순환상태 사정하고 보호자에게 주의사항 설명함.', '수면중임. side rail kept.', '수면중임. 보호자 상주중임. side rail kept.', '수면중임. 간병인 상주중임. side rail kept.'],
  'seizure 관찰': ['seizure like motion 보이지 않으며, headache mild하게 있으나 추가 진통제 요구 없음.', 'general condition 변화없으며 seizure like motion 관찰되지않음.'],
  'L-tube 삽입': ['통합PA 통해 L-tube insertion 진행함. 고정위치 Rt/Lt (고정길이)  cm 확인함.'],
  '의사 notify': ['의사에게 notify함. 오더 확인함.', '보호자에게 상태 설명함.', '타과 협진 의뢰 사항 전달함.'],
};

// 간호진단별 기록 문구 (키는 공백 없이 비교)
const DXT: Record<string, string[]> = {
  급성통증: ['통증 사정함. NRS  점, 부위: .', '처방 진통제 투약함. 1시간 후 NRS  점으로 감소함.', '비약물적 통증 완화법(체위 변경, 냉온찜질) 적용함.', '통증이 심해지면 알리도록 설명함.'],
  감염위험성: ['체온 측정함. 발열 없음.', '손위생 및 감염 예방 교육함.', 'IV site, 수술 부위 관찰함. 발적, 부종, 삼출물 없음.', '면회 제한 및 마스크 착용 교육함.'],
  지식부족: ['질환과 치료 계획에 대해 교육함. 이해하였다고 함.', '투약 목적과 부작용에 대해 설명함.', '교육 후 되묻기로 이해도 확인함.', '교육 자료 제공함.'],
  불안: ['불안 호소하여 경청하고 지지함.', '심호흡 방법 교육함.', '검사/수술 과정 설명 후 불안 감소했다고 함.', '필요 시 의사에게 notify함.'],
  낙상위험성: ['낙상 위험도 사정함. 고위험군으로 확인됨.', '낙상 예방 교육함. 호출벨 사용법 설명함.', '침대 난간 올리고 바닥 물기 확인함.', '보행 시 보조 요청하도록 설명함.'],
  말초신경혈관기능장애위험성: ['수술 부위 말초 맥박, 감각, 운동 사정함. 이상 없음.', '사지 부종, 색깔, 온도 확인함.', '수술 부위 거상 유지하도록 설명함.', 'Capillary refill 2초 이내임.'],
  심박출량감소: ['V/S 측정함. BP /  mmHg, HR  회/분.', '부종 및 호흡곤란 사정함.', 'I/O 확인함.', '저염식 및 수분 제한 교육함.'],
  체액부족위험성: ['I/O 확인함. 섭취  cc, 배설  cc.', '피부 탄력도, 점막 상태 사정함.', '수분 섭취 격려함.', '처방 수액 주입 유지중임.'],
  체액량결핍위험성: ['I/O 확인함. 섭취  cc, 배설  cc.', '피부 탄력도, 점막 상태 사정함.', '수분 섭취 격려함.', '처방 수액 주입 유지중임.'],
  체액과다: ['I/O 확인함. 섭취  cc, 배설  cc.', '하지 부종 사정함. Pitting edema  +.', '체중 측정함.', '수분 및 염분 제한 설명함.'],
  비효율적기도청결: ['호흡음 청진함. 객담 소리 들림.', '심호흡 및 기침 격려함.', '객담 배출 도움. 양, 색, 점도 관찰함.', 'SpO2  % 확인함.', '체위 변경 및 가습 적용함.'],
  체온상승: ['BT  ℃로 발열 확인됨. 의사에게 notify함.', '해열제 투약함. 1시간 후 재측정 예정.', '미온수 마사지 시행함.', '수분 섭취 격려함.'],
  비효율적모유수유: ['모유수유 자세 교육함. 아기 latch 상태 확인함.', '유방 상태 사정함. 울혈, 통증 없음.', '수유 간격 및 횟수 설명함.', '유방 마사지 방법 교육함.'],
  모유수유: ['모유수유 자세 교육함. 아기 latch 상태 확인함.', '유방 상태 사정함. 울혈, 통증 없음.', '수유 간격 및 횟수 설명함.'],
  자궁수축: ['자궁저부 촉진함. 단단하게 수축되어 있음.', '질출혈 양, 색 사정함. 정상 범위임.', '자궁 마사지 시행함.', '이상 출혈 시 알리도록 설명함.'],
  활동의지속성장애: ['활동 시 호흡곤란, 피로감 사정함.', '휴식과 활동을 교대하도록 설명함.', '보행 보조함.', '점진적 활동 증가 격려함.'],
  가스교환장애: ['SpO2  % 확인함. 호흡수  회/분.', '산소 적용 유지중임.', '반좌위 유지함.', '호흡곤란 악화 시 즉시 알리도록 설명함.'],
  불안정혈당위험성: ['BST  mg/dL 측정함.', '처방 인슐린 투약함.', '저혈당 증상 및 대처법 교육함.', '식사량 확인함.'],
  비효율적대뇌조직관류위험성: ['의식 수준, 동공반사 사정함.', '두개내압 상승 증상(두통, 구토) 관찰함.', '침상 머리 30도 유지함.', 'V/S 측정함.'],
  감각지각장애: ['환청, 환시 호소 여부 확인함.', '안정된 환경 제공함.', '처방 약 복용 확인함.'],
  사고과정장애: ['사고 흐름, 지남력 사정함.', '현실 감각 유지 위해 반복 설명함.', '처방 약 복용 확인함.'],
  비순응: ['약물 복용 거부함. 이유 경청하고 약 효과 설명함.', '재설득 후 복용함.', '의사에게 notify함.'],
  타인에대한폭력위험성: ['공격적 행동 없음. 지속 관찰함.', '안정된 환경 제공하고 자극 줄임.', '초조 시 의사에게 notify함.'],
  비효율적알코올금단증후군위험성: ['CIWA 점수 사정함.', '진전, 발한, 불안 증상 관찰함.', '수분 섭취 격려함.', '의사에게 notify함.'],
};
const nz = (x: string) => x.replace(/\s/g, '');
const phFor = (f: string) => { const k = nz(f); return k ? PHRASES.filter(p => { const n = nz(p.focus); return n === k || (n.length >= 2 && (k.includes(n) || n.includes(k))) || (/통증/.test(k) && n === '통증') || (/감염/.test(k) && n === '감염위험') || (/낙상/.test(k) && n === '낙상위험') || (/체온|발열/.test(k) && n === '발열') || (/지식/.test(k) && n === '교육') || (/기도|가스/.test(k) && n === '호흡곤란'); }) : []; };

export default function NursingRecord({ data, setData, userName, duty, today, grpItems = [], seed = null, onSeed, onCare, aiId }: {
  aiId?: string;
  onCare?: (hist: boolean) => void;
  seed?: { time: string; line: string } | null; onSeed?: () => void;
  data: ChartData; setData: (f: (d: ChartData) => ChartData) => void; userName: string; duty: string; today: string; grpItems?: string[];
}) {
  const i0 = data.info;
  const dkey = `nr.draft.${i0.ptNo || i0.name || 'x'}`;
  const [sh, setSh] = useState<'all' | 'D' | 'E' | 'N'>('all');
  const [q, setQ] = useState('');
  const [qq, setQq] = useState('');
  const [pf, setPf] = useState('');
  const [pt, setPt] = useState('');
  const [dxSel, setDxSel] = useState('');
  const [planOpen, setPlanOpen] = useState(false);
  const [evOpen, setEvOpen] = useState(false);
  const [ev, setEv] = useState({ r: '달성', t: '' });
  const [time, setTime] = useState(stamp);
  const [focus, setFocus] = useState('SR');
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [edit, setEdit] = useState<number | null>(null);
  const [aiFb, setAiFb] = useState<{ good: string; checks: { issue: string; tip: string }[] } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiUse, setAiUse] = useState<{ n: number; first: string; last: string }>({ n: 0, first: '', last: '' });
  const [aiErr, setAiErr] = useState('');
  const askAi = async () => {
    if (!aiId || aiBusy) return;
    if (text.trim().length < 10) { setAiErr('기록을 조금 더 쓴 뒤에 눌러 주세요'); return; }
    setAiBusy(true); setAiErr(''); setAiFb(null);
    try {
      const r = await fetch(`/api/ehr/${aiId}/notefb`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, focus, time }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        setAiFb({ good: j.good || '', checks: j.checks || [] });
        setAiUse(u => ({ n: u.n + 1, first: u.first || text.trim(), last: ((j.checks || []) as { issue: string }[]).map(c => c.issue).join(' | ') }));
      }
      else setAiErr(j.error === 'limit' ? '오늘 사용할 수 있는 횟수를 모두 썼어요' : j.error === 'phi' ? '실제 환자 정보로 보이는 내용이 있어요. 가상 정보로 바꿔 주세요' : '지금은 불러오지 못했어요');
    } catch { setAiErr('지금은 불러오지 못했어요'); }
    setAiBusy(false);
  };
  const [fbMode, setFbMode] = useState(false); // 다른 사람이 쓴 기록을 '피드백'으로 고치는 중
  const [ctx, setCtx] = useState<{ x: number; y: number; i: number } | null>(null);
  const [hist, setHist] = useState<number | null>(null);
  const [wshift, setWshift] = useState<'D' | 'E' | 'N'>(dutyOf() as 'D' | 'E' | 'N');
  const [free, setFree] = useState(false);
  const [info, setInfo] = useState('');
  // Flowsheet 'SR 보내기': 바로 저장하지 않고 입력칸에 채워 두면, 추가로 쓰고 저장해야 기록됨
  useEffect(() => {
    if (!seed) return;
    setEdit(null); setFbMode(false); setErr(''); setTime(full(seed.time)); setFocus('SR');
    setText(t => (/^D\)/.test(t) || !t ? `${t ? `${t}\n` : 'D)\n'}${seed.line}` : `D)\n${seed.line}\n\n${t}`));
    onSeed?.();
  }, [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const phs = phFor(focus);
  const own = DXT[nz(focus)] || [];
  const prev = [...new Set(data.notes.filter(n => n.focus === focus && n.text).map(n => n.text.replace(/\s+/g, ' ').trim()))].slice(0, 8);
  const [tq, setTq] = useState('');
  const gen = focus === 'SR' ? ['활력징후', '섭취/배설', '활동/체위'].flatMap(g => GEN[g] || []) : GEN[focus] || [];
  const hits = (() => {
    const k = tq.trim().toLowerCase();
    if (!k) return [];
    const out: { key: string; text: string; tag: string; k?: 'D' | 'A' | 'R' }[] = [];
    PHRASES.forEach(p => { (p.n || []).forEach((t, x) => out.push({ key: `n${p.focus}${x}`, text: t, tag: p.focus })); (['d', 'a', 'r'] as const).forEach(c => p[c].forEach((t, x) => out.push({ key: `${c}${p.focus}${x}`, text: t, tag: p.focus, k: c.toUpperCase() as 'D' | 'A' | 'R' }))); });
    Object.entries(DXT).forEach(([g, l]) => l.forEach((t, x) => out.push({ key: `x${g}${x}`, text: t, tag: g })));
    Object.entries(GEN).forEach(([g, l]) => l.forEach((t, x) => out.push({ key: `g${g}${x}`, text: t, tag: g })));
    return out.filter(h => h.text.toLowerCase().includes(k)).slice(0, 60);
  })();

  const dxList = useMemo(() => ['SR', ...new Set((data.care || []).filter(c => (c.st || '진행') === '진행').map(c => c.dx).filter(Boolean))], [data.care]);
  const careIdx = (data.care || []).findIndex(c => c.dx === focus && (c.st || '진행') === '진행');
  const care = careIdx >= 0 ? data.care[careIdx] : null;
  const lines = (v?: string) => (v || '').split('\n').map(x => x.trim()).filter(Boolean);
  const doEval = () => {
    if (careIdx < 0) return;
    const done = ev.r === '달성';
    setData(d => ({ ...d, care: d.care.map((c, k) => (k === careIdx ? { ...c, ev: ev.r, eval: ev.t.trim() || c.eval || '', st: done ? '해결' : c.st || '진행', end: done ? stamp().slice(0, 10) : '' } : c)) }));
    const nt: Row = { time: stamp(), focus: focus.trim(), text: `R)\n[평가] 목표 ${ev.r}함.${ev.t.trim() ? ` ${ev.t.trim()}` : ''}`, author: userName, shift: wshift };
    setData(d => ({ ...d, notes: [...d.notes, nt] }));
    setEvOpen(false); setEv({ r: '달성', t: '' }); flash(done ? '평가 기록 저장, 간호문제 해결 처리됨' : '평가 기록 저장됨');
  };

  const rows = useMemo(() => data.notes
    .map((r, i) => ({ r, i, t: full(r.time || '') }))
    .filter(x => (sh === 'all' || (sh === 'D' ? hourOf(x.t) >= 6 && hourOf(x.t) < 14 : sh === 'E' ? hourOf(x.t) >= 14 && hourOf(x.t) < 22 : hourOf(x.t) >= 22 || hourOf(x.t) < 6)) && (!qq.trim() || `${x.r.focus} ${x.r.text} ${x.r.author}`.toLowerCase().includes(qq.trim().toLowerCase())))
    .filter(x => !dxSel || x.r.focus === dxSel)
    .filter(x => (!pf || x.t.slice(0, 10) >= pf) && (!pt || x.t.slice(0, 10) <= pt))
    .sort((a, b) => b.t.localeCompare(a.t)), [data.notes, sh, qq, pf, pt, dxSel]);

  const put = (s: string, k: 'D' | 'A' | 'R') => setText(t => {
    const head = `${k})\n`;
    if (!t.includes(head)) return `${t}${t && !t.endsWith('\n') ? '\n\n' : ''}${head}${s}`;
    const [pre, post] = [t.slice(0, t.indexOf(head) + head.length), t.slice(t.indexOf(head) + head.length)];
    const m = post.search(/\n\n[DAR]\)\n/);
    return m < 0 ? `${pre}${post}\n${s}` : `${pre}${post.slice(0, m)}\n${s}${post.slice(m)}`;
  });

  const cands = (() => {
    const out: { key: string; text: string }[] = [];
    data.orders.forEach((o, i) => {
      const ts = Object.keys(o).filter(k => /^t\d+$/.test(k) && o[k]).map(k => o[k].split(' ')[0]);
      if (ts.length && o.name) out.push({ key: `o${i}`, text: `${ts.join(', ')} ${o.name}${o.dose ? ` ${o.dose}${o.unit || ''}` : ''}${o.route ? ` ${o.route}` : ''} ${o.dose ? '투약함' : '수행함'}` });
    });
    data.transfusion.filter(t => t.step === '시작' && t.blood).forEach((t, i) => out.push({ key: `t${i}`, text: `${(t.time || '').slice(11, 16)} ${t.blood}${t.bno ? ` (${t.bno})` : ''} 수혈 시작함` }));
    // Flowsheet 그룹기록(낙상, 억제대 등)으로 입력한 항목을 시각별로 묶어 불러온다
    const fl = data.memos.filter(m => m.type === 'flow' && m.date === (() => { const t = vnow(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; })() && m.text && grpItems.includes(m.item || ''));
    [...new Set(fl.map(m => m.hour))].sort().forEach(h => out.push({ key: `f${h}`, text: `${h}시 ${fl.filter(m => m.hour === h).map(m => `${m.item} ${m.text}`).join(', ')}` }));
    const v = [...data.vitals].filter(x => x.time).pop();
    if (v) out.push({ key: 'v', text: `V/S ${v.time} BP ${v.sbp || '-'}/${v.dbp || '-'}mmHg, HR ${v.hr || '-'}, RR ${v.rr || '-'}, BT ${v.bt || '-'}℃, SpO2 ${v.spo2 || '-'}%${v.pain ? `, 통증 NRS ${v.pain}` : ''}` });
    return out;
  })();
  const chartVals = (() => {
    const out: { k: string; label: string; text: string }[] = [];
    const v = [...data.vitals].filter(x => x.time).pop();
    if (v) {
      out.push({ k: 'vs', label: '활력징후', text: `${(v.time || '').slice(11, 16)} V/S BP ${v.sbp || '-'}/${v.dbp || '-'}mmHg, HR ${v.hr || '-'}회/분, RR ${v.rr || '-'}회/분, BT ${v.bt || '-'}℃, SpO2 ${v.spo2 || '-'}% 측정함.` });
      if (v.pain) out.push({ k: 'pain', label: '통증 점수', text: `통증 NRS ${v.pain}점 호소함.` });
    }
    const io = [...data.io].filter(x => x.time).pop();
    if (io) out.push({ k: 'io', label: '섭취 및 배설', text: `I/O 확인함. 섭취 ${io.intake || '-'}, 배설 ${io.output || '-'}.` });
    [...(data.mar || [])].filter(m => m.name && m.st !== '미수행').slice(-2).reverse().forEach((m, k) => out.push({ k: `mar${k}`, label: `${m.name.split(/[ (]/)[0]} 투약`, text: `${(m.time || '').slice(11, 16)} ${m.name} ${m.dose || ''} ${m.route || ''} 투여함.`.replace(/\s+/g, ' ') }));
    return out;
  })();
  const [byDx, setByDx] = useState(false);
  const [shut, setShut] = useState<string[]>([]);
  const [dp, setDp] = useState(false);
  const [pick, setPick] = useState<string[]>([]);
  const draft = () => { setErr(''); setPick([]); setDp(v => !v); };
  const applyDraft = () => {
    const lines = cands.filter(c => pick.includes(c.key)).map(c => c.text);
    if (!lines.length) { setErr('불러올 수행내용을 선택하세요'); return; }
    setErr(''); setFocus(f => f || '수행 내역'); setText(t => `${t ? `${t}\n\n` : ''}D)\n${lines.join('\n')}`); setDp(false);
  };

  const reset = () => { setAiUse({ n: 0, first: '', last: '' }); setAiFb(null); setAiErr(''); setFbMode(false); setCtx(null); setText(''); setFocus('SR'); setTime(stamp()); setErr(''); setEdit(null); setFree(false); };
  const flash = (m: string) => { setInfo(m); setTimeout(() => setInfo(''), 1800); };
  const save = () => {
    if (!text.trim()) { setErr('내용을 입력하세요'); return; }
    if (!focus.trim()) { setErr('간호진단/문제를 선택하거나 직접 입력하세요'); return; }
    if (!/^(\d{4}-)?\d{2}-\d{2} \d{2}:\d{2}$/.test(time.trim())) { setErr('일시 형식: 2026-11-25 14:30'); return; }
    const orig = fbMode && edit !== null ? data.notes[edit] : null;
    const fbTag = `${userName} ${stamp()}`;
    const row: Row = orig
      ? { ...orig, focus: focus.trim(), text: text.trim(), fb: [...(orig.fb || '').split('|').filter(Boolean), fbTag].join('|') }
      : { time: full(time.trim()), focus: focus.trim(), text: text.trim(), author: userName, shift: wshift, ...(aiUse.n ? { ai: String(aiUse.n), ai0: aiUse.first.slice(0, 1500), ai1: aiUse.last.slice(0, 400) } : {}) };
    setData(d => ({ ...d, notes: edit === null ? [...d.notes, row] : d.notes.map((n, k) => (k === edit ? row : n)) }));
    try { sessionStorage.removeItem(dkey); } catch {}
    reset();
  };
  const tmp = () => {
    try { sessionStorage.setItem(dkey, JSON.stringify({ time, focus, text })); flash('임시저장됨'); } catch { flash('임시저장 실패'); }
  };
  const load = () => {
    try {
      const j = JSON.parse(sessionStorage.getItem(dkey) || 'null');
      if (j) { setTime(j.time); setFocus(j.focus); setText(j.text); flash('임시저장 불러옴'); } else flash('임시저장 내용이 없어요');
    } catch { flash('불러오기 실패'); }
  };
  const copyNote = (i: number) => {
    const r = data.notes[i]; setCtx(null); if (!r) return;
    setFbMode(false); setEdit(null); setTime(stamp()); setFocus(r.focus || ''); setText(r.text || ''); setErr(''); flash('복사됨, 수정 후 저장하세요');
  };
  const delNote = (i: number) => {
    setCtx(null);
    if (data.notes[i]?.author !== userName) { setErr('내가 쓴 기록만 삭제할 수 있어요'); return; }
    setData(d => ({ ...d, notes: d.notes.filter((_, k) => k !== i) }));
    if (edit === i) reset();
  };
  const del = () => {
    if (edit === null) { reset(); return; }
    if (data.notes[edit]?.author !== userName || fbMode) { setErr('내가 쓴 기록만 삭제할 수 있어요'); return; }
    setData(d => ({ ...d, notes: d.notes.filter((_, k) => k !== edit) }));
    reset();
  };
  const open = (i: number) => {
    const r = data.notes[i]; if (!r) return;
    if (r.author !== userName) return;
    setFbMode(false);
    setEdit(i); setTime(full(r.time || '')); setFocus(r.focus || ''); setText(r.text || ''); setWshift((r.shift as 'D' | 'E' | 'N') || 'D'); setErr('');
  };
  // 우클릭 → 피드백: 남이 쓴 기록도 고칠 수 있고, 누가 고쳤는지 기록에 남는다
  const openFb = (i: number) => {
    const r = data.notes[i]; setCtx(null); if (!r) return;
    setFbMode(true); setEdit(i); setTime(full(r.time || '')); setFocus(r.focus || ''); setText(r.text || ''); setWshift((r.shift as 'D' | 'E' | 'N') || 'D'); setErr('');
  };
  const pickDx = (d: string) => { setDxSel(v => (v === d ? '' : d)); setFocus(d); setEvOpen(false); if ((data.care || []).some(c => c.dx === d)) setPlanOpen(true); };

  let lastDay = '';
  let lastDx = '';
  const view = byDx ? (() => { const order: string[] = []; rows.forEach(x => { const f = x.r.focus || '기타'; if (!order.includes(f)) order.push(f); }); return [...rows].sort((a, b) => order.indexOf(a.r.focus || '기타') - order.indexOf(b.r.focus || '기타')); })() : rows;
  return (
    <div className="nr">
      <style>{CSS}</style>
      {ctx && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 90 }} onClick={() => setCtx(null)} onContextMenu={e => { e.preventDefault(); setCtx(null); }} />
          <div className="nr-ctx" role="menu" style={{ left: Math.min(ctx.x, (typeof window !== 'undefined' ? window.innerWidth : 9999) - 130), top: ctx.y }}>
            {data.notes[ctx.i]?.author === userName
              ? <button type="button" role="menuitem" onClick={() => { const i = ctx.i; setCtx(null); open(i); }}>수정(U)</button>
              : <button type="button" role="menuitem" onClick={() => openFb(ctx.i)}>피드백</button>}
            <button type="button" role="menuitem" onClick={() => copyNote(ctx.i)}>복사(N)</button>
            <button type="button" role="menuitem" disabled={data.notes[ctx.i]?.author !== userName} onClick={() => delNote(ctx.i)}>삭제(X)</button>
            <button type="button" role="menuitem" onClick={() => { setHist(ctx.i); setCtx(null); }}>인증이력(Z)</button>
          </div>
        </>
      )}
      {hist !== null && data.notes[hist] && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 90 }} onClick={() => setHist(null)} />
          <div className="nr-ctx" style={{ left: '50%', top: '30%', transform: 'translateX(-50%)', minWidth: 260, padding: 10, fontSize: 12.5 }}>
            <b>인증이력</b>
            <div style={{ marginTop: 6 }}>작성 {data.notes[hist].author} {data.notes[hist].time}</div>
            {(data.notes[hist].fb || '').split('|').filter(Boolean).map((t, k) => <div key={k}>피드백 {t}</div>)}
            <div style={{ marginTop: 8, textAlign: 'right' }}><button type="button" style={{ width: 'auto', display: 'inline-block' }} onClick={() => setHist(null)}>닫기</button></div>
          </div>
        </>
      )}
      <div className="nr-top">
        <span className="pt1">{i0.ward} {i0.ptNo} <b>{i0.name}</b></span>
        <button type="button" onClick={() => { setSh('all'); setPf(''); setPt(''); setQ(''); setQq(''); setCtx(null); }}>새로고침</button>
        <b>기록분류</b>
        {(['all', 'D', 'E', 'N'] as const).map(k => <button key={k} type="button" className={sh === k ? 'on' : ''} onClick={() => setSh(k)}>{k === 'all' ? '전체' : k}</button>)}
        <b>기록일시</b>
        <input type="date" value={pf} onChange={e => setPf(e.target.value)} aria-label="조회 시작일" />~<input type="date" value={pt} onChange={e => setPt(e.target.value)} aria-label="조회 종료일" />
        <form className="nr-sr" style={{ marginLeft: 'auto' }} onSubmit={e => { e.preventDefault(); setQq(q); }}>
          <b>검색</b><input value={q} onChange={e => setQ(e.target.value)} aria-label="검색" style={{ width: 150 }} />
          <button type="submit" aria-label="검색"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></button>
        </form>
      </div>
      <div className="nr-3">
        <div>
          <h4 className="nr-dh">간호진단/문제{onCare && <span><button type="button" className={planOpen ? 'on' : ''} onClick={() => setPlanOpen(v => !v)}>간호계획</button><button type="button" onClick={() => onCare(true)}>이력</button></span>}</h4>
          <ul>
            {dxList.map(d => <li key={d} className={dxSel === d ? 'on' : ''} onClick={() => pickDx(d)}>{d}</li>)}
            <li className="hd">기본 간호</li>
            {Object.keys(GEN).filter(d => !dxList.includes(d)).map(d => <li key={d} className={dxSel === d ? 'on' : ''} onClick={() => pickDx(d)}>{d}</li>)}
                      </ul>
        </div>
        <div>
          <h4>내용</h4>
          <div className="nr-ts"><input value={tq} onChange={e => setTq(e.target.value)} aria-label="내용 검색" placeholder="문구 검색" />{tq && <button type="button" aria-label="지우기" onClick={() => setTq('')}>&times;</button>}</div>
          <ul>
            {tq.trim() ? <>
              {hits.map(h => <li key={h.key} className="tp" onClick={() => (h.k ? put(h.text, h.k) : setText(x => `${x}${x && !/\s$/.test(x) ? ' ' : ''}${h.text}`))}>{h.k && <b>{h.k}</b>}{h.text}<em>{h.tag}</em></li>)}
              {hits.length === 0 && <li style={{ cursor: 'default', color: 'var(--sub-text)' }}>내용 없음</li>}
            </> : <>
              {phs.flatMap(ph => (ph.n || []).map(t => <li key={`n${ph.focus}${t}`} className="tp" onClick={() => setText(x => `${x}${x && !/\s$/.test(x) ? ' ' : ''}${t}`)}>{t}</li>))}
              {phs.flatMap(ph => (['d', 'a', 'r'] as const).flatMap(k => ph[k].map(t => <li key={`${ph.focus}${k}${t}`} className="tp" onClick={() => put(t, k.toUpperCase() as 'D' | 'A' | 'R')}><b>{k.toUpperCase()}</b> {t}</li>)))}
              {own.map(t => <li key={`o${t}`} className="tp" onClick={() => setText(x => `${x}${x && !/\s$/.test(x) ? ' ' : ''}${t}`)}>{t}</li>)}
              {gen.map(t => <li key={`g${t}`} className="tp" onClick={() => setText(x => `${x}${x && !/\s$/.test(x) ? ' ' : ''}${t}`)}>{t}</li>)}
              {prev.length > 0 && <li className="hd">이전 기록</li>}
              {prev.map(t => <li key={`p${t}`} className="tp" onClick={() => setText(x => `${x}${x && !/\s$/.test(x) ? ' ' : ''}${t}`)}>{t}</li>)}
              {phs.length === 0 && own.length === 0 && gen.length === 0 && prev.length === 0 && <li style={{ cursor: 'default', color: 'var(--sub-text)' }}>내용 없음</li>}
            </>}
          </ul>
        </div>
        <div className="tb">
          <h4 className="nr-bh">기록조회<button type="button" className={byDx ? 'on' : ''} onClick={() => setByDx(v => !v)}>진단별 보기</button></h4>
          <table>
            <colgroup><col style={{ width: 108 }} /><col style={{ width: 110 }} /><col /><col style={{ width: 70 }} /></colgroup>
            <thead><tr><th>일시</th><th>간호진단/문제</th><th>내용</th><th>작성자</th></tr></thead>
            <tbody>
              {view.flatMap(({ r, i, t }) => {
                const day = t.slice(0, 10); const out = [];
                if (byDx) {
                  const f = r.focus || '기타';
                  if (f !== lastDx) { lastDx = f; out.push(<tr key={`g${f}${i}`} className="grp" onClick={() => setShut(a => (a.includes(f) ? a.filter(x => x !== f) : [...a, f]))}><td colSpan={4}>{shut.includes(f) ? '▸' : '▾'} {f}</td></tr>); }
                  if (shut.includes(f)) return out;
                } else if (day !== lastDay) { lastDay = day; out.push(<tr key={`d${day}`} className="day"><td colSpan={4}>{day}{day === today ? ' (오늘)' : ''}</td></tr>); }
                out.push(<tr key={i} className={isRed(r) ? 'red' : ''} onClick={() => { setCtx(null); open(i); }} onContextMenu={e => { e.preventDefault(); setCtx({ x: e.clientX, y: e.clientY, i }); }} style={{ cursor: r.author === userName ? 'pointer' : 'default' }}><td>{t.slice(5)}</td><td>{r.focus}</td><td className="c">{r.text}{r.fb && <span className="nr-fb">피드백 {r.fb.split('|').slice(-1)[0]}</span>}</td><td>{r.author}{r.shift ? ` (${r.shift})` : ''}</td></tr>);
                return out;
              })}
              {rows.length === 0 && <tr><td colSpan={4} className="none">내용 없음</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <div className="nr-w">
        <div className="nr-m">
          <b>{edit === null ? '기록작성' : fbMode ? '피드백 수정' : '기록수정'}</b>
          {err && <span className="nr-err">{err}</span>}{info && <span style={{ color: '#047857' }}>{info}</span>}
          <button type="button" onClick={tmp}>임시저장</button>
          <button type="button" onClick={load}>불러오기</button>
          <button type="button" className="p" onClick={save}>저장</button>
          {aiId && <button type="button" className="ai" onClick={askAi} disabled={aiBusy}>{aiBusy ? 'AI 확인 중' : 'AI 도움'}</button>}
          <button type="button" onClick={reset}>초기화</button>
          <button type="button" disabled title="준비 중">서명</button>
          <button type="button" className="d" onClick={del}>기록 삭제</button>
        </div>
        <div className="r1">
          <select value={wshift} onChange={e => setWshift(e.target.value as 'D' | 'E' | 'N')} aria-label="근무"><option value="D">D 전체</option><option value="E">E 전체</option><option value="N">N 전체</option></select>
          <button type="button" onClick={() => setFree(v => !v)} style={{ padding: '3px 10px', border: '1px solid var(--border)', borderRadius: 4, background: free ? 'var(--primary)' : '#fff', color: free ? '#fff' : 'inherit', cursor: 'pointer' }}>직접입력</button>
          {free ? <input style={{ width: 200 }} placeholder="간호진단/문제" value={focus} onChange={e => setFocus(e.target.value)} /> : <span>{focus}</span>}
          <button type="button" onClick={draft} style={{ padding: '3px 10px', border: '1px solid var(--border)', borderRadius: 4, background: '#fff', cursor: 'pointer' }}>수행내용 불러오기</button>
        </div>
        {(aiFb || aiErr) && (
          <div className="nr-ai">
            {aiErr && <p className="e">{aiErr}</p>}
            {aiFb && <>
              {aiFb.good && <p className="g">{aiFb.good}</p>}
              {aiFb.checks.length === 0 && <p>더 확인할 점이 보이지 않아요.</p>}
              {aiFb.checks.map((c, k) => <p key={k}><b>{c.issue}</b>{c.tip}</p>)}
            </>}
            <button type="button" className="x" onClick={() => { setAiFb(null); setAiErr(''); }}>닫기</button>
          </div>
        )}
        {dp && (
          <div className="nr-pop">
            <div className="nr-pop-h"><b>수행내용 선택</b><span>오늘 수행, 측정한 내역</span><button type="button" onClick={() => setDp(false)}>닫기</button></div>
            <div className="nr-pop-l">
              {cands.map(c => <label key={c.key}><input type="checkbox" checked={pick.includes(c.key)} onChange={e => setPick(pk => (e.target.checked ? [...pk, c.key] : pk.filter(x => x !== c.key)))} />{c.text}</label>)}
              {cands.length === 0 && <span className="nr-pop-n">오늘 수행한 내역이 없어요.</span>}
            </div>
            <div className="nr-pop-f"><button type="button" onClick={() => setPick(pick.length === cands.length ? [] : cands.map(c => c.key))}>{pick.length === cands.length && cands.length > 0 ? '선택 해제' : '전체 선택'}</button><button type="button" className="p" onClick={applyDraft}>불러오기</button></div>
          </div>
        )}
        {planOpen && (
          <div className="nr-plan">
            {care ? (<>
              <div><b>목표</b>{lines(care.goal).length ? lines(care.goal).map(t => <span key={t} className="g">{t}</span>) : <span className="n">입력된 목표 없음</span>}</div>
              <div><b>중재</b>{lines(care.plan).length ? lines(care.plan).map(t => <button key={t} type="button" title="누르면 수행 문구가 입력됩니다" onClick={() => put(`${t.replace(/[.\s]+$/, '')} 시행함.`, 'A')}>{t}</button>) : <span className="n">입력된 중재 없음</span>}</div>
              <div className="ev">
                <button type="button" onClick={() => setEvOpen(v => !v)}>평가</button>
                {evOpen && <>
                  <select value={ev.r} onChange={e => setEv(x => ({ ...x, r: e.target.value }))} aria-label="목표 달성">{['달성', '부분 달성', '미달성'].map(o => <option key={o}>{o}</option>)}</select>
                  <input value={ev.t} onChange={e => setEv(x => ({ ...x, t: e.target.value }))} placeholder="평가 내용" aria-label="평가 내용" />
                  <button type="button" className="p" onClick={doEval}>확인</button>
                </>}
                <button type="button" onClick={() => onCare?.(false)} style={{ marginLeft: 'auto' }}>간호과정 창</button>
              </div>
            </>) : (
              <div><span className="n">{focus === 'SR' ? '간호진단/문제를 선택하면 해당 간호계획이 표시됩니다' : '선택한 진단의 진행 중인 간호계획이 없습니다'}</span><button type="button" onClick={() => onCare?.(false)} style={{ marginLeft: 'auto' }}>간호과정 창</button></div>
            )}
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '150px minmax(0,1fr)', gap: 8, alignItems: 'start' }}>
          <input value={time} onChange={e => setTime(e.target.value)} aria-label="일시" style={{ width: '100%', padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 4, boxSizing: 'border-box' }} />
          {chartVals.length > 0 && (
            <div className="nr-cv"><em>차트 값 넣기</em>{chartVals.map(c => <button key={c.k} type="button" onClick={() => put(c.text, 'D')}>{c.label}</button>)}</div>
          )}
          <textarea placeholder={'D)\nA)\nR)'} value={text} onChange={e => setText(e.target.value)} />
        </div>
      </div>
    </div>
  );
}
