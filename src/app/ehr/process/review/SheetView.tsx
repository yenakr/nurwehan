import type { Sheet } from '../proc';
import type { PCase } from '../cases';

const L = ({ k, v }: { k: string; v?: string }) => (v && v.trim() ? <p className="rv-l"><em>{k}</em>{v}</p> : null);

// 평가자용: 학생이 쓴 한 벌의 기록을 읽기 좋게 펼친다
export default function SheetView({ s, c }: { s: Sheet; c?: PCase }) {
  const picks = c ? c.items.filter(i => s.assess.picks.includes(i.id)).map(i => i.text) : [];
  const cites = s.assess.cites.map(x => `${x.src}: ${x.text}`);
  const basis = [...(c ? c.items.filter(i => s.dx.basis.includes(i.id)).map(i => i.text) : []), ...s.assess.cites.filter(x => s.dx.basis.includes(x.id)).map(x => x.text)];
  const ivs = s.plan.ivs.filter(i => i.text.trim());
  const done = s.done.filter(x => x.text.trim());
  return (
    <div className="rv-sh">
      <h4>사정</h4>
      {[...picks, ...cites].map((t, i) => <p key={i} className="rv-c">{t}</p>)}
      <L k="사례 자료" v={s.assess.caseText} />
      <L k="주관적 자료" v={s.assess.subj} />
      <L k="객관적 자료" v={s.assess.obj} />
      <h4>진단</h4>
      <L k="간호진단" v={s.dx.text} />
      <L k="관련 요인" v={s.dx.rel} />
      {basis.map((t, i) => <p key={i} className="rv-c">{t}</p>)}
      <L k="근거 설명" v={s.dx.note} />
      <h4>계획</h4>
      <L k="목표" v={s.plan.goal} />
      <L k="측정 지표" v={s.plan.indicator} />
      <L k="목표 수준" v={s.plan.target} />
      <L k="평가 시각" v={s.plan.evalAt} />
      {ivs.map((i, k) => <p key={k} className="rv-l"><em>중재 {k + 1}</em>{i.text}{i.why ? <span className="rv-m"> 이유: {i.why}</span> : null}</p>)}
      <h4>수행</h4>
      {done.map((x, k) => <p key={k} className="rv-l"><em>{x.time || '-'}</em>{x.text}</p>)}
      <h4>평가</h4>
      <L k="달성 여부" v={s.ev.judge} />
      <L k="판단 근거" v={s.ev.basis} />
      <L k="앞으로의 계획" v={s.ev.later} />
    </div>
  );
}
