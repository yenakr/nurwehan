import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import { aiConfigured } from '@/lib/ai';
import { createCase, findSkillCases, removeCase } from '@/lib/ehr';
import { buildProcChart, caseOf } from '@/app/ehr/process/cases';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !(await hasEhrAccess(user))) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const c = caseOf(String(b?.key || ''));
  if (!c) return NextResponse.json({ error: 'bad' }, { status: 400 });
  const ai = b?.ai !== false && aiConfigured() && !c.post;
  const built = buildProcChart(c, ai);
  const had = await findSkillCases(user.id, built.data.info.sampleKey);
  if (had.length) {
    if (!b?.restart) return NextResponse.json({ error: 'exists', id: had[0] }, { status: 409 });
    for (const h of had) await removeCase(user.id, h);
  }
  const id = await createCase(user.id, built.title, '간호과정', built.data);
  return id ? NextResponse.json({ id }) : NextResponse.json({ error: 'failed' }, { status: 500 });
}
