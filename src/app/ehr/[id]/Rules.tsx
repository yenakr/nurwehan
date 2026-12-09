'use client';
import { useState } from 'react';

type Sec = { h: string; p: string[] };
type Doc = { id: string; title: string; date: string; secs: Sec[] };

const DOCS: Doc[] = [
  {
    id: 'narc', title: '마약/향정의약품 관리 지침', date: '2023.11.08',
    secs: [
      { h: '마약류 저장 시설 점검', p: [
        '매일 데이 근무자가 마약금고, 냉장고 등 저장시설의 이상 유무와 재고량을 점검하고 확인자에 서명한다.',
        '병동 관리자는 저장시설을 점검하고 관리자에 서명한다.',
        '마약/향정 비치의약품 보관부서는 의료용 마약류 저장시설 점검부를 주 1회 작성하고 익월 첫째 주까지 약제팀 사무실에 제출한다.',
      ] },
      { h: '주사 마약/향정 관리', p: [
        '매 근무 전 마약/향정대장의 투약, 반납, 비치사용, 인계 내역과 수량을 확인하고 인수자가 인계 서명을 한다.',
        '출고된 약품이 병동에 올라오면 수령 확인을 한다.',
        '수령한 약품은 잠금장치가 있는 저장시설에 보관한다. 잔량도 약제팀에 반납하기 전까지 잠금장치가 있는 곳에 보관한다.',
        '잔량을 반납하고 약사 서명이 된 잔량리스트는 1주간 보관한 뒤 폐기한다.',
        '개봉 후 사용하지 않은 주사 마약은 오픈 후 전량반납으로 기록하고 액팅한 뒤 전량반납 절차에 맞춰 반납한다.',
        '수령, 반납, 잔량반납 등 이동 시에는 시건장치가 있는 마약운반통을 사용한다.',
      ] },
      { h: '경구 마약/향정 관리', p: [
        '매 근무 전 마약금고와 약카트의 수량을 경구 마약/향정 조회 현황의 부서별 총 잔여량과 비교하고, 인계받은 간호사가 서명한다. 패치도 포함한다.',
        '잔여수량이 없어도 인계 후 서명한다.',
        '수령하면 마약은 마약금고에, 향정은 잠금장치가 있는 약카트에 보관한 뒤 수령 확인을 한다.',
        '반납리스트는 1주간 보관 후 폐기한다.',
        '지참약은 보관 지침약 확인 리스트에 작성하고 같은 방식으로 보관한다.',
        '처방 취소로 반납되지 않는 경구 마약/향정은 약제팀으로 내려 폐기한다. 전동 시에는 보내는 부서에서 남은 마약을 해결하고 전동한다.',
      ] },
    ],
  },
  {
    id: 'inj', title: '주사 마약/중점향정의약품(2% Fresofol MCT, Anepol 등) 관리', date: '2024.02.01',
    secs: [
      { h: '수령', p: [
        '간호사는 마약처방전, 투약라벨, 마약운반통을 근무시간에 따라 담당 서무원에게 전달한다. 평일 데이는 상주 서무원, 평일 이브닝, 나이트, 주말, 공휴일은 병동 담당 서무원이다.',
        '서무원은 약제팀에서 약품을 직접 손에서 손으로 수령해 마약운반통에 담아 병동 간호사에게 직접 전달한다. 약카트는 사용하지 않는다.',
      ] },
      { h: '보관', p: [
        '마약수령확인 화면에서 수령 확인 후 마약금고에 보관한다. 매 근무 시작 전 업무담당 간호사가 목록과 수량을 확인하고 인수인계한다.',
      ] },
      { h: '반납', p: [
        '조제 전 미수령: 약제팀 조제 전에 처방이 D/C되어 불출되지 않은 경우로 별도 반납 처리가 필요 없다.',
        '조제 중 미수령: 반납처방전, 반납리스트, 마약처방전을 서무원이 약제팀에 직접 전달한다.',
        '전량 반납: 수령한 약품의 처방이 D/C된 경우다. 반납처방전, 반납리스트, 약품(마약운반통)을 서무원이 약제팀에 직접 전달하고, 약제팀이 즉시 처리한 뒤 반납리스트를 돌려준다.',
        '잔량 반납: 남은 약을 주사기에 재어 빈 약병과 함께 마약금고에 보관한다. 남은 용량이 처방과 맞는지가 중요하다. 간호사는 수량과 목록을 확인해 반납시간에 맞춰 서무원에게 전달하고, 서무원은 평일 14:00~14:30에 주사약국 내 마약류 잔량반납함에 반납한다. 14:30 이후와 주말, 공휴일에 생긴 잔량은 병동에 보관했다가 평일 반납시간에 반납한다.',
        '폐기 반납: 개봉했으나 사용하지 않아 폐기하는 경우다. 처방조회 리스트 2장(담당간호사, 파트장 서명)과 폐기약제를 평일 14:00~14:30에 서무원에게 전달한다.',
      ] },
      { h: '반납리스트 관리', p: [
        '서무원은 약제팀 반납처리 완료시간인 16:00 이후에 반납리스트를 받아 병동에 전달한다.',
        '간호사는 받은 반납리스트를 확인하고 1주간 보관한다. EHR 약품반납관리에서 반납처리 과정을 확인한 뒤 폐기한다.',
        '퇴원/사망 환자의 마약/향정의약품은 즉시 반납처리한다. 5일 이상 지난 약품은 반납할 수 없으니 반납기간을 지킨다. 입원환자의 약품은 당일 반납하고, 해당일이 휴일이면 다음 월요일까지 반납한다.',
      ] },
    ],
  },
  {
    id: 'mat', title: '처치/재료 반납과 의사 D/C', date: '추가 안내',
    secs: [
      { h: '처치/재료 간호반납', p: [
        '간호반납으로 진료비가 환불 처리된다.',
        '처치/재료 반납 화면에서 반납횟수를 입력하고 반납한다. 엑셀 파일을 출력해 재료와 함께 케어캠프에 전달한다.',
        '당일 처방은 삭제하고 과거 처방은 반납한다.',
      ] },
      { h: '재료 의사 D/C', p: [
        '당일 재료처방을 의사가 D/C하면 처치재료 입력 화면에서 사라진다. 간호사 삭제와 같아서 간호 업무는 없다.',
        '과거일자 재료처방은 의사 D/C가 불가하다(처방코드가 X로 시작하는 경우). 반드시 간호반납으로 진행한다.',
        '처치료는 과거일자 D/C가 가능하다. D/C하면 다음날 진료비에 반영되므로 간호반납이 필요 없다.',
      ] },
    ],
  },
  {
    id: 'narcall', title: '주사 마약/향정 전량반납', date: '추가 안내',
    secs: [
      { h: '개봉 후 사용하지 않은 경우', p: [
        '솔루션에는 개봉 후 사용하지 않은 주사 마약/향정의 전량 폐기 반납 기능이 없다.',
        '주사 액팅 시 코멘트에 오픈 후 전량반납을 입력한다.',
        '약제팀에 전달하는 출력물에 전량반납과 사유를 기재하고, 반납 간호사와 파트장이 서명한다.',
        '처방조회 화면에서 주사를 선택해 기본출력(가로) 2장을 출력하고, 조회된 표 하단에 양식에 맞춰 수기로 기입한다. 약사 서명본은 병동에, 간호사/파트장 서명본은 약국에 보관한다.',
        '마약/향정이 잘 보이도록 표시해 약제팀에 전달하고, 약제팀에서 2년간 보관한다.',
      ] },
    ],
  },
  {
    id: 'skin', title: '수술 전 처치 및 간호상태 확인표 (Skin test)', date: '추가 안내',
    secs: [
      { h: '입력', p: [
        'Skin test를 시행하지 않는 항생제는 예만 선택해 저장할 수 있다.',
        'Skin test +/- 입력값을 지우려면 skin test 글자를 클릭한다.',
      ] },
    ],
  },
  {
    id: 'init', title: '간호초기평가', date: '추가 안내',
    secs: [
      { h: '수정', p: [
        '내용을 수정하면 이력에 수정일시와 서명자 정보가 쌓인다.',
        '수정한 내용은 병동뷰에 그대로 반영되어 사본발급 내용이 된다.',
        '인증평가 항목이므로 처음 입력할 때 정확히 입력한다. 서명 24시간 이후에는 절대 수정하지 않는다.',
      ] },
    ],
  },
  {
    id: 'opd', title: '퇴원환자 외래예약', date: '추가 안내',
    secs: [
      { h: '자동 생성되는 2차예약', p: [
        '퇴원환자에게 의사가 외래검사를 처방하며 희망일자를 입력하면 2차진료가 자동으로 생성된다. 이는 검사용 예약으로 환자 진료와는 관련이 없다.',
        '의사가 외래예약이 되었다고 전달하는 경우가 있으나, 퇴원처방에 외래예약 처방이 있으면 반드시 간호사 화면에서 외래예약을 진행한다.',
        '자동 생성된 2차예약은 환자 툴바에서 수술명 옆의 화살표를 눌러 수진정보에서 확인할 수 있다.',
      ] },
    ],
  },
  {
    id: 'pain', title: '의약정보지 2026년 1호 통증 평가와 진통제', date: '의약정보 Vol. 36',
    secs: [
      { h: '통증 평가 도구', p: [
        '자기보고: VAS, NRS, VRS가 가장 많이 쓰인다. NRS는 0~10으로 표현하며 임상에서 급성통증 평가에 적합하다.',
        'FP(R)S 얼굴 그림 척도: 3세 이상 어린이, 노인, 의사소통이 어려운 환자에게 쓴다.',
        'FLACC(Face, Legs, Activity, Cry, Consolability): 3세 미만 소아나 의사소통이 불가능한 환자에게 쓰며 항목당 0~2점이다.',
        'PAINAD(Breathing, Vocal, Facial, Body, Consolability): 의사소통이 불가능한 중증 치매 환자에게 쓴다.',
        '생리 반응(심박수, 혈압, 호흡, 발한, 동공확장)은 스트레스나 불안에서도 나타나므로 보조로만 쓴다.',
        '다차원 평가: MPQ는 통증의 질을, BPI는 통증 강도와 일상생활에 미치는 영향을 0~10점으로 평가한다.',
      ] },
      { h: 'PQRST 통증 평가', p: [
        'P 유발, 완화 요인: 무엇을 하면 생기거나 줄어드는가.',
        'Q 성질: 찌름, 타는 느낌 등.',
        'R 위치, 방사: 어디가 아프고 다른 곳으로 퍼지는가.',
        'S 강도: 0~10(NRS)으로 표현하면 얼마인가.',
        'T 시간: 언제 시작했고 얼마나 지속되는가.',
      ] },
      { h: '약물 치료', p: [
        '비마약성 진통제는 경도~중등도 통증에 가장 먼저 쓴다. Acetaminophen은 위장 장애가 적지만 간장해가 나타날 수 있다.',
        'NSAIDs 중 non-selective COX 억제제는 위장 장애, 출혈, 신기능 저하에 주의한다. selective COX-2 억제제는 이런 부작용은 적지만 혈전 위험이 늘 수 있다.',
        '마약성 진통제는 중등도~심한 통증에 쓰며 졸림, 변비, 호흡 억제, 의존성에 주의한다.',
        '보조 진통제: 항우울제와 항경련제는 신경병성 통증에, 국소 마취제는 국소 통증과 신경통에 쓴다. 국소 진통제는 전신 부작용이 적다.',
      ] },
      { h: 'WHO 진통제 원칙', p: [
        '1단계 비마약성 진통제(Acetaminophen, NSAIDs), 2단계 약한 마약성 진통제(Codeine, Tramadol), 3단계 강한 마약성 진통제(Morphine, Fentanyl, Oxycodone). 필요하면 보조 약물을 함께 쓴다.',
        '5가지 원칙: 가능하면 경구로(by the mouth), 정해진 시간에 규칙적으로(by the clock), 단계적으로(by the ladder), 환자별 용량으로(for the individual), 부작용 관리와 지속 평가(attention to detail).',
      ] },
      { h: '마약성 진통제 등가용량 (경구)', p: [
        '모르핀 30mg 기준 등가용량: Codeine 약 200mg, Hydrocodone 약 30mg, Oxycodone 약 20mg, Tapentadol 약 75~100mg, Fentanyl patch 12~25mcg/hr.',
      ] },
      { h: '마약성 진통제 등가용량 (주사)', p: [
        '모르핀 10mg 기준 등가용량: Oxycodone 약 10~14mg, Fentanyl 약 100mcg, Remifentanil 약 100mcg, Pethidine 약 100mg.',
      ] },
    ],
  },
  {
    id: 'unafra', title: '의약정보지 2026년 1호 UNAFRA (Opiranserin)', date: '의약정보 Vol. 36',
    secs: [
      { h: '개요', p: [
        '성분 Opiranserin HCl, 1000mg/100ml/V. GlyT2와 5-HT2A 저해제로 중추와 말초신경계에서 진통 효과를 낸다.',
        '성인의 수술 후 중등도~중증 급성통증 조절을 위한 단기요법이다.',
      ] },
      { h: '용법', p: [
        '단회 투여하며 필요하면 PCA를 쓸 수 있다. 부하용량 160mg을 30분간, 유지용량 840mg을 9시간 30분간 정맥 점적하고 최대 1,000mg을 넘기지 않는다.',
        '1,000mg(100ml)을 생리식염주사액 400ml에 희석해 총 500ml를 10시간 동안 말초정맥으로 점적한다. 조제 후 48시간 이내에 사용한다. 경막외, 척수 투여는 하지 않는다.',
      ] },
      { h: '금기와 주의', p: [
        '금기: 과민반응, 불안정 협심증, 울혈성 심부전, QRS > 200msec 또는 QTcF > 450msec(남) 470msec(여), 중등도 이상 신장애와 간장애, 18세 미만, 임부와 수유부, PR 또는 QRS 간격을 늘리는 약물 투여, 강력한 CYP3A4 억제제 투여.',
        '신중투여: 경증 신장애와 간장애, 심기능 장애가 있거나 의심되는 경우, OCT2 및 MATE1/2K 기질 투여.',
        '이상반응: 구역, 구토, 혈변, 입마름, 상복부 통증, 시술 후 열, 고혈압, 정맥염, 두통, 어지러움, 요통, 관절통, 가려움증.',
        '저장: 밀봉용기, 실온(1~30℃).',
      ] },
    ],
  },
  {
    id: 'adr', title: '의약정보지 2026년 1호 ADR 사례 (Cefaclor)', date: '의약정보 Vol. 36',
    secs: [
      { h: '사례', p: [
        '58세 여성. 방광염으로 주사(Amikacin)를 맞고 귀가해 Cefaclor, Gasprin, Mirabek SR을 복용한 뒤 안면 가려움, 가슴 답답함, SpO2 93%로 119를 통해 응급실에 내원했다.',
        'Epinephrine IM, Peniramin, Predisol IV 처치로 회복되었고, 이후 혈청 Cefaclor 특이 IgE 양성이 확인되었다.',
      ] },
      { h: '평가', p: [
        '위중도 serious, 기전 과민반응, 인과성 확실함. IgE 매개 Type I(아나필락시스성 쇽)에 해당하며 호흡곤란이 있으면 즉각적인 조치가 필요하다.',
        'Drug Allergic Skin Test로 원인약물을 찾아 예방 조치를 취한다.',
      ] },
    ],
  },
];

