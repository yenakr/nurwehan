import { getCurrentUser } from '@/lib/auth';
import { hasEhrAccess } from '@/lib/ehr-access';
import { notFound, redirect } from 'next/navigation';
import { caseOf } from '../../cases';
import PrintBtn from '../../PrintBtn';

export const dynamic = 'force-dynamic';
export const metadata = { title: '간호과정 연습 워크시트' };

const Lines = ({ n }: { n: number }) => <div>{Array.from({ length: n }, (_, i) => <div key={i} style={{ borderBottom: '1px solid #999', height: 26 }} />)}</div>;

// 종이로 푸는 비교 집단용 자료: 환자 정보와 공개 시각은 화면 사례와 같고, AI와 시스템 없이 쓴다
export default async function Worksheet({ params }: { params: Promise<{ key: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (!(await hasEhrAccess(user))) notFound();
  const c = caseOf((await params).key);
  if (!c) notFound();
  const pg = { pageBreakAfter: 'always', padding: '12mm 14mm', fontSize: 13, lineHeight: 1.6 } as const;
  const H = ({ children }: { children: React.ReactNode }) => <h2 style={{ fontSize: 15, margin: '14px 0 6px', borderBottom: '2px solid #222', paddingBottom: 3 }}>{children}</h2>;
  return (
    <div style={{ background: '#fff', color: '#000', maxWidth: 794, margin: '0 auto' }}>
      <style>{`@media print{.no-print{display:none}@page{size:A4;margin:0}} body{background:#fff}`}</style>
      <div className="no-print" style={{ padding: 10, textAlign: 'right' }}><PrintBtn /></div>
      <section style={pg}>
        <h1 style={{ fontSize: 18, margin: 0 }}>간호과정 연습 워크시트: {c.title}</h1>
        <p style={{ margin: '6px 0' }}>학번 __________ 이름 __________ (1쪽: 환자 정보)</p>
        <H>환자 정보</H>
        <p>{c.name}, {c.age}세 {c.sex === 'F' ? '여' : '남'}, {c.ward} {c.bed}<br />진단명: {c.dx}</p>
        <p>{c.brief}</p>
        <H>초기 환자 기록 (시작 시각 {c.start})</H>
        {(['주관적', '객관적'] as const).map(g => (
          <div key={g}><b>{g} 자료</b>{c.items.filter(i => i.g === g).map(i => <p key={i.id} style={{ margin: '3px 0' }}>☐ {i.text}</p>)}</div>
        ))}
        <p style={{ marginTop: 10 }}>관련 있다고 생각하는 자료에 표시하세요.</p>
      </section>
      <section style={pg}>
        <h1 style={{ fontSize: 16, margin: 0 }}>1. 사정, 2. 진단, 3. 계획</h1>
        <H>사정: 선택한 자료를 내 말로 기록</H><Lines n={5} />
        <H>진단: 우선순위 간호진단 1개와 근거 자료</H><Lines n={4} />
        <H>계획: 환자 목표 (측정 지표, 목표 수준, 평가 시각 포함)</H><Lines n={4} />
        <H>간호중재와 이유</H><Lines n={6} />
        <p style={{ marginTop: 12 }}>이 쪽을 끝내면 다음 쪽(수행 정보)으로 넘어가고, 이 쪽은 고치지 마세요.</p>
      </section>
      {c.segs.map(s => (
        <section key={s.id} style={pg}>
          <h1 style={{ fontSize: 16, margin: 0 }}>시각 {s.at} 자료</h1>
          <p style={{ margin: '4px 0' }}>이 쪽은 지시가 있을 때 펴세요.</p>
          <H>{s.title}</H>{s.lines.map((l, i) => <p key={i} style={{ margin: '4px 0' }}>{l}</p>)}
          {s.kind === 'do' && <><H>실제 수행한 간호 (시각, 내용)</H><Lines n={5} /></>}
        </section>
      ))}
      <section style={pg}>
        <h1 style={{ fontSize: 16, margin: 0 }}>5. 평가</h1>
        <p>처음 세운 목표를 다시 확인하고, 재평가 자료와 비교하세요.</p>
        <H>달성 여부 (☐ 달성 ☐ 부분 달성 ☐ 미달성)</H>
        <H>판단 근거</H><Lines n={6} />
        <H>앞으로의 계획</H><Lines n={5} />
      </section>
    </div>
  );
}
