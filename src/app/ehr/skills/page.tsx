import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import { notFound, redirect } from 'next/navigation';
import { isExamUser } from '@/lib/ehr-skill';
import { studentSkillScns } from '@/lib/ehr-class';
import { SKILLS } from './scn';
import { listCases } from '@/lib/ehr';
import SkillCard from './SkillCard';

export const dynamic = 'force-dynamic';
export const metadata = { title: '핵심술기별 EHR' };

export default async function SkillsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?redirect=/ehr/skills');
  if (!(await hasEhrAccess(user))) notFound();
  if (isExamUser(user)) redirect('/ehr/exam');
  const custom = (await studentSkillScns(user.id)).filter(c => !c.data.exam);
  const mine = await listCases(user.id, 'skill');
  const going = new Set(mine.filter(c => !c.discharged && !c.submitted).map(c => c.sampleKey || ''));
  return (
    <main style={{ flex: 1, backgroundColor: 'var(--muted-background)', padding: '28px 0' }}>
      <style>{`
        .sk-g { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 10px; }
        .sk-c { display: flex; align-items: center; gap: 12px; padding: 18px 20px; border-radius: 16px; background: #fff; border: 1px solid #e5e8eb; cursor: pointer; min-width: 0; box-sizing: border-box; color: inherit; text-decoration: none; transition: border-color .12s; }
        .sk-c:hover { border-color: var(--primary); }
        .sk-c:hover .sk-t b { color: var(--primary); }
        .sk-n { flex: none; width: 22px; color: #8b95a1; font-size: 13px; font-variant-numeric: tabular-nums; }
        .sk-t { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
        .sk-t b { font-size: 15px; font-weight: 700; line-height: 1.4; overflow-wrap: anywhere; }
        .sk-ing { flex: none; font-size: 12px; font-weight: 700; color: var(--primary); }
        .sk-re { flex: none; border: 0; background: none; font: inherit; font-size: 12px; padding: 0; color: #8b95a1; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
        .sk-go { flex: none; color: #8b95a1; }
      `}</style>
      <div className="container" style={{ maxWidth: 860 }}>
        <p style={{ margin: '0 0 6px' }}><Link href="/ehr">← EHR 선택</Link></p>
        <h1 style={{ margin: '0 0 2px', fontSize: 26, fontWeight: 800 }}>핵심술기별 EHR</h1>
        <div className="sk-g" style={{ marginTop: 20 }}>
          {SKILLS.map((s, n) => (
            <SkillCard key={s.key} startKey={s.key} no={n + 1} title={s.title} going={going.has(`sk:${s.key}:def`) || going.has(`sk:${s.key}`)} />
          ))}
          {custom.map(c => (
            <SkillCard key={c.id} startKey={c.id} title={c.data.title} going={[...going].some(k => k.endsWith(`:${c.id}`))} exam={!!c.data.exam} />
          ))}
        </div>
      </div>
    </main>
  );
}
