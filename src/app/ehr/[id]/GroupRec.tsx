'use client';

import { useMemo, useState } from 'react';

type Sub = { s: string; items: string[] };
type Opt = { t: string; s?: number };
type Rw = { d: string; o?: Opt[]; text?: string };
type Grp = { g: string; key: string; scale?: boolean; rows: Rw[] };
type Kind = { t: 'sel'; o: string[] } | { t: 'num'; u?: string } | { t: 'txt' };
const REASON = ['입원 시', '고위험', '정기적 재평가', '수술, 시술(OP) 후', '상태 변화 시', '낙상 발생 후'];
const SITES = ['머리', '목', '어깨', '가슴', '복부', '허리', '엉덩이', '팔', '다리', '수술부위'];
const RLB: Opt[] = [{ t: 'Rt.' }, { t: 'Lt.' }, { t: 'Both' }];
const rs = (l: string[]): Rw[] => l.map(d => ({ d }));
const sc = (l: [string, [number, string][]][]): Rw[] => l.map(([d, o]) => ({ d, o: o.map(([s, t]) => ({ t, s })) }));
// 실제 EMR 그룹기록 창의 항목 구성
const SPEC: Record<string, Grp[]> = {
  '낙상위험평가': [
    { g: '평가사유', key: '낙상 평가 사유', rows: rs(['초기평가(입원 등)', '정기적 재평가', '전동 시', '수술/고위험 시술 후', '진정치료 후', '낙상관련 의약품 투여 후', '낙상발생 시']) },
    { g: '낙상 위험 평가도구(성인-Morse fall scale)', key: '낙상위험 평가도구(Morse)', scale: true, rows: sc([
      ['낙상력(3개월 이내)', [[25, '있음'], [0, '없음']]],
      ['이차진단(부진단)', [[15, '두개 이상의 진단(완치된 것 제외) 있음 (예: 당뇨, 고혈압 등 현재 지속적으로 치료 또는 f/u 하는 질환이 있는 경우)'], [0, '하나의 진단만 있음']]],
      ['의식장애', [[15, '자신의 기능수준을 과대평가하거나 잊어버림'], [0, '자신의 기능 수준에 대해 잘 알고 있음']]],
      ['보행보조', [[30, '가구를 잡고 보행(IV pole, 벽, 침대 가장자리, 복도 난간 등)'], [15, '목발/지팡이/보행기 사용'], [0, '보조기 사용하지 않음/침상안정 휠체어/간호사가 도움']]],
      ['정맥수액/Heparin lock', [[20, '있음'], [0, '없음']]],
      ['걸음걸이', [[20, '장애가 있음'], [10, '허약함'], [0, '정상/침상안정/ 부동']]],
    ]) },
  ],
  '낙상예방교육 위험간호중재(성인)': [
    { g: '환경 및 시설 관리', key: '환경 및 시설 관리', rows: rs(['침상 및 주변 정리 정돈', 'side rail,침대바퀴 잠금장치,안전 바 유지 점검', '샤워실과 화장실 미끄럼 방지 점검', '조명 밝기 조절과 바닥에 물기 제거']) },
    { g: '(표준)낙상에 대한 직원들의 정보 공유', key: '낙상에 대한 직원들의 정보 공유', rows: rs(['낙상 고위험 표지를 침상에 부착']) },
    { g: '환자, 보호자에게 낙상 예방교육', key: '환자, 보호자에게 낙상 예방교육', rows: rs(['교육(입원 시 유인물 제공)', '시설물 이용에 대한 교육(콜벨,side rail,보행기구, 휠체어 등)', '체위 이동과 보행시 주의사항 점검']) },
  ],
  '욕창위험평가도구(성인)': [
    { g: '욕창 평가 사유', key: '욕창 평가 사유', rows: rs(['초기평가(입원 등)', '정기적 재평가', '전동 후', '수술, 고위험 시술 후', '의식저하 시', '마비 시']) },
    { g: '욕창위험 평가도구(Braden)', key: '욕창위험 평가도구(Braden)', scale: true, rows: sc([
      ['감각인지', [[1, '자극에 반응 없음'], [2, '통증에만 반응'], [3, '약간 제한됨'], [4, '제한 없음']]],
      ['습한정도', [[1, '계속(땀, 소변에 항상 젖어 있음)'], [2, '자주'], [3, '가끔'], [4, '건조']]],
      ['활동상태', [[1, '침상안정'], [2, '의자에 앉을 수 있음'], [3, '때때로 보행'], [4, '정상']]],
      ['기동력', [[1, '완전부동'], [2, '매우 제한됨'], [3, '약간 제한됨'], [4, '정상']]],
      ['영양상태', [[1, '불량(제공된 음식의 1/3도 먹지 못함)'], [2, '부족'], [3, '적절함'], [4, '양호']]],
      ['마찰력/ 전단력', [[1, '문제 있음'], [2, '잠재적 문제 있음'], [3, '문제 없음']]],
    ]) },
  ],
  '통증평가': [
    { g: '통증 평가 사유', key: '통증 평가 사유', rows: rs(['초기평가(입원 등)', '정기적 재평가', '전동', '수술/고위험 시술', '통증 호소', '통증 중재 후']) },
    { g: '* 통증유무', key: '통증유무', rows: [{ d: '통증유무', o: [{ t: '유' }, { t: '무' }] }] },
    { g: '통증 시작시기', key: '통증 시작시기', rows: [{ d: '통증 시작시기', text: '' }] },
    { g: '* 통증위치', key: '통증위치', rows: [
      { d: 'Head', o: RLB }, { d: 'Neck', o: RLB }, { d: 'Shoulder', o: RLB }, { d: 'Chest', o: RLB },
      { d: 'Abdomen', o: [{ t: 'Whole abdomen' }, { t: 'RUQ' }, { t: 'LUQ' }, { t: 'RLQ' }, { t: 'LLQ' }] },
      { d: 'Back', o: RLB }, { d: 'Arm', o: RLB }, { d: 'Leg', o: RLB }, { d: 'Hip', o: RLB },
      ...rs(['Generalache', '수술부위', '삽관부위', '표현못함', '기타']),
    ] },
    { g: '* 통증강도(척도)', key: '통증강도(척도)', rows: [{ d: '통증강도(척도)', o: [{ t: 'NRS' }, { t: 'FPRS' }, { t: 'FLACC' }] }] },
    { g: '* 통증강도(점수)', key: '통증강도(점수)', rows: [{ d: '통증강도(점수)', text: '0~10' }] },
    { g: '* 통증양상', key: '통증양상', rows: rs(['쑤심', '묵직함', '우리함', '당김', '뻐근함', '욱신거림', '날카로움', '찢어지는듯함', '짓누르는듯함', '타는듯함', '저린감', '죄는듯함', '다른 부위로 퍼지는듯함', '표현못함', '기타']) },
  ],
  '통증완화중재': [
    { g: '비약물요법', key: '비약물요법', rows: rs(['온요법', '냉요법', '자세변경', '마사지/지압', '심호흡 등 이완요법', '(신생아)Pacifier 적용', '(신생아)환아 감싸주기', '(신생아)안아주기', '(신생아)달래주기', '(신생아)환경자극 감소', '(신생아)자세변경']) },
    { g: '약물요법', key: '약물요법', rows: [...rs(['정기적 진통제 투여 상태(경구, 주사제 등)', '지속적 진통제 투여 상태(CIV, patch 등)', '자가통증조절기 주입 시작', '자가통증조절기 적용 상태']), { d: '추가 진통제 투여', o: [{ t: '기타' }, { t: '주사제' }, { t: '경구' }] }, ...rs(['진통제 용량 조절', '진통제 투여 중단'])] },
  ],
  '의식수준': [
    { g: '의식수준', key: '의식수준', rows: [{ d: '의식수준', o: ['명료(Alert)', '졸림(Drowsy)', '혼미(Stupor)', '반의식(Semi-Coma)', '무의식(Coma)', '기타', 'confusion', 'Sedation'].map(t => ({ t })) }] },
  ],
};
const KIND: Record<string, Kind> = {
  '낙상 평가 사유': { t: 'sel', o: REASON },
  '욕창 평가 사유': { t: 'sel', o: REASON.slice(0, 5) },
  '통증 평가 사유': { t: 'sel', o: REASON.slice(0, 5) },
  '욕창위험 평가도구(Braden)': { t: 'num', u: '점 (6~23)' },
  '낙상위험 평가도구(Morse)': { t: 'num', u: '점 (0~125)' },
  '통증유무': { t: 'sel', o: ['있음', '없음'] },
  '통증 시작시기': { t: 'sel', o: ['급성', '만성', '수술 후', '1시간 이내', '어제부터'] },
  '통증강도(척도)': { t: 'sel', o: ['NRS', 'FACES', 'FLACC'] },
  '통증위치': { t: 'sel', o: SITES },
  '통증강도(점수)': { t: 'sel', o: Array.from({ length: 11 }, (_, i) => String(i)) },
  '통증양상': { t: 'sel', o: ['쑤심', '찌름', '욱신거림', '타는 듯함', '조임', '뻗침', '쥐어짜는 듯함'] },
  '비약물요법': { t: 'sel', o: ['냉찜질', '온찜질', '자세변경', '이완요법', '마사지', '주의 분산'] },
  '약물요법': { t: 'sel', o: ['처방 진통제 투여', 'PRN 진통제 투여'] },
  '제외대상(고위험중재 대상)': { t: 'sel', o: ['해당', '해당 없음'] },
  '억제대 적용 사유': { t: 'sel', o: ['치료기구 자가 제거 위험', '낙상 위험', '불안정, 섬망', '의사 처방'] },
  '억제대 종류': { t: 'sel', o: ['손목 억제대', '발목 억제대', '조끼 억제대', '장갑형'] },
  '적용 부위': { t: 'sel', o: ['양 손목', '우측 손목', '좌측 손목', '양 발목', '몸통'] },
  '보호자 설명 및 동의': { t: 'sel', o: ['설명 후 동의함', '보호자 부재'] },
  '말초순환 확인': { t: 'sel', o: ['이상 없음', '창백, 냉감', '부종'] },
  '피부 상태 확인': { t: 'sel', o: ['이상 없음', '발적', '찰과상'] },
  '해제 가능 여부 평가': { t: 'sel', o: ['유지', '해제'] },
  '격리 종류': { t: 'sel', o: ['접촉주의', '비말주의', '공기주의', '보호격리'] },
  '산소 공급 방법': { t: 'sel', o: ['비강캐뉼라', '단순 마스크', '벤츄리 마스크', '비재호흡 마스크'] },
  '산소 유량(L/min)': { t: 'num', u: 'L/min' },
  '호흡 양상': { t: 'sel', o: ['규칙적', '빠른 호흡', '얕은 호흡', '보조근 사용'] },
  '튜브 종류': { t: 'sel', o: ['L-tube', 'Foley catheter', 'JP drain', 'Hemovac', 'Chest tube', 'T-tube'] },
  '배액 양상': { t: 'sel', o: ['장액성', '혈성', '장액혈성', '담즙성', '농성'] },
  '배액량(mL)': { t: 'num', u: 'mL' },
};

