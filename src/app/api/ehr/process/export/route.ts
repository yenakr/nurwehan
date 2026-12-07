import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isAdminRole } from '@/lib/auth-core';
import { prisma } from '@/lib/prisma';

// 연구용 내려받기: 관리자만. 처음 목표, 초안, AI 피드백, 수정본이 따로 들어 있다.
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const rows = await prisma.$queryRaw<Array<{ id: string; userId: string; name: string | null; studentId: string | null; proc: unknown; updatedAt: Date }>>`
    SELECT c."id", c."userId", u."name", u."studentId", c."data"->'proc' AS "proc", c."updatedAt"
    FROM "EhrCase" c LEFT JOIN "User" u ON u."id" = c."userId"
    WHERE c."data"->'proc' IS NOT NULL ORDER BY c."updatedAt" DESC LIMIT 2000`;
  return new NextResponse(JSON.stringify(rows.map(r => ({ caseId: r.id, userId: r.userId, userName: r.name, studentId: r.studentId, updatedAt: r.updatedAt, proc: r.proc })), null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="process-practice.json"' } });
}
