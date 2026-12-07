import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import { isAdminRole } from '@/lib/auth-core';
import { aiConfigured } from '@/lib/ai';
import { notFound, redirect } from 'next/navigation';
import { listCases } from '@/lib/ehr';
import { PCASES } from './cases';
import StartBtn from './StartBtn';

export const dynamic = 'force-dynamic';
export const metadata = { title: '간호과정 연습' };

export default async function ProcessHome({ searchParams }: { searchParams: Promise<{ ai?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?redirect=/ehr/process');
  if (!(await hasEhrAccess(user))) notFound();
  const { ai: aq } = await searchParams;
  const ai = aq !== 'off' && aiConfigured();
  const mine = (await listCases(user.id, 'skill')).filter(c => (c.sampleKey || '').startsWith('pr:') && !c.submitted);
  const admin = isAdminRole(user.role);
  return (
    <main style={{ flex: 1, backgroundColor: 'var(--muted-background)', padding: '28px 0' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 16px' }}>
        <p style={{ margin: 0 }}><Link href="/ehr" style={{ color: 'var(--sub-text)', fontSize: 13 }}>&larr; EHR</Link></p>
        <h1 style={{ fontSize: 22, margin: '8px 0 6px' }}>간호과정 연습</h1>
        <p style={{ margin: '0 0 18px', color: 'var(--sub-text)', fontSize: 14, lineHeight: 1.6 }}>가상 환자 한 명을 정해 사정, 진단, 계획, 수행, 평가 순서로 간호과정을 진행해요. 진단과 계획을 제출하면 가상 시계가 흐르면서 수행 정보와 재평가 자료가 열려요. 초안을 제출한 뒤 수정본을 한 번 더 제출해요.</p>
        {PCASES.map(c => {
          const going = mine.some(m => m.sampleKey === `pr:${c.key}`);
          return (
            <div key={c.key} style={{ padding: '14px 2px', borderTop: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
                <div><b style={{ fontSize: 15 }}>{c.title}</b> <span style={{ color: 'var(--sub-text)', fontSize: 13 }}>{c.sub}</span></div>
                <StartBtn k={c.key} ai={ai} going={going} />
              </div>
              <p style={{ margin: '6px 0 0', color: 'var(--sub-text)', fontSize: 13, lineHeight: 1.6 }}>{c.brief}</p>
              {!c.post && <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--sub-text)' }}>AI 피드백 {ai ? '사용' : '사용 안 함'}{admin && <> | <Link href={`/ehr/process/worksheet/${c.key}`} style={{ color: 'var(--primary)' }}>종이 워크시트</Link> | <a href="/api/ehr/process/export" style={{ color: 'var(--primary)' }}>기록 내려받기</a> | <Link href={ai ? '/ehr/process?ai=off' : '/ehr/process'} style={{ color: 'var(--primary)' }}>{ai ? 'AI 끈 목록' : 'AI 켠 목록'}</Link></>}</p>}
            </div>
          );
        })}
      </div>
    </main>
  );
}
