import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import { isAdminRole } from '@/lib/auth-core';
import { aiConfigured } from '@/lib/ai';
import { notFound, redirect } from 'next/navigation';
import { listCases } from '@/lib/ehr';
import { PCASES } from './cases';
import StartBtn from './StartBtn';
import { GUIDE } from './guide';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const metadata = { title: '간호과정' };

export default async function ProcessHome({ searchParams }: { searchParams: Promise<{ ai?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?redirect=/ehr/process');
  if (!(await hasEhrAccess(user))) notFound();
  const { ai: aq } = await searchParams;
  const ai = aq !== 'off' && aiConfigured();
  const mine = (await listCases(user.id, 'skill')).filter(c => (c.sampleKey || '').startsWith('pr:') && !c.submitted);
  const admin = isAdminRole(user.role);
  type Pr = { sk: string | null; phase: string | null; step: string | null; fb: string | null };
  let prs: Pr[] = [];
  try {
    prs = await prisma.$queryRaw<Pr[]>`SELECT "data"->'info'->>'sampleKey' AS sk, "data"->'proc'->>'phase' AS phase, "data"->'proc'->>'step' AS step, "data"->'proc'->'fb'->>'at' AS fb FROM "EhrCase" WHERE "userId" = ${user.id} AND "data"->'proc' IS NOT NULL`;
  } catch { prs = []; }
  const st = (r: Pr) => ({ step: Number(r.step || 0), end: r.phase === 'end', fb: !!r.fb || r.phase === 'rev' || r.phase === 'end' });
  const done: Record<string, boolean> = {
    start: prs.length > 0,
    dx: prs.some(r => st(r).step >= 2 || st(r).fb),
    fb: prs.some(r => st(r).fb && r.sk !== 'pr:post'),
    end: prs.some(r => st(r).end && r.sk !== 'pr:post'),
    post: prs.some(r => st(r).end && r.sk === 'pr:post'),
  };
  const stateOf = (key: string) => { const r = prs.find(x => x.sk === `pr:${key}`); if (!r) return ''; const x = st(r); return x.end ? '완료' : `${GUIDE[Math.min(x.step, 4)].name} 단계 진행 중`; };
  const cur = PCASES.filter(c => !c.post).map(c => ({ c, r: prs.find(x => x.sk === `pr:${c.key}`) })).find(x => x.r && !st(x.r).end);
  const curStep = cur?.r ? Math.min(st(cur.r).step, 4) : -1;
  return (
    <main className="ph" style={{ flex: 1 }}>
      <style>{`
        .ph { background: #f2f4f6; padding: 20px 0 60px; }
        .ph-w { max-width: 600px; margin: 0 auto; padding: 0 20px; }
        .ph-back { color: #6b7684; font-size: 14px; }
        .ph h1 { font-size: 30px; line-height: 1.3; margin: 18px 0 6px; font-weight: 800; letter-spacing: -0.02em; color: #191f28; }
        .ph-sub { margin: 0 0 24px; color: #6b7684; font-size: 16px; line-height: 1.5; }
        .ph-card { background: #fff; border-radius: 22px; padding: 24px; margin-bottom: 14px; }
        .ph-hero b { display: block; font-size: 20px; font-weight: 800; color: #191f28; letter-spacing: -0.01em; }
        .ph-hero p { margin: 6px 0 18px; color: #6b7684; font-size: 15px; }
        .ph-steps { display: flex; gap: 6px; margin: 16px 0 6px; }
        .ph-steps i { flex: 1; height: 6px; border-radius: 3px; background: #e5e8eb; }
        .ph-steps i.on { background: var(--primary); }
        .ph-lbls { display: flex; justify-content: space-between; font-size: 12px; color: #8b95a1; }
        .ph-lbls span.on { color: var(--primary); font-weight: 700; }
        .ph-h { font-size: 20px; font-weight: 800; color: #191f28; margin: 30px 0 12px; letter-spacing: -0.01em; }
        .ph-rail { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; margin: 0 -20px; padding: 0 20px 6px; scrollbar-width: none; }
        .ph-rail::-webkit-scrollbar { display: none; }
        @media (min-width: 700px) { .ph-rail { margin: 0; padding: 0 0 6px; } .ph-g { flex-basis: 78%; } }
        .ph-g { flex: 0 0 82%; max-width: 360px; scroll-snap-align: start; background: #fff; border-radius: 22px; padding: 22px; box-sizing: border-box; }
        .ph-g em { font-style: normal; font-size: 13px; font-weight: 700; color: var(--primary); }
        .ph-g strong { display: block; font-size: 22px; font-weight: 800; margin: 6px 0 4px; color: #191f28; }
        .ph-g p { margin: 0 0 14px; color: #6b7684; font-size: 15px; line-height: 1.5; }
        .ph-g ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
        .ph-g li { font-size: 14.5px; line-height: 1.55; color: #333d4b; padding-left: 14px; position: relative; }
        .ph-g li::before { content: ''; position: absolute; left: 0; top: 9px; width: 5px; height: 5px; border-radius: 50%; background: #b0b8c1; }
        .ph-g .ph-no { margin-top: 16px; padding-top: 14px; border-top: 1px solid #f2f4f6; }
        .ph-g .ph-no span { display: block; font-size: 12px; font-weight: 700; color: #8b95a1; margin-bottom: 8px; }
        .ph-case { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 0; }
        .ph-case + .ph-case { border-top: 1px solid #f2f4f6; }
        @media (max-width: 560px) { .ph-case { flex-direction: column; align-items: stretch; gap: 14px; } .ph-case .ph-btns { display: flex !important; } .ph-case .ph-btns button { flex: 1; padding: 13px 0 !important; } .ph-h { margin-top: 24px; } .ph-g { flex-basis: 86%; padding: 20px; } }
        .ph-case b { display: block; font-size: 17px; font-weight: 700; color: #191f28; }
        .ph-case span { font-size: 14px; color: #6b7684; }
        .ph-case .ph-st { color: var(--primary); font-weight: 700; margin-left: 6px; }
        .ph-nd { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; padding: 18px 22px; border-radius: 20px; background: #fff; text-decoration: none; color: inherit; }
        .ph-nd b { display: block; font-size: 16px; font-weight: 700; color: #191f28; } .ph-nd i { display: block; margin-top: 2px; font-style: normal; font-size: 13.5px; color: #8b95a1; } .ph-nd em { font-style: normal; font-size: 22px; color: #b0b8c1; }
        .ph-tools { display: flex; flex-wrap: wrap; gap: 8px; } .ph-tools a { padding: 10px 16px; border-radius: 999px; background: #fff; color: #4e5968; font-size: 14px; font-weight: 600; text-decoration: none; }
        .ph-adm { margin: 12px 4px 0; font-size: 13px; color: #8b95a1; display: flex; gap: 14px; flex-wrap: wrap; }
        .ph-adm a { color: #6b7684; text-decoration: underline; }
      `}</style>
      <div className="ph-w">
        <Link href="/ehr" className="ph-back">&larr; EHR</Link>
        <h1>간호과정</h1>
        <p className="ph-sub">사정부터 평가까지, 사례 한 건을 끝까지 써 봐요.</p>

        <section className="ph-card ph-hero">
          {cur ? <>
            <b>{cur.c.title}</b>
            <p>{GUIDE[curStep].name} 단계까지 했어요. 이어서 해볼까요?</p>
            <StartBtn k={cur.c.key} ai={ai} going />
          </> : <>
            <b>{done.end ? '다음 사례도 도전해요' : '첫 사례를 시작해요'}</b>
            <p>{PCASES[0].title}, {PCASES[0].sub}</p>
            <StartBtn k={PCASES[0].key} ai={ai} going={false} />
          </>}
          <div className="ph-steps" aria-hidden="true">{GUIDE.map((g, n) => <i key={g.name} className={cur ? (n <= curStep ? 'on' : '') : done.end ? 'on' : ''} />)}</div>
          <div className="ph-lbls">{GUIDE.map((g, n) => <span key={g.name} className={cur && n === curStep ? 'on' : ''}>{g.name}</span>)}</div>
        </section>

        <h2 className="ph-h">단계별로 알아봐요</h2>
        <div className="ph-rail">
          {GUIDE.map((g, n) => (
            <article key={g.name} className="ph-g">
              <em>STEP {n + 1}</em>
              <strong>{g.name}</strong>
              <p>{g.q}</p>
              <ul>{g.how.map((t, k) => <li key={k}>{t}</li>)}</ul>
              <div className="ph-no"><span>이런 실수를 조심해요</span><ul>{g.slip.map((t, k) => <li key={k}>{t}</li>)}</ul></div>
            </article>
          ))}
        </div>

        <h2 className="ph-h">사례</h2>
        <section className="ph-card" style={{ paddingTop: 6, paddingBottom: 6 }}>
          {PCASES.map(c => {
            const going = mine.some(m => m.sampleKey === `pr:${c.key}`);
            return (
              <div key={c.key} className="ph-case">
                <div><b>{c.title}</b><span>{c.sub}{stateOf(c.key) && <span className="ph-st">{stateOf(c.key)}</span>}</span></div>
                <StartBtn k={c.key} ai={ai} going={going} />
              </div>
            );
          })}
        </section>
        <Link href="/ehr/process/nanda" className="ph-nd"><span><b>NANDA 간호진단</b><i>영역별 진단명과 코드</i></span><em>&rsaquo;</em></Link>
        {admin && (
          <>
            <h2 className="ph-h">평가자용</h2>
            <div className="ph-tools">
              <Link href={`/ehr/process/worksheet/${PCASES[0].key}`}>워크시트 출력</Link>
              <a href="/api/ehr/process/export">기록 내려받기</a>
              <Link href={ai ? '/ehr/process?ai=off' : '/ehr/process'}>{ai ? 'AI 피드백 켜짐' : 'AI 피드백 꺼짐'}</Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
