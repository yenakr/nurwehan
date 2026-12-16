import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { isAdminRole } from '@/lib/auth-core';
import { listClasses, listSkillScns } from '@/lib/ehr-class';
import { cleanCfg } from '@/app/ehr/skills/scn';
import SkillsAdmin from './SkillsAdmin';

export const dynamic = 'force-dynamic';

export default async function AdminSkillsPage() {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) redirect('/login?redirect=/admin/ehr/skills');
  const [rows, classes] = await Promise.all([listSkillScns(), listClasses()]);
  return (
    <main style={{ flex: 1, backgroundColor: 'var(--muted-background)', padding: '32px 0' }}>
      <div className="container" style={{ maxWidth: 1000 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'baseline', marginBottom: 16 }}>
          <Link href="/admin" style={{ color: 'inherit' }}>&lsaquo; 관리자</Link>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>핵심술기 시나리오 출제</h1>
        </div>
        <SkillsAdmin
          rows={rows.map(r => ({ id: r.id, published: r.published, classId: r.classId, skill: r.data.skill, title: r.data.title, exam: !!r.data.exam, assign: r.data.assign === 'random' ? 'random' : 'same', cfg: cleanCfg(r.data.cfg, r.data.skill) }))}
          classes={classes.map(c => ({ id: c.id, label: `${c.year}-${c.term} ${c.subject} ${c.grade}-${c.section}` }))}
        />
        <Link href="/admin/ehr?t=exam" style={{ display: 'block', marginTop: 24, background: 'var(--background)', border: '1px solid var(--border)', borderRadius: 14, padding: '16px 18px', color: 'inherit' }}>
          <b>시험 응시 현황과 채점</b>
          <span style={{ display: 'block', fontSize: 13, color: 'var(--sub-text)', marginTop: 2 }}>제출된 시험과 응시 중인 학생을 한곳에서 봐요</span>
        </Link>
      </div>
    </main>
  );
}
