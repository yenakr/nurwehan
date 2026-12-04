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
  const GROUPS: [string, string[]][] = [
    ['기본 사정', ['vital']],
    ['투약', ['oral', 'im', 'sc', 'id', 'ivf', 'bt']],
    ['영양, 배설', ['ng', 'cath', 'foley', 'enema']],
    ['수술, 입원', ['preop', 'postop', 'admit', 'iso']],
    ['호흡, 응급', ['spo2', 'o2', 'suction', 'trach', 'cpr']],
  ];
  const known = new Set(GROUPS.flatMap(g => g[1]));
  const groups = [...GROUPS, ...(SKILLS.some(x => !known.has(x.key)) ? [['기타', SKILLS.filter(x => !known.has(x.key)).map(x => x.key)] as [string, string[]]] : [])];
  return (
    <main style={{ flex: 1, backgroundColor: 'var(--muted-background)', padding: '28px 0' }}>
      <style>{`
        .sk-h { margin: 26px 0 6px; padding-bottom: 6px; border-bottom: 2px solid var(--text, #222); font-size: 14px; font-weight: 800; color: var(--text, #222); }
        .sk-h small { margin-left: 6px; color: var(--sub-text); font-weight: 500; }
        .sk-g { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); column-gap: 28px; }
        .sk-c { display: flex; align-items: baseline; gap: 10px; padding: 10px 2px; border-bottom: 1px solid var(--border); cursor: pointer; min-width: 0; box-sizing: border-box; color: inherit; text-decoration: none; }
        .sk-c:hover .sk-t b { color: var(--primary); text-decoration: underline; text-underline-offset: 3px; }
        .sk-n { flex: none; width: 22px; color: var(--sub-text); font-size: 13px; font-variant-numeric: tabular-nums; }
        .sk-t { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
        .sk-t b { font-size: 14.5px; font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
        .sk-ing { flex: none; font-size: 12px; font-weight: 700; color: var(--primary); }
        .sk-re { flex: none; border: 0; background: none; font: inherit; font-size: 12px; padding: 0; color: var(--sub-text); text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
        .sk-go { flex: none; color: var(--sub-text); }
      `}</style>
      <div className="container" style={{ maxWidth: 860 }}>
        <p style={{ margin: '0 0 6px' }}><Link href="/ehr">← EHR 선택</Link></p>
        <h1 style={{ margin: '0 0 2px', fontSize: 22 }}>핵심술기별 EHR</h1>
        {groups.map(([name, keys]) => (
          <section key={name}>
            <div className="sk-h">{name}<small>{keys.length}</small></div>
            <div className="sk-g">
              {keys.map(k => { const s = SKILLS.find(x => x.key === k); if (!s) return null; const no = SKILLS.indexOf(s) + 1; return (
                <SkillCard key={s.key} startKey={s.key} no={no} title={s.title} going={going.has(`sk:${s.key}:def`) || going.has(`sk:${s.key}`)} />
              ); })}
            </div>
          </section>
        ))}
        {custom.length > 0 && (
          <section>
            <div className="sk-h">추가 시나리오<small>{custom.length}</small></div>
            <div className="sk-g">
              {custom.map(c => (
                <SkillCard key={c.id} startKey={c.id} title={c.data.title} going={[...going].some(k => k.endsWith(`:${c.id}`))} exam={!!c.data.exam} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
