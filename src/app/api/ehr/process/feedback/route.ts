import { CRITS, critOf } from '@/app/ehr/process/criteria';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import { aiConfigured, askModel, lastAiError } from '@/lib/ai';
import { takeAiQuota, refundAiQuota } from '@/lib/practicum-ai';
import { getCase } from '@/lib/ehr';
import { migrate } from '@/app/ehr/types';
import { findPhi } from '@/app/ehr/phi';
import { cleanSheet, studentMar, type Sheet } from '@/app/ehr/process/proc';
import { caseOf } from '@/app/ehr/process/cases';

const BUCKET = '#procfb';
const LIMIT = 10;

const SYS = `당신은 간호대학생의 간호과정 학습을 돕는 보조자입니다. 학생이 제출한 초안을 읽고, 근거를 다시 확인하도록 안내하는 짧은 피드백을 씁니다.

[입력]
- 환자 사례의 초기 자료와, 초안 제출 시점까지 공개된 수행 정보 및 재평가 자료
- 학생이 처음 세운 목표(계획 제출 시점의 내용)
- 학생이 제출한 초안: 사정, 진단, 계획, 수행 기록, 평가

[검토 기준]
1. 사정 자료가 환자 기록에서 선택된 것이고, 간호문제와 관련이 있는가
2. 진단이 선택한 자료로 뒷받침되는가
3. 목표가 환자 중심이고, 측정 지표, 목표 수준, 평가 시각이 있는가
4. 계획한 중재가 진단과 목표에 연결되는가, 수행 기록이 시각과 내용을 갖추고 계획과 구분되어 있는가
5. 평가에서 처음 세운 목표와 재평가 자료를 비교해 달성 여부를 판단했는가, 판단 근거와 앞으로의 계획이 이어지는가

[작성 기준]
${CRITS.map(c => `${c.id} (${['사정', '진단', '계획', '수행', '평가'][c.step]}) ${c.text}`).join('\n')}

[규칙]
- 모든 확인 항목은 위 작성 기준 중 가장 알맞은 하나를 ref에 id로 씁니다. 기준에 없는 지적은 하지 않습니다.
- 수행 기록이 '학생이 차트에 직접 기록한 투약'과 시각, 약물, 용량에서 어긋나면 그 점을 수행 항목으로 지적합니다. 투약 기록이 없는데 투약했다고 쓴 경우도 같습니다.
- 공개된 자료만 근거로 삼습니다. 사례에 없는 내용은 '제공된 사례에서 확인하기 어렵습니다'라고 씁니다.
- 학생이 다른 타당한 진단, 목표, 중재를 선택했다면 근거가 이어지는 한 존중합니다. 정답이 하나라고 가정하지 않습니다.
- 다시 확인할 부분은 가장 중요한 순서로 최대 3개만 씁니다. 각 항목에 '어디를 다시 볼지' 또는 '무엇을 확인할지'를 적습니다.
- 모범 답안, 완성된 간호기록, 최종 점수를 쓰지 않습니다. 학생이 직접 고치도록 질문이나 확인할 자료를 알려 줍니다.
- 오류를 지어내지 않습니다. 문제가 없으면 다시 확인할 부분을 비워도 됩니다.
- 말투는 정중하고 평가하는 느낌이 없게, 문장은 짧게 씁니다.
- 인사, 격려, 칭찬 수식어, 이모지, 마크다운 강조, 요약 문장을 쓰지 않습니다. 사실과 확인할 자료만 담백하게 씁니다.

[출력] 설명 없이 JSON 하나만 출력합니다. 문자열 안에 큰따옴표를 쓰지 않습니다.
{"good":"잘 연결한 부분 1개 (1~2문장)","checks":[{"step":"사정|진단|계획|수행|평가","issue":"확인된 문제 (1~2문장)","recheck":"다시 확인할 자료 또는 질문 (1문장)","ref":"작성 기준 id (예: pl3)"}]}`;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !(await hasEhrAccess(user))) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!aiConfigured()) return NextResponse.json({ error: 'off' }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  const row = await getCase(user.id, String(b?.id || ''));
  const data = row && migrate(row.data);
  const pr = data?.proc;
  const c = pr && caseOf(pr.key);
  if (!row || !pr || !c || !pr.ai || pr.post) return NextResponse.json({ error: 'bad' }, { status: 400 });
  if (pr.fb) return NextResponse.json({ fb: pr.fb });
  const draft: Sheet = cleanSheet(b?.sheet);
  const first: Sheet = cleanSheet(b?.locked || b?.sheet);
  if (findPhi({ draft, first }).length) return NextResponse.json({ error: 'phi' }, { status: 422 });
  const shown = Array.isArray(b?.shown) ? (b.shown as unknown[]).map(String) : [];
  const segs = c.segs.filter(s => shown.includes(s.id));
  const pick = (s: Sheet) => [...c.items.filter(i => s.assess.picks.includes(i.id)).map(i => i.text), ...s.assess.cites.map(x => `(${x.g}, ${x.src}) ${x.text}`)];
  const basisOf = (s: Sheet) => [...c.items.filter(i => s.dx.basis.includes(i.id)).map(i => i.text), ...s.assess.cites.filter(x => s.dx.basis.includes(x.id)).map(x => x.text)];
  const txt = [
    `[환자 사례] ${c.title}, ${c.age}세 ${c.sex === 'F' ? '여' : '남'}, ${c.dx}`,
    `[초기 자료]\n${c.items.map(i => `- (${i.g}) ${i.text}`).join('\n')}`,
    `[공개된 수행, 재평가 자료]\n${segs.length ? segs.map(s => `${s.title}\n${s.lines.map(l => `- ${l}`).join('\n')}`).join('\n') : '(없음)'}`,
    `[처음 세운 목표] ${first.plan.goal} / 지표 ${first.plan.indicator} / 목표 수준 ${first.plan.target} / 평가 시각 ${first.plan.evalAt}`,
    `[학생 초안]\n사정: 선택한 자료 ${pick(draft).join(' | ') || '(없음)'}\n  주관적 기록: ${draft.assess.subj}\n  객관적 기록: ${draft.assess.obj}`,
    `진단(NANDA-I): ${draft.dx.text}\n  관련 요인: ${draft.dx.rel}\n  근거로 고른 자료: ${basisOf(draft).join(' | ') || '(없음)'}\n  근거 설명: ${draft.dx.note}`,
    `계획: 목표 ${draft.plan.goal} / 지표 ${draft.plan.indicator} / 목표 수준 ${draft.plan.target} / 평가 시각 ${draft.plan.evalAt}\n${draft.plan.ivs.filter(i => i.text.trim()).map((i, k) => `  중재${k + 1}: ${i.text} (이유: ${i.why})`).join('\n')}`,
    `[학생이 차트에 직접 기록한 투약]\n${studentMar(data?.mar || []).map(m => `  ${(m.time || '').slice(11, 16)} ${m.name} ${m.dose || ''} ${m.route || ''}${m.slot ? ` (${m.slot})` : ''}`).join('\n') || '  (없음)'}`,
    `수행 기록:\n${draft.done.filter(x => x.text.trim()).map(x => `  ${x.time} ${x.text}`).join('\n')}`,
    `평가: ${draft.ev.judge}\n  판단 근거: ${draft.ev.basis}\n  앞으로의 계획: ${draft.ev.later}`,
  ].join('\n\n').slice(0, 9000);
  if (!(await takeAiQuota(user.id, BUCKET, LIMIT))) return NextResponse.json({ error: 'limit' }, { status: 429 });
  const parse = (t: string | null): { good?: unknown; checks?: unknown } | null => {
    if (!t) return null;
    const m = t.match(/\{[\s\S]*\}/);
    if (!m) return null;
    for (const x of [m[0], m[0].replace(/,\s*([}\]])/g, '$1').replace(/[\u0000-\u001f]+/g, ' ')]) { try { return JSON.parse(x); } catch { /* 다음 시도 */ } }
    return null;
  };
  const msgs = [{ role: 'user' as const, content: txt }];
  let out = await askModel(SYS, msgs, 900);
  let j = parse(out);
  if (out && !j) {
    out = await askModel(SYS, [...msgs, { role: 'assistant' as const, content: out.slice(0, 1500) }, { role: 'user' as const, content: '형식이 올바르지 않습니다. 설명 없이 JSON 한 개만 다시 출력하세요.' }], 900);
    j = parse(out);
  }
  if (!j) { await refundAiQuota(user.id, BUCKET); return NextResponse.json({ error: 'failed', why: out ? '응답 형식 오류' : lastAiError }, { status: 502 }); }
  const s = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const checks = (Array.isArray(j.checks) ? j.checks : []).slice(0, 3).map((k: Record<string, unknown>) => ({ step: s(k?.step, 10), issue: s(k?.issue, 500), recheck: s(k?.recheck, 500), ref: critOf(s(k?.ref, 8)) ? s(k?.ref, 8) : '' })).filter((k: { issue: string }) => k.issue);
  return NextResponse.json({ fb: { at: new Date().toISOString(), good: s(j.good, 600), checks } });
}
