import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isAdminRole } from '@/lib/auth-core';
import { hasEhrAccess } from '@/lib/ehr-access';
import { createCase, findSkillCases, removeCase } from '@/lib/ehr';
import { buildChart } from '@/app/ehr/skills/scn';
import { resolveScn } from '@/lib/ehr-skill';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !(await hasEhrAccess(user))) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const sc = await resolveScn(String(b?.key || ''), user.id, isAdminRole(user.role));
  const built = sc && buildChart(sc.skill, sc.cfg);
  if (!sc || !built) return NextResponse.json({ error: 'bad' }, { status: 400 });
  built.data.info.sampleKey = `sk:${sc.skill}:${sc.scnId || 'def'}`;
  if (sc.exam) built.data.info.skExam = '1';
  if (sc.scnId) built.data.info.skScn = sc.scnId;
  // 같은 시나리오 환자가 중복으로 쌓이지 않게: 이미 있으면 새로 만들지 않는다 (처음부터 하려면 기존 것을 지우고 시작)
  const had = await findSkillCases(user.id, built.data.info.sampleKey);
  if (had.length) {
    if (!b?.restart || sc.exam) return NextResponse.json({ error: 'exists', id: had[0] }, { status: 409 });
    for (const h of had) await removeCase(user.id, h);
  }
  const id = await createCase(user.id, sc.exam ? `[시험] ${sc.title} · ${sc.cfg.name}` : built.title, '핵심술기', built.data);
  return id ? NextResponse.json({ id }) : NextResponse.json({ error: 'failed' }, { status: 500 });
}
