import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { isAdminRole } from '@/lib/auth-core';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { caseOf } from '../../cases';
import { cleanSheet, studentMar, type Fb } from '../../proc';
import { critOf } from '../../criteria';
import SheetView from '../SheetView';
import PrintBtn from '../../PrintBtn';
import ScorePanel from '../ScorePanel';

export const dynamic = 'force-dynamic';
export const metadata = { title: '간호과정 평가자용' };

type Row = { name: string | null; studentId: string | null; proc: Record<string, unknown> | null; mar: unknown; notes: unknown; rv: unknown };
const hm = (iso?: string) => (iso ? new Date(new Date(iso).getTime() + 9 * 3600 * 1000).toISOString().slice(5, 16).replace('T', ' ') : '');

const RUBRIC: [string, string][] = [
  ['사정과 진단', '선택한 환자 자료가 간호진단을 뒷받침하는가'],
  ['진단과 목표', '진단에 맞는 목표에 측정 기준과 평가 시점이 있는가'],
  ['목표와 중재', '계획한 중재가 목표 달성에 도움이 되는가'],
  ['수행 기록', '시나리오에서 시행한 간호와 시각을 정확히 기록했는가'],
  ['평가와 계획 조정', '환자 반응을 처음 목표와 비교하고 이후 계획의 근거를 적었는가'],
];

