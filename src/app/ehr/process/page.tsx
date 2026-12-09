import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import { isAdminRole } from '@/lib/auth-core';
import { aiConfigured } from '@/lib/ai';
import { notFound, redirect } from 'next/navigation';
import { listCases } from '@/lib/ehr';
import { PCASES } from './cases';
import StartBtn from './StartBtn';
import { GUIDE, QUESTS } from './guide';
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
  const nDone = QUESTS.filter(q => done[q.k]).length;
  const stateOf = (key: string) => { const r = prs.find(x => x.sk === `pr:${key}`); if (!r) return ''; const x = st(r); return x.end ? '완료' : `${GUIDE[Math.min(x.step, 4)].name} 단계 진행 중`; };
  return (
    <main style={{ flex: 1, backgroundColor: 'var(--muted-background)', padding: '28px 0' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 16px' }}>
        <p style={{ margin: 0 }}><Link href="/ehr" style={{ color: 'var(--sub-text)', fontSize: 13 }}>&larr; EHR</Link></p>
        <h1 style={{ fontSize: 22, margin: '8px 0 6px' }}>간호과정</h1>
        <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--sub-text)' }}>사정, 진단, 계획, 수행, 평가 순서로 사례 한 건을 끝까지 써 봐요.</p>
        <section style={{ background: 'var(--background)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px', marginBottom: 16 }}>
          <b style={{ fontSize: 15 }}>내 진행</b>
          <div style={{ display: 'flex', gap: 4, margin: '10px 0 8px' }} aria-label={`과제 ${nDone}/${QUESTS.length}`}>
            {QUESTS.map(q => <i key={q.k} style={{ flex: 1, height: 6, borderRadius: 3, background: done[q.k] ? 'var(--primary)' : 'var(--border)' }} />)}
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '4px 12px', fontSize: 13 }}>
            {QUESTS.map(q => <li key={q.k} style={{ color: done[q.k] ? 'var(--primary)' : 'var(--sub-text)', fontWeight: done[q.k] ? 700 : 400 }}>{done[q.k] ? '✓' : '○'} {q.t}</li>)}
          </ul>
        </section>
        <section style={{ marginBottom: 18 }}>
          <b style={{ fontSize: 15 }}>단계별 가이드</b>
          <div style={{ marginTop: 8, background: 'var(--background)', border: '1px solid var(--border)', borderRadius: 8 }}>
            {GUIDE.map((g, n) => (
              <details key={g.name} style={{ borderTop: n ? '1px solid var(--border)' : 'none', padding: '10px 16px' }} open={n === 0}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 14 }}>{n + 1}. {g.name} <span style={{ fontWeight: 400, color: 'var(--sub-text)', fontSize: 13 }}>{g.q}</span></summary>
                <div style={{ fontSize: 13, lineHeight: 1.65, marginTop: 8 }}>
                  <b style={{ color: 'var(--primary)' }}>쓰는 법</b>
                  <ul style={{ margin: '2px 0 8px', paddingLeft: 18 }}>{g.how.map((t, k) => <li key={k}>{t}</li>)}</ul>
                  <b style={{ color: 'var(--primary)' }}>자주 하는 실수</b>
                  <ul style={{ margin: '2px 0 0', paddingLeft: 18 }}>{g.slip.map((t, k) => <li key={k}>{t}</li>)}</ul>
                </div>
              </details>
            ))}
          </div>
        </section>
        <b style={{ fontSize: 15 }}>사례</b>
                {PCASES.map(c => {
          const going = mine.some(m => m.sampleKey === `pr:${c.key}`);
          return (
            <div key={c.key} style={{ padding: '14px 2px', borderTop: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
                <div><b style={{ fontSize: 15 }}>{c.title}</b> <span style={{ color: 'var(--sub-text)', fontSize: 13 }}>{c.sub}</span>{stateOf(c.key) && <span style={{ color: 'var(--primary)', fontSize: 12, marginLeft: 8 }}>{stateOf(c.key)}</span>}</div>
                <StartBtn k={c.key} ai={ai} going={going} />
              </div>
              
              {!c.post && <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--sub-text)' }}>{ai ? 'AI 피드백 사용' : 'AI 피드백 없음'}{admin && <> | <Link href={`/ehr/process/worksheet/${c.key}`} style={{ color: 'var(--primary)' }}>종이 워크시트</Link> | <a href="/api/ehr/process/export" style={{ color: 'var(--primary)' }}>기록 내려받기</a> | <Link href={ai ? '/ehr/process?ai=off' : '/ehr/process'} style={{ color: 'var(--primary)' }}>{ai ? 'AI 끈 목록' : 'AI 켠 목록'}</Link></>}</p>}
            </div>
          );
        })}
      </div>
    </main>
  );
}
