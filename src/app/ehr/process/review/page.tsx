import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { isAdminRole } from '@/lib/auth-core';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { caseOf } from '../cases';
import { STEPS } from '../proc';

export const dynamic = 'force-dynamic';
export const metadata = { title: '간호과정 평가자용' };

type R = { id: string; name: string | null; studentId: string | null; key: string | null; phase: string | null; step: string | null; ai: string | null; fb: string | null; at: Date };
const hm = (d: Date) => new Date(d.getTime() + 9 * 3600 * 1000).toISOString().slice(5, 16).replace('T', ' ');

// 평가자용: 학생별 제출 현황. 눌러서 처음 목표, 초안, 피드백, 수정본을 한 화면에서 본다.
export default async function ReviewList() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?redirect=/ehr/process/review');
  if (!isAdminRole(user.role)) notFound();
  const rows = await prisma.$queryRaw<R[]>`
    SELECT c."id", u."name", u."studentId", c."data"->'proc'->>'key' AS "key", c."data"->'proc'->>'phase' AS "phase",
           c."data"->'proc'->>'step' AS "step", c."data"->'proc'->>'ai' AS "ai", c."data"->'proc'->'fb'->>'at' AS "fb", c."updatedAt" AS "at"
    FROM "EhrCase" c LEFT JOIN "User" u ON u."id" = c."userId"
    WHERE (c."data"->'proc' IS NOT NULL OR EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(c."data"->'notes') = 'array' THEN c."data"->'notes' ELSE '[]'::jsonb END) n WHERE n->>'author' = u."name")) ORDER BY c."updatedAt" DESC LIMIT 500`;
  const state = (r: R) => (!r.key ? '간호기록' : r.phase === 'end' ? '제출 완료' : r.phase === 'rev' ? '수정본 작성 중' : r.phase === 'fb' ? '피드백 확인 중' : `${STEPS[Math.min(Number(r.step || 0), 4)]} 작성 중`);
  return (
    <main style={{ flex: 1, background: '#f2f4f6', padding: '14px 0 48px' }}>
      <style>{`
        .rl { max-width: 860px; margin: 0 auto; padding: 0 20px; } .rl a.back { color: #6b7684; font-size: 14px; text-decoration: none; }
        .rl h1 { font-size: 28px; font-weight: 800; letter-spacing: -0.02em; color: #191f28; margin: 10px 0 16px; }
        .rl-box { background: #fff; border-radius: 22px; padding: 6px 24px; }
        .rl-row { display: grid; grid-template-columns: 1.1fr 1.2fr 1fr 0.7fr 24px; gap: 12px; align-items: center; padding: 15px 0; color: inherit; text-decoration: none; font-size: 14.5px; }
        .rl-row + .rl-row { border-top: 1px solid #f2f4f6; } .rl-row b { font-weight: 700; color: #191f28; } .rl-row span { color: #6b7684; }
        .rl-row .st { color: var(--primary); font-weight: 700; } .rl-row em { font-style: normal; color: #8b95a1; text-align: right; }
        @media (max-width: 640px) { .rl-row { grid-template-columns: 1fr 1fr; } .rl-row em { display: none; } }
      `}</style>
      <div className="rl">
        <Link href="/ehr/process" className="back">&larr; 간호과정</Link>
        <h1>평가자용</h1>
        <div className="rl-box">
          {rows.length === 0 && <p style={{ color: '#8b95a1', padding: '20px 0' }}>내용 없음</p>}
          {rows.map(r => (
            <Link key={r.id} href={`/ehr/process/review/${r.id}`} className="rl-row">
              <b>{r.name || '이름 없음'}<span> {r.studentId || ''}</span></b>
              <span>{r.key ? caseOf(r.key)?.title || r.key : '핵심술기'}{r.ai === 'true' ? ', AI' : ''}</span>
              <span className="st">{state(r)}</span>
              <span>{hm(r.at)}</span>
              <em>&rsaquo;</em>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
