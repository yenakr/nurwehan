// EHR 연습 차트(EhrCase) 전체 삭제 스크립트
// 사용: npx tsx scripts/reset-ehr.ts          (삭제될 개수만 보여 줌)
//       npx tsx scripts/reset-ehr.ts --yes    (실제 삭제, 되돌릴 수 없음)
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL 이 없습니다');
  const pool = new Pool({ connectionString: url, ssl: url.includes('localhost') ? false : { rejectUnauthorized: false } });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  const rows = await prisma.$queryRaw<{ n: bigint }[]>`SELECT COUNT(*) AS n FROM "EhrCase"`;
  const n = Number(rows[0]?.n || 0);
  if (!process.argv.includes('--yes')) {
    console.log(`EhrCase ${n}건이 삭제 대상입니다. 실제로 지우려면 --yes 를 붙이세요.`);
  } else {
    const d = await prisma.$executeRaw`DELETE FROM "EhrCase"`;
    console.log(`EhrCase ${d}건 삭제했습니다.`);
  }
  await prisma.$disconnect();
  await pool.end();
}

main().catch(e => { console.error(e); process.exit(1); });
