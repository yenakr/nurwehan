import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import NandaView from './NandaView';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'NANDA 분류' };

export default async function NandaPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?redirect=/ehr/process/nanda');
  if (!(await hasEhrAccess(user))) notFound();
  return (
    <main style={{ maxWidth: 820, margin: '0 auto', padding: '28px 20px 80px' }}>
      <Link href="/ehr/process" style={{ color: '#8b95a1', fontSize: 14, textDecoration: 'none' }}>&larr; 간호과정</Link>
      <h1 style={{ margin: '10px 0 4px', fontSize: 26, fontWeight: 800 }}>NANDA 간호진단</h1>
      <p style={{ margin: '0 0 20px', color: '#6b7684', fontSize: 14 }}>영역별 진단 목록. 2024–2026판과 2007판을 볼 수 있어요.</p>
      <NandaView />
    </main>
  );
}
