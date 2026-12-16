import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isAdminRole } from '@/lib/auth-core';
import { prisma } from '@/lib/prisma';
import { studentMar } from '@/app/ehr/process/proc';

// 연구용 내려받기: 관리자만. 처음 목표, 초안, AI 피드백, 수정본이 따로 들어 있다.
export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const rows = await prisma.$queryRaw<Array<{ id: string; userId: string; name: string | null; studentId: string | null; proc: unknown; mar: unknown; notes: unknown; rv: unknown; updatedAt: Date }>>`
    SELECT c."id", c."userId", u."name", u."studentId", c."data"->'proc' AS "proc", c."data"->'mar' AS "mar", c."data"->'notes' AS "notes", c."data"->'rv' AS "rv", c."updatedAt"
    FROM "EhrCase" c LEFT JOIN "User" u ON u."id" = c."userId"
    WHERE (c."data"->'proc' IS NOT NULL OR EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(c."data"->'notes') = 'array' THEN c."data"->'notes' ELSE '[]'::jsonb END) n WHERE n->>'author' = u."name")) ORDER BY c."updatedAt" DESC LIMIT 2000`;
  return new NextResponse(JSON.stringify(rows.map(r => ({ caseId: r.id, userId: r.userId, userName: r.name, studentId: r.studentId, updatedAt: r.updatedAt, proc: r.proc, scores: r.rv ?? null, notes: (Array.isArray(r.notes) ? (r.notes as Array<Record<string, string>>) : []).filter(n => n.author && n.author === r.name).map(n => ({ time: n.time, focus: n.focus, text: n.text, aiUses: n.ai ? Number(n.ai) : 0, aiDraft: n.ai0 || '', aiChecks: n.ai1 || '' })), studentMar: studentMar(Array.isArray(r.mar) ? (r.mar as Array<Record<string, string>>) : []).map(m => ({ time: m.time, name: m.name, dose: m.dose, route: m.route, slot: m.slot, note: m.note })) })), null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="process-practice.json"' } });
}
