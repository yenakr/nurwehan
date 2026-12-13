'use client';
import { useState } from 'react';

type Sec = { h: string; p: string[] };
type Doc = { id: string; title: string; date: string; secs: Sec[] };

const DOCS: Doc[] = [
  {
    id: 'narc', title: '마약류 의약품 관리', date: '일반 원칙',
    secs: [
      { h: '보관과 점검', p: [
        '마약과 향정신성 의약품은 잠금장치가 있는 곳에 보관하고, 근무 시작 전 목록과 수량을 확인한다.',
        '보관 장소와 냉장고 같은 저장시설은 매 근무 이상 유무를 점검하고 점검 기록에 서명한다.',
        '관리자는 정해진 주기로 저장시설을 다시 점검한다.',
      ] },
      { h: '인수인계', p: [
        '근무가 바뀔 때 투약, 반납, 사용 내역과 남은 수량을 대장과 비교하고 인수자가 서명한다.',
        '남은 수량이 없어도 인계 확인은 한다.',
        '패치 같은 외용제도 수량 확인에 포함한다.',
      ] },
      { h: '수령과 이동', p: [
        '약이 병동에 올라오면 처방과 수량을 확인한 뒤 수령 확인을 기록한다.',
        '이동할 때는 잠금이 되는 운반통을 쓴다.',
      ] },
      { h: '투약과 잔량', p: [
        '투약한 시각, 용량, 남은 양을 그때 바로 기록한다.',
        '남은 약은 약을 돌려주기 전까지 잠금장치가 있는 곳에 둔다.',
        '잔량 확인 서명이 된 반납 기록은 정해진 기간 보관한 뒤 폐기한다.',
      ] },
      { h: '반납과 폐기', p: [
        '처방이 취소되어 쓰지 않은 약은 전량 반납한다. 개봉했지만 쓰지 않은 약은 사유와 함께 기록하고 두 사람이 확인해서 반납 또는 폐기한다.',
        '퇴원이나 사망, 전동 환자의 약은 바로 정리한다.',
        '반납 기한을 지키고, 반납 기록은 처리 결과를 확인한 뒤 폐기한다.',
      ] },
    ],
  },
  {
    id: 'mat', title: '처치 및 재료 반납', date: '일반 원칙',
    secs: [
      { h: '당일과 이전 날짜', p: [
        '당일에 입력한 처치나 재료는 삭제해서 정리한다.',
        '이전 날짜에 입력한 재료는 삭제할 수 없으니 반납 처리로 정리하고 반납 수량을 입력한다.',
        '반납한 재료는 반납 기록과 함께 담당 부서로 보낸다.',
      ] },
      { h: '의사 처방 취소와의 관계', p: [
        '당일 재료 처방을 의사가 취소하면 입력 화면에서 사라지므로 간호사가 따로 정리할 것은 없다.',
        '이전 날짜 재료 처방은 의사가 취소할 수 없는 경우가 있다. 이때는 간호 반납으로 처리한다.',
        '처치료는 이전 날짜 취소가 가능하며 다음 날 비용에 반영된다.',
      ] },
    ],
  },
  {
    id: 'init', title: '간호초기평가 작성', date: '일반 원칙',
    secs: [
      { h: '작성과 수정', p: [
        '입원 직후 정해진 시간 안에 작성한다. 인증평가 항목이므로 처음 입력할 때 정확히 쓴다.',
        '내용을 수정하면 수정한 시각과 서명자가 이력에 남는다.',
        '서명 후 일정 시간이 지난 기록은 고치지 않고 추가 기록으로 보완한다.',
        '수정한 내용은 사본 발급에도 그대로 나간다.',
      ] },
    ],
  },
  {
    id: 'skin', title: '수술 전 확인 및 피부반응검사', date: '일반 원칙',
    secs: [
      { h: '수술 전 확인', p: [
        '동의서, 금식, 알레르기, 장신구와 틀니 제거, 수술 부위 표시 같은 항목을 하나씩 확인하고 기록한다.',
      ] },
      { h: '피부반응검사', p: [
        '검사를 하지 않는 항생제는 시행하지 않음으로 기록한다.',
        '검사를 시행했다면 시행 시각, 판독 시각, 결과를 함께 적는다.',
        '결과를 잘못 입력했으면 지우고 다시 입력한다.',
      ] },
    ],
  },
  {
    id: 'opd', title: '퇴원 환자 외래 예약', date: '일반 원칙',
    secs: [
      { h: '확인', p: [
        '퇴원 처방에 외래 예약이나 외래 검사가 있으면 간호사가 환자와 날짜를 맞춰 예약했는지 확인한다.',
        '의사가 구두로 예약했다고 전해도 예약 화면에서 직접 확인한다.',
        '자동으로 생긴 검사 예약은 환자 진료와는 별개이니 환자에게 구분해서 설명한다.',
      ] },
    ],
  },
  {
    id: 'pain', title: '통증 평가 및 진통제', date: '일반 원칙',
    secs: [
      { h: '평가 도구', p: [
        'NRS는 0~10점 자기보고로, 의사소통이 되는 성인에게 쓴다.',
        '얼굴 그림 척도는 어린이와 노인, 표현이 어려운 환자에게 쓴다.',
        'FLACC는 의사소통이 어려운 소아에게, PAINAD는 중증 치매 환자에게 쓴다.',
        '활력징후 변화는 불안이나 스트레스에서도 나타나므로 보조로만 쓴다.',
      ] },
      { h: 'PQRST', p: [
        'P 유발, 완화 요인. Q 성질. R 위치와 방사. S 강도. T 시간과 지속.',
        '움직일 때와 쉴 때를 나누어 점수를 기록한다.',
      ] },
      { h: '진통제 사용', p: [
        '1단계 비마약성(아세트아미노펜, NSAIDs), 2단계 약한 마약성, 3단계 강한 마약성 순으로 올라가며 필요하면 보조 약물을 함께 쓴다.',
        '가능하면 경구로, 정해진 시간에, 단계에 맞게, 환자에 맞는 용량으로, 부작용을 계속 확인하며 쓴다.',
        '투약 후에는 정해진 시간 뒤 같은 조건(안정 시, 움직일 때)에서 다시 평가한다.',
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
          <h3>{doc.title}</h3>
          {doc.secs.map(s => <section key={s.h}><h4>{s.h}</h4><ul>{s.p.map((t, n) => <li key={n}>{mark(t)}</li>)}</ul></section>)}
        </>}
      </article>
      <style>{`.rl-w { display: flex; gap: 14px; height: 100%; min-height: 380px; font-size: 13px; } .rl-w aside { width: 230px; flex: none; display: flex; flex-direction: column; gap: 6px; border-right: 1px solid var(--border); padding-right: 10px; overflow: auto; } .rl-w aside input { padding: 5px 8px; border: 1px solid var(--border); border-radius: 4px; } .rl-w aside ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; } .rl-w aside button { all: unset; box-sizing: border-box; width: 100%; padding: 6px 8px; border-radius: 4px; cursor: pointer; line-height: 1.35; } .rl-w aside button:hover { background: #f1f4f8; } .rl-w aside button.on { background: #eef1f6; color: var(--primary); font-weight: 700; } .rl-w article { flex: 1; overflow: auto; padding-right: 6px; } .rl-w h3 { margin: 0 0 2px; font-size: 15px; } .rl-w small { color: var(--sub-text); } .rl-w h4 { margin: 14px 0 4px; font-size: 13px; color: var(--primary); } .rl-w article ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; line-height: 1.55; } .rl-w mark { background: #fff2a8; }`}</style>
    </div>
  );
}