export default async function ReviewOne({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ blind?: string }> }) {
  const blind = (await searchParams).blind === '1';
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (!isAdminRole(user.role)) notFound();
  const { id } = await params;
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT u."name", u."studentId", c."data"->'proc' AS "proc", c."data"->'mar' AS "mar", c."data"->'notes' AS "notes", c."data"->'rv' AS "rv"
    FROM "EhrCase" c LEFT JOIN "User" u ON u."id" = c."userId" WHERE c."id" = ${id} LIMIT 1`;
  const r = rows[0];
  if (!r) notFound();
  const p = (r.proc || {}) as { key?: string; ai?: boolean; post?: boolean; phase?: string; locked?: { at?: string; sheet?: unknown }; draft?: { at?: string; sheet?: unknown }; fb?: Fb; rev?: { at?: string; sheet?: unknown } };
  const c = caseOf(String(p.key || ''));
  const sh = (x: unknown) => cleanSheet(x);
  const mine = ((r.rv || {}) as Record<string, { s?: number[]; c?: string }>)[user.id];
  const init = mine && Array.isArray(mine.s) && mine.s.length === 5 ? { s: mine.s, c: mine.c || '' } : null;
  const mar = studentMar(Array.isArray(r.mar) ? (r.mar as Array<Record<string, string>>) : []);
  const notes = (Array.isArray(r.notes) ? (r.notes as Array<Record<string, string>>) : []).filter(n => n.author && n.author === r.name).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const part = (t: string, at: string | undefined, body: React.ReactNode) => (
    <section className="rv-card"><div className="rv-h"><b>{t}</b><span>{hm(at)}</span></div>{body}</section>
  );
  return (
    <main style={{ flex: 1, background: '#f2f4f6', padding: '14px 0 48px' }}>
      <style>{`
        @media print { .no-print { display: none } main { background: #fff !important } }
        .rv { max-width: 860px; margin: 0 auto; padding: 0 20px; } .rv a.back { color: #6b7684; font-size: 14px; text-decoration: none; }
        .rv h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.02em; color: #191f28; margin: 10px 0 4px; } .rv-sub { color: #6b7684; font-size: 15px; margin: 0 0 16px; }
        .rv-card { background: #fff; border-radius: 22px; padding: 20px 24px; margin-bottom: 12px; page-break-inside: avoid; }
        .rv-h { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 6px; } .rv-h b { font-size: 18px; font-weight: 800; color: #191f28; } .rv-h span { color: #8b95a1; font-size: 13px; }
        .rv-sh h4 { margin: 16px 0 4px; font-size: 13px; font-weight: 700; color: var(--primary); } .rv-l { margin: 4px 0; font-size: 14.5px; line-height: 1.6; color: #333d4b; white-space: pre-wrap; }
        .rv-l em { font-style: normal; font-weight: 700; color: #6b7684; margin-right: 10px; font-size: 13px; } .rv-c { margin: 3px 0; padding-left: 10px; border-left: 2px solid #e5e8eb; font-size: 13.5px; color: #6b7684; line-height: 1.55; } .rv-m { color: #8b95a1; }
        .rv-fb p { margin: 4px 0; font-size: 14.5px; line-height: 1.6; color: #333d4b; } .rv-fb small { color: #8b95a1; font-size: 12.5px; }
        .rv-g { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 16px; align-items: start; } .rv-side { position: sticky; top: 16px; }
        @media (max-width: 900px) { .rv-g { grid-template-columns: 1fr; } .rv-side { position: static; } }
        @media print { .rv-g { grid-template-columns: 1fr; } }
        .rv-n { border-top: 1px solid #f2f4f6; padding: 10px 0; } .rv-ai { margin-top: 6px; padding: 8px 12px; background: #f7f8fa; border-radius: 10px; }
        .rv-t { width: 100%; border-collapse: collapse; font-size: 14px; } .rv-t td { padding: 10px 0; border-top: 1px solid #f2f4f6; vertical-align: top; } .rv-t td:first-child { width: 30%; font-weight: 700; color: #191f28; } .rv-t td:last-child { width: 90px; text-align: right; color: #8b95a1; }
      `}</style>
      <div className="rv" style={{ maxWidth: 1180 }}>
        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between' }}><Link href={`/ehr/process/review${blind ? '?blind=1' : ''}`} className="back">&larr; 목록</Link><PrintBtn /></div>
        <h1>{blind ? `A-${id.replace(/-/g, '').slice(0, 4).toUpperCase()}` : `${r.name || '이름 없음'} ${r.studentId || ''}`}</h1>
        <p className="rv-sub">{r.proc ? c?.title || p.key : '핵심술기'}{p.post ? ', 사후 평가' : !blind && p.ai ? ', AI 피드백' : ''}</p>
        <div className="rv-g">
          <div className="rv-main">
        {p.locked && part('처음 목표', p.locked.at, <SheetView s={sh(p.locked.sheet)} c={c} />)}
        {r.proc && (p.draft ? part(p.post ? '제출한 기록' : '초안', p.draft.at, <SheetView s={sh(p.draft.sheet)} c={c} />) : <section className="rv-card"><p className="rv-l">제출 전</p></section>)}
        {!blind && mar.length > 0 && part('차트에 기록한 투약', undefined, mar.map((m, i) => <p key={i} className="rv-l"><em>{(m.time || '').slice(11, 16)}</em>{m.name} {m.dose} {m.route}{m.slot ? `, ${m.slot}` : ''}</p>))}
        {!blind && p.fb && part('AI 피드백', p.fb.at, (
          <div className="rv-fb">
            {p.fb.good && <p>{p.fb.good}</p>}
            {p.fb.checks.map((k, i) => <p key={i}><b>{i + 1}. {k.step}</b> {k.issue}<br />{k.recheck}{k.ref && critOf(k.ref) ? <><br /><small>기준: {critOf(k.ref)!.topic}</small></> : null}</p>)}
          </div>
        ))}
        {p.rev && part('수정본', p.rev.at, <SheetView s={sh(p.rev.sheet)} c={c} />)}
        {notes.length > 0 && (
          <section className="rv-card">
            <div className="rv-h"><b>간호기록</b><span>{blind ? '' : notes.filter(n => n.ai).length ? `AI 도움 사용 ${notes.filter(n => n.ai).length}건` : 'AI 도움 사용 없음'}</span></div>
            {notes.map((n, k) => (
              <div key={k} className="rv-n">
                <p className="rv-l"><em>{(n.time || '').slice(5, 16)}</em><b>{n.focus}</b></p>
                <p className="rv-l">{n.text}</p>
                {!blind && n.ai && (
                  <div className="rv-ai">
                    <p className="rv-l"><em>AI 도움 {n.ai}회</em>{n.ai1 ? `지적: ${n.ai1}` : '지적 없음'}</p>
                    {n.ai0 && n.ai0 !== n.text && <p className="rv-l"><em>AI 도움 전 초안</em>{n.ai0}</p>}
                    {n.ai0 && n.ai0 === n.text && <p className="rv-l"><em>초안 수정 없음</em></p>}
                  </div>
                )}
              </div>
            ))}
          </section>
        )}
          </div>
          {r.proc && <aside className="rv-side"><ScorePanel id={id} rubric={RUBRIC} init={init} /></aside>}
        </div>
      </div>
    </main>
  );
}
