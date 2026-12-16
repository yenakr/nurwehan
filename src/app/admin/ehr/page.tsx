import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { isAdminRole } from '@/lib/auth-core';
import { prisma } from '@/lib/prisma';
import { listSubmittedCases, listExamCases } from '@/lib/ehr';

export const dynamic = 'force-dynamic';

const fmt = (s: string) => new Date(s).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default async function AdminEhrPage({ searchParams }: { searchParams: Promise<{ t?: string; q?: string; r?: string }> }) {
  const { t: tq, q: qq, r: rq } = await searchParams;
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) redirect('/login?redirect=/admin/ehr');
  const all = await listSubmittedCases();
  const kindOf = (r: { mode: string | null; exam: string | null }) => (r.mode === 'skill' ? (r.exam === '1' ? 'exam' : 'skill') : 'free');
  const tab = tq === 'exam' ? 'exam' : 'skill';
  const cnt = { free: all.filter(r => kindOf(r) === 'free').length, skill: all.filter(r => kindOf(r) === 'skill').length, exam: all.filter(r => kindOf(r) === 'exam').length };
  const inTab = all.filter(r => kindOf(r) === tab);
  const users = await prisma.user.findMany({ where: { id: { in: Array.from(new Set(inTab.map(r => r.userId))) } }, select: { id: true, name: true, studentId: true } }).catch(() => []);
  const nm = new Map(users.map(u => [u.id, u]));
  const going = tab === 'exam' ? (await listExamCases()).filter(e => !e.submitted) : [];
  const q = (qq || '').trim().toLowerCase();
  const rows = inTab.filter(r => {
    if (rq === 'todo' && r.reviewed) return false;
    if (rq === 'done' && !r.reviewed) return false;
    if (!q) return true;
    const u = nm.get(r.userId);
    return `${u?.name || ''} ${u?.studentId || ''} ${r.title || ''} ${r.examName || ''} ${r.examNo || ''}`.toLowerCase().includes(q);
  });

  return (
    <main style={{ flex: 1, backgroundColor: 'var(--muted-background)', padding: '32px 0' }}>
      <div className="container" style={{ maxWidth: 720 }}>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 12 }}>핵심술기 제출 기록</h1>
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <Link href="/ehr" style={{ border: '1px solid var(--primary)', color: 'var(--primary)', borderRadius: 999, padding: '7px 16px', fontSize: 14, fontWeight: 700 }}>학생 화면 보기</Link>
          <Link href="/admin/ehr/classes" style={{ border: '1px solid var(--border)', borderRadius: 999, padding: '7px 16px', fontSize: 14, fontWeight: 700 }}>분반 관리</Link>
          <Link href="/admin/ehr/patients" style={{ border: '1px solid var(--border)', borderRadius: 999, padding: '7px 16px', fontSize: 14, fontWeight: 700 }}>가상환자 관리</Link>
          <Link href="/admin/ehr/skills" style={{ border: '1px solid var(--border)', borderRadius: 999, padding: '7px 16px', fontSize: 14, fontWeight: 700 }}>핵심술기 출제</Link>
        </div>
        <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: 4, borderRadius: 12, marginBottom: 12 }}>
          {([['skill', '핵심술기 연습'], ['exam', '핵심술기 시험']] as const).map(([k, l]) => (
            <Link key={k} href={`/admin/ehr?t=${k}`} style={{ padding: '8px 16px', borderRadius: 9, fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', background: tab === k ? '#fff' : 'transparent', color: tab === k ? 'var(--primary)' : '#64748b', boxShadow: tab === k ? '0 1px 3px rgba(0,0,0,.12)' : 'none' }}>{l}</Link>
          ))}
        </div>
        <form method="get" style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <input type="hidden" name="t" value={tab} />
          <input name="q" defaultValue={qq || ''} placeholder="이름, 학번, 시나리오 검색" style={{ flex: 1, minWidth: 160, border: '1px solid var(--border)', borderRadius: 12, padding: '9px 14px', background: '#fff', font: 'inherit', fontSize: 14 }} />
          <select name="r" defaultValue={rq || ''} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: '9px 14px', background: '#fff', font: 'inherit', fontSize: 14 }}>
            <option value="">전체</option><option value="todo">채점 전</option><option value="done">채점 완료</option>
          </select>
          <button type="submit" style={{ border: 0, borderRadius: 12, padding: '9px 18px', background: 'var(--primary)', color: '#fff', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>적용</button>
        </form>
        <div className="card" style={{ padding: 0 }}>
          {rows.length === 0 && <p style={{ padding: 24, textAlign: 'center', color: 'var(--sub-text)' }}>제출된 차트가 없어요.</p>}
          {rows.map((r, i) => {
            const u = nm.get(r.userId);
            return (
              <Link key={r.id} href={`/admin/ehr/${r.id}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: i === rows.length - 1 ? 'none' : '1px solid var(--border)' }}>
                <span>
                  <b>{tab === 'exam' ? `${r.examName || ''} (${r.examNo || ''})` : u ? `${u.name} (${u.studentId})` : '알 수 없음'}</b>
                  <span style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--sub-text)' }}>{r.title}, {fmt(r.submitted)}</span>
                </span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: r.reviewed ? '#2f7a46' : 'var(--primary)', whiteSpace: 'nowrap' }}>{tab === 'exam' && r.score ? `${r.score}점, ` : ''}{r.reviewed ? '확인 완료' : '확인 대기'}</span>
              </Link>
            );
          })}
        </div>
        {going.length > 0 && (
          <>
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 800, margin: '20px 0 8px' }}>응시 중</h2>
            <div className="card" style={{ padding: 0 }}>
              {going.map((e, i) => (
                <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '14px 18px', borderBottom: i === going.length - 1 ? 'none' : '1px solid var(--border)' }}>
                  <span><b>{e.examName || ''} ({e.examNo || ''})</b><span style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--sub-text)' }}>{e.title}, {fmt(e.updatedAt.toISOString())} 마지막 저장</span></span>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--sub-text)', whiteSpace: 'nowrap' }}>진행 중</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