export default function GroupRec({ cat, hours, defHour, initItem, get, onSave, onClose }: {
  cat: { g: string; guide: string; subs: Sub[] };
  hours: string[]; defHour: string; initItem?: string;
  get: (it: string, h: string) => string;
  onSave: (vals: Record<string, string>, h: string) => void;
  onClose?: () => void;
}) {
  const [h, setH] = useState(defHour);
  const [tab, setTab] = useState(() => Math.max(0, cat.subs.findIndex(x => !!initItem && (x.items.includes(initItem) || x.s === initItem))));
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [opt, setOpt] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const sub = cat.subs[Math.min(tab, cat.subs.length - 1)];
  // 실제 구성이 있는 소분류는 그대로, 없는 항목은 항목 하나짜리 묶음으로 만든다
  const groups: Grp[] = useMemo(() => {
    const spec = SPEC[sub.s];
    const covered = new Set((spec || []).map(g => g.key));
    const rest: Grp[] = sub.items.filter(it => !covered.has(it)).map(it => {
      const k = KIND[it];
      return { g: it, key: it, rows: [k?.t === 'sel' ? { d: it, o: k.o.map(t => ({ t })) } : k?.t === 'num' ? { d: it, text: k.u || '' } : { d: it }] };
    });
    return [...(spec || []), ...rest];
  }, [sub]);
  const id = (g: Grp, r: Rw) => `${g.key}|${r.d}`;
  const total = (g: Grp) => g.rows.reduce((a, r) => a + (on[id(g, r)] ? (r.o?.find(o => o.t === opt[id(g, r)])?.s ?? 0) : 0), 0);
  const reset = () => { setOn({}); setOpt({}); setMsg(''); };
  const save = () => {
    const out: Record<string, string> = {};
    for (const g of groups) {
      const picked = g.rows.filter(r => on[id(g, r)]);
      if (!picked.length) continue;
      if (g.scale) {
        if (picked.length < g.rows.length || picked.some(r => !opt[id(g, r)])) { setMsg(`${g.g}: 모든 항목을 선택해 주세요`); return; }
        out[g.key] = `${total(g)}점`;
        continue;
      }
      const parts = picked.map(r => (r.o ? `${r.d}${opt[id(g, r)] ? `: ${opt[id(g, r)]}` : ''}` : r.text !== undefined ? `${opt[id(g, r)] || ''}` : r.d));
      out[g.key] = g.rows.length === 1 && g.rows[0].o ? (opt[id(g, picked[0])] || '시행') : parts.filter(Boolean).join(', ');
    }
    if (!Object.keys(out).length) { setMsg('저장할 항목을 선택해 주세요'); return; }
    onSave(out, h);
    onClose?.(); // 저장되면 창을 닫는다
  };
  const del = () => {
    const out: Record<string, string> = {};
    groups.forEach(g => { if (get(g.key, h)) out[g.key] = ''; });
    if (!Object.keys(out).length) { setMsg(`${h}시 칸에 삭제할 기록이 없습니다`); return; }
    onSave(out, h);
    setMsg(`${h}시 칸의 기록을 삭제했습니다`);
  };
  return (
    <div className="gr">
      <style>{`
        .gr { display: flex; flex-direction: column; height: 100%; min-height: 0; font-size: 12.5px; }
        .gr-top { display: flex; gap: 10px; align-items: center; padding: 6px 10px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
        .gr-top select { padding: 3px 6px; border: 1px solid var(--border); border-radius: 3px; background: #fff; }
        .gr-tabs { display: flex; gap: 2px; }
        .gr-tabs button { border: 1px solid var(--border); background: #f3f6fa; padding: 3px 12px; font: inherit; cursor: pointer; border-radius: 4px 4px 0 0; }
        .gr-tabs button.on { background: #fff; color: var(--primary); font-weight: 700; }
        .gr-sc { flex: 1; overflow: auto; min-height: 0; }
        .gr table { width: 100%; border-collapse: collapse; min-width: 0 !important; }
        .gr th { position: sticky; top: 0; background: #fff; border: 1px solid var(--border); padding: 5px 6px; z-index: 1; }
        .gr td { border: 1px solid var(--border); padding: 4px 8px; vertical-align: middle; background: #f4f4f4; }
        .gr td.g { background: #fff; width: 150px; } .gr td.c { text-align: center; width: 44px; } .gr td.s { text-align: right; width: 56px; background: #fff; }
        .gr tr.on td:not(.g) { background: #dbe4f3; }
        .gr td.o label { display: flex; align-items: flex-start; gap: 4px; margin: 2px 0; cursor: pointer; }
        .gr .req { color: #dc2626; font-weight: 700; }
        .gr-ft { position: sticky; bottom: 0; z-index: 3; background: #fff; display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-top: 1px solid var(--border); }
        .gr-ft .sm { margin-right: auto; font-weight: 700; } .gr-ft .ms { color: var(--primary); }
        .gr-ft button { border: 1px solid var(--primary); background: #fff; color: var(--primary); border-radius: 4px; padding: 4px 16px; font: inherit; font-weight: 700; cursor: pointer; }
        .gr td input[type=text] { width: 100%; box-sizing: border-box; padding: 3px 6px; border: 1px solid var(--border); border-radius: 3px; }
      `}</style>
      <div className="gr-top">
        <b>{cat.g}</b>기록 시간
        <select value={h} onChange={e => { setH(e.target.value); reset(); }}>{hours.map(x => <option key={x} value={x}>{x}시</option>)}</select>
        {cat.subs.length > 1 && <div className="gr-tabs">{cat.subs.map((sb, k) => <button key={sb.s} type="button" className={k === tab ? 'on' : ''} onClick={() => { setTab(k); reset(); }}>{sb.s}</button>)}</div>}
      </div>
      <div className="gr-sc">
        <table>
          <thead><tr><th>항목</th><th>선택</th><th>상세항목</th><th>기록 내용</th><th>점수</th></tr></thead>
          <tbody>
            {groups.flatMap(g => g.rows.map((r, k) => {
              const rid = id(g, r);
              const sel = !!on[rid];
              return (
                <tr key={rid} className={sel ? 'on' : ''} style={{ cursor: 'pointer' }} onClick={e => { if ((e.target as HTMLElement).closest('input, label')) return; setOn(p => ({ ...p, [rid]: !p[rid] })); }}>
                  {k === 0 && <td className="g" rowSpan={g.rows.length}><span className={g.g.startsWith('*') ? 'req' : ''}>{g.g}</span>{g.scale && <div>합계 {total(g)}</div>}</td>}
                  <td className="c"><input type="checkbox" checked={sel} onChange={e => setOn(p => ({ ...p, [rid]: e.target.checked }))} /></td>
                  <td>{r.d}</td>
                  <td className="o">
                    {r.o?.map(o => <label key={o.t}><input type="radio" name={rid} checked={opt[rid] === o.t} onChange={() => { setOpt(p => ({ ...p, [rid]: o.t })); setOn(p => ({ ...p, [rid]: true })); }} /><span>{o.s !== undefined ? `${o.s}: ` : ''}{o.t}</span></label>)}
                    {r.text !== undefined && <input type="text" value={opt[rid] || ''} placeholder={r.text} onChange={e => { setOpt(p => ({ ...p, [rid]: e.target.value })); if (e.target.value) setOn(p => ({ ...p, [rid]: true })); }} />}
                  </td>
                  <td className="s">{g.scale && r.o ? (r.o.find(o => o.t === opt[rid])?.s ?? 0) : ''}</td>
                </tr>
              );
            }))}
          </tbody>
        </table>
      </div>
      <div className="gr-ft">
        <span className="sm ms">{msg}</span>
        <button type="button" onClick={reset}>초기화</button>
        <button type="button" onClick={del}>삭제</button>
        <button type="button" onClick={save}>저장</button>
        {onClose && <button type="button" onClick={onClose}>종료</button>}
      </div>
    </div>
  );
}