export default function Rules() {
  const [sel, setSel] = useState(DOCS[0].id);
  const [q, setQ] = useState('');
  const k = q.trim().toLowerCase();
  const hit = (d: Doc) => !k || d.title.toLowerCase().includes(k) || d.secs.some(s => s.h.toLowerCase().includes(k) || s.p.some(t => t.toLowerCase().includes(k)));
  const list = DOCS.filter(hit);
  const doc = list.find(d => d.id === sel) || list[0];
  const mark = (t: string) => {
    if (!k) return t;
    const i = t.toLowerCase().indexOf(k);
    return i < 0 ? t : <>{t.slice(0, i)}<mark>{t.slice(i, i + k.length)}</mark>{t.slice(i + k.length)}</>;
  };
  return (
    <div className="rl-w">
      <aside>
        <input value={q} placeholder="검색" aria-label="규정 검색" onChange={e => setQ(e.target.value)} />
        <ul>{list.map(d => <li key={d.id}><button type="button" className={doc?.id === d.id ? 'on' : ''} onClick={() => setSel(d.id)}>{d.title}</button></li>)}
          {list.length === 0 && <li className="ns-nnone">No data to display</li>}</ul>
      </aside>
      <article>
        {doc && <>
          <h3>{doc.title}</h3><small>{doc.date}</small>
          {doc.secs.map(s => <section key={s.h}><h4>{s.h}</h4><ul>{s.p.map((t, n) => <li key={n}>{mark(t)}</li>)}</ul></section>)}
        </>}
      </article>
      <style>{`.rl-w { display: flex; gap: 14px; height: 100%; min-height: 380px; font-size: 13px; } .rl-w aside { width: 230px; flex: none; display: flex; flex-direction: column; gap: 6px; border-right: 1px solid var(--border); padding-right: 10px; overflow: auto; } .rl-w aside input { padding: 5px 8px; border: 1px solid var(--border); border-radius: 4px; } .rl-w aside ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; } .rl-w aside button { all: unset; box-sizing: border-box; width: 100%; padding: 6px 8px; border-radius: 4px; cursor: pointer; line-height: 1.35; } .rl-w aside button:hover { background: #f1f4f8; } .rl-w aside button.on { background: #eef1f6; color: var(--primary); font-weight: 700; } .rl-w article { flex: 1; overflow: auto; padding-right: 6px; } .rl-w h3 { margin: 0 0 2px; font-size: 15px; } .rl-w small { color: var(--sub-text); } .rl-w h4 { margin: 14px 0 4px; font-size: 13px; color: var(--primary); } .rl-w article ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; line-height: 1.55; } .rl-w mark { background: #fff2a8; }`}</style>
    </div>
  );
}
