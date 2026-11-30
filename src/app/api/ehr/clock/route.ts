import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import { setWardClock } from '@/lib/ehr';

// 가상 시각을 바꾸면 같은 병동의 내 차트 모두에 같은 시각을 적용한다
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !(await hasEhrAccess(user))) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const ward = typeof body?.ward === 'string' ? body.ward.slice(0, 40) : '';
  const vbase = typeof body?.vbase === 'string' ? body.vbase.slice(0, 16) : '';
  const vreal = typeof body?.vreal === 'string' ? body.vreal : '';
  if (!ward || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(vbase) || !/^\d{10,15}$/.test(vreal)) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  const n = await setWardClock(user.id, ward, vbase, vreal);
  return NextResponse.json({ ok: true, n });
}
