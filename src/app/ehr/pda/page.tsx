import { getCurrentUser } from '@/lib/auth';
import { listCases } from '@/lib/ehr';
import { notFound, redirect } from 'next/navigation';
import { hasEhrAccess } from '@/lib/ehr-access';
import PdaApp from './PdaApp';
import PdaPick from './PdaPick';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'PDA' };

export default async function PdaPage({ searchParams }: { searchParams: Promise<{ mode?: string; only?: string }> }) {
  const sp = await searchParams;
  const skill = sp.mode === 'skill';
  const user = await getCurrentUser();
  if (!user) redirect('/login?redirect=/ehr/pda');
  if (!(await hasEhrAccess(user))) notFound();
  // 어느 쪽으로 들어갈지 정하지 않았으면 먼저 묻는다 (진행 중인 핵심술기가 없으면 바로 일반 연습)
  if (!sp.mode) {
    const sk = (await listCases(user.id, 'skill')).filter(c => !c.discharged && !c.submitted);
    if (sk.length === 0) redirect('/ehr/pda?mode=free');
    const fmt = (d: Date) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
    return <PdaPick items={sk.map(c => ({ id: c.id, title: c.title.replace(/^\[(술기|시험)\]\s*/, '').replace(/\s*·\s*[^·]*$/, '') || c.title, who: [c.ward, c.bed, c.name].filter(Boolean).join(' '), when: `${fmt(new Date(c.updatedAt))} 수정`, exam: /^\[시험\]/.test(c.title) }))} />;
  }
  const cases = (await listCases(user.id, skill ? 'skill' : 'free')).filter(c => !c.discharged && (!sp.only || c.id === sp.only));
  const roster = cases.map(c => ({ id: c.id, ward: c.ward || '', bed: c.bed || '', name: c.name || '', ptNo: c.ptNo || '' })).sort((a, b) => `${a.ward}${a.bed}`.localeCompare(`${b.ward}${b.bed}`));
  return <PdaApp roster={roster} userName={user.name} studentId={user.studentId || ''} skill={skill} />;
}
