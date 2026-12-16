import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { isAdminRole } from '@/lib/auth-core';
import { setProcScore } from '@/lib/ehr';

// 평가자용 채점 저장: 항목 5개, 각 0~2점. 평가자마다 따로 저장한다.
export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user || !isAdminRole(user.role)) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const id = typeof b?.id === 'string' ? b.id.slice(0, 60) : '';
  const s = Array.isArray(b?.s) && b.s.length === 5 ? (b.s as unknown[]).map(x => (x === 0 || x === 1 || x === 2 ? (x as number) : -1)) : null;
  if (!id || !s || s.some(x => x < 0)) return NextResponse.json({ error: 'bad' }, { status: 400 });
  const c = typeof b?.c === 'string' ? b.c.trim().slice(0, 1000) : '';
  const ok = await setProcScore(id, user.id, { s, c, at: new Date().toISOString() });
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'failed' }, { status: 409 });
}
