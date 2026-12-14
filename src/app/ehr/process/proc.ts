// 간호과정 연습: 학생 입력과 진행 상태 (차트 data.proc에 저장된다)
export type Iv = { text: string; why: string };
export type Done = { time: string; text: string };
export type Sheet = {
  assess: { picks: string[]; cites: Cite[]; subj: string; obj: string; caseText: string };
  dx: { text: string; rel: string; basis: string[]; note: string }; // text: NANDA-I 진단명, rel: 관련 요인
  plan: { goal: string; indicator: string; target: string; evalAt: string; ivs: Iv[] };
  done: Done[];
  ev: { judge: '' | '달성' | '부분 달성' | '미달성'; basis: string; later: string };
};
export type Fb = { at: string; good: string; checks: { step: string; issue: string; recheck: string; ref?: string }[] };
export type Proc = {
  key: string;
  ai: boolean; // AI 피드백 사용 여부 (같은 사례, 같은 절차에서 이것만 다르다)
  post: boolean; // 사후 평가: AI와 예시를 끄고 새 사례를 공통 양식으로 쓴다
  phase: 'work' | 'fb' | 'rev' | 'end';
  step: number; // 0 사정 ~ 4 평가
  work: Sheet;
  locked?: { at: string; sheet: Sheet }; // 계획 제출 시점의 처음 목표 (고치지 않는다)
  shown: string[]; // 공개된 수행, 재평가 자료
  draft?: { at: string; sheet: Sheet; shown: string[] };
  fb?: Fb;
  rev?: { sheet: Sheet; at?: string };
  saved?: string; // 마지막 임시 저장 시각
};

export const emptySheet = (): Sheet => ({
  assess: { picks: [], cites: [], subj: '', obj: '', caseText: '' },
  dx: { text: '', rel: '', basis: [], note: '' },
  plan: { goal: '', indicator: '', target: '', evalAt: '', ivs: [{ text: '', why: '' }] },
  done: [{ time: '', text: '' }],
  ev: { judge: '', basis: '', later: '' },
});
export const newProc = (key: string, ai: boolean, post: boolean): Proc => ({ key, ai: ai && !post, post, phase: 'work', step: 0, work: emptySheet(), shown: [] });

export type Cite = { id: string; src: string; text: string; g: '주관적' | '객관적' }; // 차트에서 가져온 자료
export const STEPS = ['사정', '진단', '계획', '수행', '평가'] as const;

// 저장된 값이 깨졌어도 화면이 죽지 않게 모양을 맞춘다
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
export function cleanSheet(raw: unknown): Sheet {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, Record<string, unknown> & unknown[]>;
  const s = (v: unknown, n = 4000) => (typeof v === 'string' ? v.slice(0, n) : '');
  const a = r.assess || {}, d = r.dx || {}, p = r.plan || {}, v = r.ev || {};
  const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  return {
    assess: { cites: arr((a as Record<string, unknown>).cites).slice(0, 40).map(x => { const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>; return { id: s(o.id, 12), src: s(o.src, 40), text: s(o.text, 400), g: (o.g === '주관적' ? '주관적' : '객관적') as Cite['g'] }; }).filter(x => x.id && x.text), picks: arr(a.picks).map(x => s(x, 20)).filter(Boolean).slice(0, 40), subj: s(a.subj), obj: s(a.obj), caseText: s(a.caseText, 8000) },
    dx: { text: s(d.text, 300), rel: s((d as Record<string, unknown>).rel, 300), basis: arr(d.basis).map(x => s(x, 20)).filter(Boolean).slice(0, 40), note: s(d.note) },
    plan: {
      goal: s(p.goal), indicator: s(p.indicator, 200), target: s(p.target, 200), evalAt: s(p.evalAt, 5),
      ivs: arr(p.ivs).slice(0, 12).map(x => { const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>; return { text: s(o.text, 1000), why: s(o.why, 1000) }; }),
    },
    done: arr(r.done).slice(0, 20).map(x => { const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>; return { time: s(o.time, 5), text: s(o.text, 1000) }; }),
    ev: { judge: (['달성', '부분 달성', '미달성'].includes(String(v.judge)) ? String(v.judge) : '') as Sheet['ev']['judge'], basis: s(v.basis), later: s(v.later) },
  } as Sheet;
}
export function cleanProc(raw: unknown): Proc | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  if (typeof r.key !== 'string') return undefined;
  const ph = ['work', 'fb', 'rev', 'end'].includes(String(r.phase)) ? (r.phase as Proc['phase']) : 'work';
  const strs = (x: unknown) => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string').slice(0, 40) : []);
  const out: Proc = {
    key: r.key.slice(0, 20), ai: r.ai === true, post: r.post === true, phase: ph, step: Math.min(4, Math.max(0, Number(r.step) || 0)),
    work: cleanSheet(r.work), shown: strs(r.shown),
  };
  const lk = r.locked as { at?: string; sheet?: unknown } | undefined;
  if (lk && lk.sheet) out.locked = { at: String(lk.at || ''), sheet: cleanSheet(lk.sheet) };
  const dr = r.draft as { at?: string; sheet?: unknown; shown?: unknown } | undefined;
  if (dr && dr.sheet) out.draft = { at: String(dr.at || ''), sheet: cleanSheet(dr.sheet), shown: strs(dr.shown) };
  const fb = r.fb as Fb | undefined;
  if (fb && typeof fb === 'object') out.fb = { at: String(fb.at || ''), good: String(fb.good || '').slice(0, 1500), checks: (Array.isArray(fb.checks) ? fb.checks : []).slice(0, 3).map(c => ({ step: String(c?.step || '').slice(0, 20), issue: String(c?.issue || '').slice(0, 800), recheck: String(c?.recheck || '').slice(0, 800), ...(c?.ref ? { ref: String(c.ref).slice(0, 8) } : {}) })) };
  const rv = r.rev as { sheet?: unknown; at?: string } | undefined;
  if (rv && rv.sheet) out.rev = { sheet: cleanSheet(rv.sheet), ...(rv.at ? { at: String(rv.at) } : {}) };
  if (typeof r.saved === 'string') out.saved = r.saved;
  return out;
}
export const copySheet = (s: Sheet): Sheet => clone(s);

// 학생이 차트나 PDA에서 직접 기록한 투약 (시나리오가 열어 주는 기록은 제외)
export const studentMar = (mar: Array<Record<string, string>>) => mar.filter(m => m.sc !== '1' && m.by !== '박간호' && m.st !== '미수행' && (m.name || '').trim());
