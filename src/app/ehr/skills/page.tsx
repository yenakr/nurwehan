import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import { notFound, redirect } from 'next/navigation';
import { isExamUser } from '@/lib/ehr-skill';
import { studentSkillScns } from '@/lib/ehr-class';
import { SKILLS } from './scn';
import { listCases } from '@/lib/ehr';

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
    ['영양 · 배설', ['ng', 'cath', 'foley', 'enema']],
    ['수술 · 입원', ['preop', 'postop', 'admit', 'iso']],
    ['호흡 · 응급', ['spo2', 'o2', 'suction', 'trach', 'cpr']],
  ];
  const known = new Set(GROUPS.flatMap(g => g[1]));
  const groups = [...GROUPS, ...(SKILLS.some(x => !known.has(x.key)) ? [['기타', SKILLS.filter(x => !known.has(x.key)).map(x => x.key)] as [string, string[]]] : [])];
  return (
    <main style={{ flex: 1, backgroundColor: 'var(--muted-background)', padding: '28px 0' }}>
      <style>{`
        .sk-h { display: flex; align-items: baseline; gap: 8px; margin: 22px 0 8px; font-size: 14px; font-weight: 800; color: var(--primary); }
        .sk-h small { color: var(--sub-text); font-weight: 600; }
        .sk-g { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; }
        .sk-c { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 10px; background: #fff; border: 1px solid var(--border); border-left: 4px solid var(--primary); text-decoration: none; color: inherit; min-width: 0; box-sizing: border-box; transition: box-shadow .12s, transform .12s; }
        .sk-c:hover { box-shadow: 0 4px 14px rgba(14,74,132,.14); transform: translateY(-1px); }
        .sk-n { flex: none; width: 28px; height: 28px; border-radius: 50%; background: #e8f0f9; color: var(--primary); font-size: 13px; font-weight: 800; display: grid; place-items: center; }
        .sk-t { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
        .sk-t b { font-size: 14.5px; line-height: 1.35; overflow-wrap: anywhere; }
        .sk-t small { color: var(--sub-text); font-size: 12px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .sk-ing { flex: none; font-size: 11px; font-weight: 700; color: #fff; background: #16a34a; border-radius: 999px; padding: 2px 8px; }
        .sk-go { flex: none; color: var(--sub-text); font-size: 18px; }
      `}</style>
      <div className="container" style={{ maxWidth: 860 }}>
        <p style={{ margin: '0 0 6px' }}><Link href="/ehr">← EHR 선택</Link></p>
        <h1 style={{ margin: '0 0 2px', fontSize: 22 }}>핵심술기별 EHR</h1>
        {groups.map(([name, keys]) => (
          <section key={name}>
            <div className="sk-h">{name}<small>{keys.length}</small></div>
            <div className="sk-g">
              {keys.map(k => { const s = SKILLS.find(x => x.key === k); if (!s) return null; const no = SKILLS.indexOf(s) + 1; return (
                <Link key={s.key} className="sk-c" href={`/ehr/skills/${s.key}`}>
                  <span className="sk-n">{no}</span>
                  <span className="sk-t"><b>{s.title}</b><small>{s.goal}</small></span>
                  {going.has(`sk:${s.key}:def`) || going.has(`sk:${s.key}`) ? <span className="sk-ing">진행 중</span> : <span className="sk-go">›</span>}
                </Link>
              ); })}
            </div>
          </section>
        ))}
        {custom.length > 0 && (
          <section>
            <div className="sk-h">추가 시나리오<small>{custom.length}</small></div>
            <div className="sk-g">
              {custom.map(c => (
                <Link key={c.id} className="sk-c" href={`/ehr/skills/${c.id}`}>
                  <span className="sk-t"><b>{c.data.title}</b></span>
                  {c.data.exam ? <span className="sk-ing" style={{ background: '#dc2626' }}>시험</span> : <span className="sk-go">›</span>}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
